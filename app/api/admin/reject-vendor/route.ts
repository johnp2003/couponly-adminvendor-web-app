import { NextRequest, NextResponse } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    // Verify admin authentication
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get admin user to verify role
    const clerk = await clerkClient();
    const adminUser = await clerk.users.getUser(userId);
    const adminRole =
      adminUser.publicMetadata?.role || adminUser.unsafeMetadata?.role;

    if (adminRole !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      );
    }

    // Parse request body
    const { vendorId, rejectionReason } = await request.json();
    if (!vendorId) {
      return NextResponse.json(
        { error: 'Vendor ID is required' },
        { status: 400 }
      );
    }
    if (!rejectionReason || rejectionReason.trim() === '') {
      return NextResponse.json(
        { error: 'Rejection reason is required' },
        { status: 400 }
      );
    }

    // Get vendor details with better error handling
    console.log('Looking for vendor with ID:', vendorId);

    const { data: vendor, error: fetchError } = await supabase
      .from('vendors')
      .select('id, email, business_name, status')
      .eq('id', vendorId)
      .single();

    console.log('Vendor fetch result:', { vendor, fetchError });

    if (fetchError) {
      console.error('Vendor fetch error:', fetchError);
      return NextResponse.json(
        { error: `Failed to fetch vendor: ${fetchError.message}` },
        { status: 500 }
      );
    }

    if (!vendor) {
      console.error('Vendor not found with ID:', vendorId);
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 });
    }

    console.log('Current vendor status:', vendor.status);

    // 1. Update vendor status in Supabase with better error handling
    const { data: updateData, error: supabaseError } = await supabase
      .from('vendors')
      .update({
        status: 'rejected',
        approved: false,
        rejected_at: new Date().toISOString(),
        rejected_by: userId,
        rejection_reason: rejectionReason,
      })
      .eq('id', vendorId)
      .select();

    console.log('Update result:', { updateData, supabaseError });

    if (supabaseError) {
      console.error('Supabase update error:', supabaseError);
      return NextResponse.json(
        { error: `Failed to update vendor status: ${supabaseError.message}` },
        { status: 500 }
      );
    }

    if (!updateData || updateData.length === 0) {
      console.error('No rows were updated for vendor ID:', vendorId);
      return NextResponse.json(
        { error: 'Failed to update vendor - no rows affected' },
        { status: 500 }
      );
    }

    console.log('Vendor successfully updated:', updateData[0]);

    // 2. Update Clerk user metadata
    try {
      await clerk.users.updateUserMetadata(vendorId, {
        publicMetadata: {
          role: 'vendor',
          access: false,
          rejectedAt: new Date().toISOString(),
        },
        unsafeMetadata: {
          status: 'rejected',
          rejectionReason: rejectionReason,
        },
      });
    } catch (clerkError) {
      // If Clerk update fails, log error but continue
      console.error('Failed to update Clerk metadata:', clerkError);
    }

    // 3. Send rejection email notification
    try {
      const emailResponse = await fetch(
        `${
          process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
        }/api/admin/send-vendor-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.CLERK_SECRET_KEY}`, // Pass auth if needed
          },
          body: JSON.stringify({
            vendorId: vendorId,
            emailType: 'rejection',
            rejectionReason: rejectionReason,
            businessName: vendor.business_name,
          }),
        }
      );

      if (!emailResponse.ok) {
        const emailError = await emailResponse.json();
        console.error('Failed to send rejection email:', emailError);
        // Don't fail the entire operation if email fails
      } else {
        console.log('Rejection email sent successfully');
      }
    } catch (emailError) {
      console.error('Error sending rejection email:', emailError);
      // Don't fail the entire operation if email fails
    }

    return NextResponse.json({
      success: true,
      message: 'Vendor rejected successfully and notification email sent',
    });
  } catch (error) {
    console.error('Error rejecting vendor:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
