import { createClient } from '@supabase/supabase-js';
import { createClerkClient } from '@clerk/nextjs/server';

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.CLERK_SECRET_KEY!
);

// Initialize Clerk client
const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY!,
});

// Types for admin operations
export interface VendorRecord {
  id: string;
  email: string;
  business_name: string;
  business_registration_number: string | null;
  contact_person_name: string;
  phone_number: string;
  business_address: string | null;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
  approved_by: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  ssm_document_url: string | null;
  document_uploaded_at: string | null;
  clerk_user_id: string | null;
}

export interface AdminProfile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  created_at: string;
  updated_at: string;
}

export interface AdminMetrics {
  totalVendors: number;
  pendingVendors: number;
  approvedVendors: number;
  rejectedVendors: number;
  totalCoupons: number;
  activeCoupons: number;
}

// Get admin profile by email (from Clerk)
export async function getAdminProfile(
  email: string
): Promise<AdminProfile | null> {
  try {
    const { data, error } = await supabase
      .from('admins')
      .select('*')
      .eq('email', email)
      .single();

    if (error) {
      console.error('Error fetching admin profile:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error in getAdminProfile:', error);
    return null;
  }
}

// Get all pending vendors
export async function getPendingVendors(): Promise<VendorRecord[]> {
  try {
    const { data, error } = await supabase
      .from('vendors')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching pending vendors:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in getPendingVendors:', error);
    return [];
  }
}

// Get all vendors with status filter
export async function getVendorsByStatus(
  status?: 'pending' | 'approved' | 'rejected'
): Promise<VendorRecord[]> {
  try {
    let query = supabase.from('vendors').select('*');

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query.order('created_at', {
      ascending: false,
    });

    if (error) {
      console.error('Error fetching vendors by status:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in getVendorsByStatus:', error);
    return [];
  }
}

// Approve a vendor
export async function approveVendor(vendorId: string): Promise<void> {
  try {
    // First, get vendor details including any temporary document
    const { data: vendor, error: fetchError } = await supabase
      .from('vendors')
      .select('email, business_name, ssm_document_url')
      .eq('id', vendorId)
      .single();

    if (fetchError) {
      throw new Error(`Failed to fetch vendor: ${fetchError.message}`);
    }

    // Start a transaction-like operation
    // 1. Update vendor status in Supabase
    const { error: supabaseError } = await supabase
      .from('vendors')
      .update({
        status: 'approved',
        approved_at: new Date().toISOString(),
      })
      .eq('id', vendorId);

    if (supabaseError) {
      throw new Error(
        `Failed to update vendor status: ${supabaseError.message}`
      );
    }

    // 2. Move document from temp to permanent storage if it exists
    let finalDocumentPath = null;
    if (vendor.ssm_document_url) {
      try {
        finalDocumentPath = await moveDocumentToPermanentStorage(
          vendorId,
          vendor.ssm_document_url
        );

        // Update vendor record with final document path
        const { error: docUpdateError } = await supabase
          .from('vendors')
          .update({
            ssm_document_url: finalDocumentPath,
            document_uploaded_at: new Date().toISOString(),
          })
          .eq('id', vendorId);

        if (docUpdateError) {
          console.error('Failed to update document path:', docUpdateError);
          // Continue with approval even if document update fails
        }
      } catch (docError) {
        console.error('Failed to move document:', docError);
        // Continue with approval even if document move fails
      }
    }

    // 3. Update Clerk user access
    try {
      await clerkClient.users.updateUserMetadata(vendorId, {
        publicMetadata: {
          role: 'vendor',
          access: true, // Grant access
          approvedAt: new Date().toISOString(),
        },
        unsafeMetadata: {
          status: 'approved',
        },
      });
    } catch (clerkError) {
      // If Clerk update fails, rollback Supabase changes
      await supabase
        .from('vendors')
        .update({
          status: 'pending',
          approved_at: null,
          ssm_document_url: vendor.ssm_document_url, // Restore original
          document_uploaded_at: null,
        })
        .eq('id', vendorId);

      throw new Error(`Failed to update Clerk access: ${clerkError}`);
    }

    // 4. Send approval email notification
    await sendVendorApprovalEmail(vendor.email, vendor.business_name);
  } catch (error) {
    console.error('Error approving vendor:', error);
    throw error;
  }
}

// Helper function to move document from temp to permanent storage
async function moveDocumentToPermanentStorage(
  vendorId: string,
  tempPath: string
): Promise<string> {
  try {
    // Download the file from temp location
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('vendor-documents')
      .download(tempPath);

    if (downloadError || !fileData) {
      throw new Error(
        `Failed to download temp file: ${downloadError?.message}`
      );
    }

    // Generate permanent filename
    const timestamp = new Date().getTime();
    const fileExtension = tempPath.split('.').pop();
    const permanentPath = `approved/${vendorId}/ssm-certificate-${timestamp}.${fileExtension}`;

    // Upload to permanent location
    const { error: uploadError } = await supabase.storage
      .from('vendor-documents')
      .upload(permanentPath, fileData, {
        contentType: fileData.type || 'application/octet-stream',
        metadata: {
          vendorId: vendorId,
          approvedAt: new Date().toISOString(),
          originalPath: tempPath,
        },
      });

    if (uploadError) {
      throw new Error(
        `Failed to upload to permanent location: ${uploadError.message}`
      );
    }

    // Delete the temp file
    const { error: deleteError } = await supabase.storage
      .from('vendor-documents')
      .remove([tempPath]);

    if (deleteError) {
      console.error('Failed to delete temp file:', deleteError);
      // Don't throw error here, as the main operation succeeded
    }

    return permanentPath;
  } catch (error) {
    console.error('Error moving document:', error);
    throw error;
  }
}

// Reject a vendor with reason
export async function rejectVendor(
  vendorId: string,
  rejectionReason: string,
  adminUserId: string
): Promise<boolean> {
  try {
    // Update vendor status in Supabase
    const { error: supabaseError } = await supabase
      .from('vendors')
      .update({
        status: 'rejected',
        rejection_reason: rejectionReason,
        rejected_by: adminUserId,
        rejected_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        approved_by: null,
        approved_at: null,
      })
      .eq('id', vendorId);

    if (supabaseError) {
      console.error('Error updating vendor in Supabase:', supabaseError);
      return false;
    }

    // Update Clerk user's access control (keep access false)
    try {
      await clerkClient.users.updateUserMetadata(vendorId, {
        publicMetadata: {
          role: 'vendor',
          access: false, // Keep access denied
        },
      });
    } catch (clerkError) {
      console.error('Error updating Clerk user metadata:', clerkError);
      // Don't rollback for rejection as keeping access false is the desired state
    }

    // Send rejection email notification
    try {
      await sendVendorRejectionEmail(vendorId, rejectionReason);
    } catch (emailError) {
      console.error('Failed to send rejection email:', emailError);
      // Don't fail the rejection if email fails
    }

    return true;
  } catch (error) {
    console.error('Error in rejectVendor:', error);
    return false;
  }
}

// Send vendor approval email notification
async function sendVendorApprovalEmail(
  email: string,
  businessName: string
): Promise<void> {
  try {
    // TODO: Implement email sending service (e.g., SendGrid, Resend, etc.)
    console.log(`Approval email should be sent to: ${email}`);

    // Example email content:
    const emailContent = {
      to: email,
      subject: 'Vendor Application Approved - Welcome to Couponly!',
      html: `
        <h1>Congratulations!</h1>
        <p>Your vendor application for <strong>${businessName}</strong> has been approved.</p>
        <p>You can now access your vendor dashboard and start creating coupons.</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/login">Login to your dashboard</a></p>
      `,
    };

    // Implement actual email sending here
  } catch (error) {
    console.error('Error sending approval email:', error);
    throw error;
  }
}

// Send vendor rejection email notification
async function sendVendorRejectionEmail(
  vendorId: string,
  rejectionReason: string
): Promise<void> {
  try {
    const { data: vendor } = await supabase
      .from('vendors')
      .select('email, business_name, contact_person_name')
      .eq('id', vendorId)
      .single();

    if (!vendor) return;

    // TODO: Implement email sending service
    console.log(`Rejection email should be sent to: ${vendor.email}`);

    // Example email content:
    const emailContent = {
      to: vendor.email,
      subject: 'Vendor Application Status - Couponly',
      html: `
        <h1>Dear ${vendor.contact_person_name},</h1>
        <p>Thank you for your interest in becoming a vendor with Couponly.</p>
        <p>Unfortunately, we cannot approve your application for <strong>${vendor.business_name}</strong> at this time.</p>
        <p><strong>Reason:</strong> ${rejectionReason}</p>
        <p>You may reapply after addressing the concerns mentioned above.</p>
        <p>If you have any questions, please contact our support team.</p>
      `,
    };

    // Implement actual email sending here
  } catch (error) {
    console.error('Error sending rejection email:', error);
    throw error;
  }
}

// Get vendor document info for admin review
export async function getVendorDocumentInfo(vendorId: string): Promise<{
  hasDocument: boolean;
  documentUrl?: string;
  uploadedAt?: string;
} | null> {
  try {
    const { data: vendor, error } = await supabase
      .from('vendors')
      .select('ssm_document_url, document_uploaded_at')
      .eq('id', vendorId)
      .single();

    if (error || !vendor) {
      return null;
    }

    if (!vendor.ssm_document_url) {
      return { hasDocument: false };
    }

    // Use the secure document viewing endpoint instead of signed URLs
    const documentUrl = `/api/vendor-documents/${encodeURIComponent(
      vendor.ssm_document_url
    )}`;

    return {
      hasDocument: true,
      documentUrl: documentUrl,
      uploadedAt: vendor.document_uploaded_at,
    };
  } catch (error) {
    console.error('Error getting vendor document info:', error);
    return null;
  }
}

// Get admin metrics/dashboard stats
export async function getAdminMetrics(): Promise<AdminMetrics> {
  try {
    // Get vendor counts by status
    const [vendorsResponse, couponsResponse] = await Promise.all([
      supabase.from('vendors').select('status'),
      supabase.from('vendor_coupons').select('is_active'),
    ]);

    const vendors = vendorsResponse.data || [];
    const coupons = couponsResponse.data || [];

    const totalVendors = vendors.length;
    const pendingVendors = vendors.filter((v) => v.status === 'pending').length;
    const approvedVendors = vendors.filter(
      (v) => v.status === 'approved'
    ).length;
    const rejectedVendors = vendors.filter(
      (v) => v.status === 'rejected'
    ).length;
    const totalCoupons = coupons.length;
    const activeCoupons = coupons.filter((c) => c.is_active).length;

    return {
      totalVendors,
      pendingVendors,
      approvedVendors,
      rejectedVendors,
      totalCoupons,
      activeCoupons,
    };
  } catch (error) {
    console.error('Error in getAdminMetrics:', error);
    return {
      totalVendors: 0,
      pendingVendors: 0,
      approvedVendors: 0,
      rejectedVendors: 0,
      totalCoupons: 0,
      activeCoupons: 0,
    };
  }
}

// Check if user is admin
export async function isAdmin(email: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('admins')
      .select('id')
      .eq('email', email)
      .single();

    if (error) {
      return false;
    }

    return !!data;
  } catch (error) {
    console.error('Error in isAdmin:', error);
    return false;
  }
}

// Get recent vendor activity
export async function getRecentVendorActivity(
  limit: number = 10
): Promise<VendorRecord[]> {
  try {
    const { data, error } = await supabase
      .from('vendors')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching recent vendor activity:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in getRecentVendorActivity:', error);
    return [];
  }
}
