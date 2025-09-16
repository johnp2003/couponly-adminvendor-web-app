import { createClient } from '@supabase/supabase-js';

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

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
  shop_logo_url: string | null;
}

// Type for active vendors (frontend compatible)
export interface ActiveVendor {
  id: string;
  businessName: string;
  contactPerson: string;
  email: string;
  phone: string;
  registrationNumber: string | null;
  address: string | null;
  status: string;
  approvedDate: string | null;
  createdAt: string;
  updatedAt: string;
  shop_logo_url: string | null;
}

// Type for deactivated vendors (frontend compatible)
export interface DeactivatedVendor {
  id: string;
  businessName: string;
  contactPerson: string;
  email: string;
  phone: string;
  registrationNumber: string | null;
  address: string | null;
  status: string;
  rejectionReason: string | null;
  deactivatedDate: string | null;
  createdAt: string;
  updatedAt: string;
}

// Type for vendor statistics
export interface VendorStats {
  totalCoupons: number;
  activeCoupons: number;
  totalViews: number;
  totalSaves: number;
}

// Types for coupon operations
export interface VendorCouponRecord {
  id: string;
  title: string;
  code: string;
  description: string | null;
  terms_and_conditions: string | null;
  expiry_date: string | null;
  category: string;
  is_active: boolean;
  is_approved: boolean;
  coupon_image_url: string | null;
  created_at: string;
  updated_at: string;
  vendor_shop_name: string;
  vendor_shop_category: string;
  vendor_name: string;
  vendor_email: string;
  vendor_contact_person: string;
  vendor_phone: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface AdminMetrics {
  pendingVendors: number;
  activeVendors: number;
  deactivatedVendors: number;
  activeCoupons: number;
  flaggedCoupons: number;
}

export interface AuditLog {
  id: string;
  userName: string;
  action: string;
  type: 'vendor' | 'coupon' | 'admin' | 'system';
  details: string;
  metadata?: any;
  timestamp: string;
  createdAt: string;
}

export interface AuditLogsResponse {
  logs: AuditLog[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

// Get all pending vendors
export async function getPendingVendors(): Promise<VendorRecord[]> {
  try {
    const { data, error } = await supabase
      .from('vendors')
      .select(`
        *,
        vendor_shops(logo_url)
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching pending vendors:', error);
      return [];
    }

    // Transform the data to include shop_logo_url at the top level
    const transformedData = (data || []).map(vendor => ({
      ...vendor,
      shop_logo_url: vendor.vendor_shops?.[0]?.logo_url || null
    }));

    return transformedData;
  } catch (error) {
    console.error('Error in getPendingVendors:', error);
    return [];
  }
}

// Get all active vendors
export async function getActiveVendors(): Promise<ActiveVendor[]> {
  try {
    const response = await fetch('/api/admin/active-vendors', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch active vendors');
    }
    
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Error fetching active vendors:', error);
    return [];
  }
}

// Get all deactivated vendors
export async function getDeactivatedVendors(): Promise<DeactivatedVendor[]> {
  try {
    const response = await fetch('/api/admin/deactivated-vendors', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch deactivated vendors');
    }
    
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Error fetching deactivated vendors:', error);
    return [];
  }
}

// Get vendor statistics
export async function getVendorStats(vendorId: string): Promise<VendorStats> {
  try {
    const response = await fetch(`/api/admin/vendor-stats/${vendorId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch vendor statistics');
    }
    
    const result = await response.json();
    return result.data || { totalCoupons: 0, activeCoupons: 0, totalViews: 0, totalSaves: 0 };
  } catch (error) {
    console.error('Error fetching vendor statistics:', error);
    return { totalCoupons: 0, activeCoupons: 0, totalViews: 0, totalSaves: 0 };
  }
}

// Deactivate a vendor
export async function deactivateVendor(vendorId: string, reason?: string): Promise<void> {
  try {
    const response = await fetch('/api/admin/deactivate-vendor', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ vendorId, reason }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to deactivate vendor');
    }
  } catch (error) {
    console.error('Error deactivating vendor:', error);
    throw error;
  }
}

// Activate a vendor
export async function activateVendor(vendorId: string, reason?: string): Promise<void> {
  try {
    const response = await fetch('/api/admin/activate-vendor', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ vendorId, reason }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to activate vendor');
    }
  } catch (error) {
    console.error('Error activating vendor:', error);
    throw error;
  }
}

// Get all pending coupons for moderation
export async function getPendingCoupons(): Promise<VendorCouponRecord[]> {
  try {
    const response = await fetch('/api/admin/pending-coupons', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to fetch pending coupons');
    }
    
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Error fetching pending coupons:', error);
    return [];
  }
}

// Get vendor document info
export async function getVendorDocumentInfo(vendorId: string): Promise<{
  hasDocument: boolean;
  documentUrl?: string;
  uploadedAt?: string;
} | null> {
  try {
    const { data, error } = await supabase
      .from('vendors')
      .select('ssm_document_url, document_uploaded_at')
      .eq('id', vendorId)
      .single();

    if (error || !data) {
      console.error('Error fetching vendor document info:', error);
      return null;
    }

    if (!data.ssm_document_url) {
      return { hasDocument: false };
    }

    // Use the secure document viewing endpoint instead of public URLs
    const documentUrl = `/api/vendor-documents/${encodeURIComponent(data.ssm_document_url)}`;

    console.log('Document path:', data.ssm_document_url);
    console.log('Secure document URL:', documentUrl);

    return {
      hasDocument: true,
      documentUrl: documentUrl,
      uploadedAt: data.document_uploaded_at
    };
  } catch (error) {
    console.error('Error in getVendorDocumentInfo:', error);
    return null;
  }
}

// Client-side function to trigger server action for vendor approval
export async function approveVendor(vendorId: string): Promise<void> {
  try {
    const response = await fetch('/api/admin/approve-vendor', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ vendorId }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to approve vendor');
    }
  } catch (error) {
    console.error('Error approving vendor:', error);
    throw error;
  }
}

// Client-side function to trigger server action for vendor rejection
export async function rejectVendor(vendorId: string, rejectionReason: string, adminUserId: string): Promise<boolean> {
  try {
    const response = await fetch('/api/admin/reject-vendor', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ vendorId, rejectionReason, adminUserId }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to reject vendor');
    }
    
    return true;
  } catch (error) {
    console.error('Error rejecting vendor:', error);
    throw error;
  }
}

// Client-side function to trigger server action for coupon approval
export async function approveCoupon(couponId: string): Promise<void> {
  try {
    const response = await fetch('/api/admin/approve-coupon', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ couponId }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to approve coupon');
    }
  } catch (error) {
    console.error('Error approving coupon:', error);
    throw error;
  }
}

// Client-side function to trigger server action for coupon rejection
export async function rejectCoupon(couponId: string, rejectionReason: string): Promise<void> {
  try {
    const response = await fetch('/api/admin/reject-coupon', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ couponId, rejectionReason }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to reject coupon');
    }
  } catch (error) {
    console.error('Error rejecting coupon:', error);
    throw error;
  }
}

// Client-side function to trigger batch vendor approval
export async function batchApproveVendors(vendorIds: string[]): Promise<{
  totalProcessed: number;
  successful: number;
  failed: number;
  successfulVendorIds: string[];
  failedVendors: { vendorId: string; error: string }[];
}> {
  try {
    const response = await fetch('/api/admin/batch-approve-vendors', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ vendorIds }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to batch approve vendors');
    }
    
    const result = await response.json();
    return result.results;
  } catch (error) {
    console.error('Error batch approving vendors:', error);
    throw error;
  }
}

// Client-side function to trigger batch coupon approval
export async function batchApproveCoupons(couponIds: string[]): Promise<{
  totalProcessed: number;
  successful: number;
  failed: number;
  successfulCouponIds: string[];
  failedCoupons: { couponId: string; error: string }[];
}> {
  try {
    const response = await fetch('/api/admin/batch-approve-coupons', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ couponIds }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to batch approve coupons');
    }
    
    const result = await response.json();
    return result.results;
  } catch (error) {
    console.error('Error batch approving coupons:', error);
    throw error;
  }
}

export async function getAdminMetrics(): Promise<AdminMetrics> {
  try {
    const response = await fetch('/api/admin/metrics', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to fetch admin metrics');
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error fetching admin metrics:', error);
    // Return default metrics in case of error
    return {
      pendingVendors: 0,
      activeVendors: 0,
      deactivatedVendors: 0,
      activeCoupons: 0,
      flaggedCoupons: 0
    };
  }
}

export async function getAuditLogs(params?: {
  page?: number;
  limit?: number;
  type?: string;
  search?: string;
}): Promise<AuditLogsResponse> {
  try {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.type) queryParams.append('type', params.type);
    if (params?.search) queryParams.append('search', params.search);

    const url = `/api/admin/audit-logs${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to fetch audit logs');
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    // Return empty result in case of error
    return {
      logs: [],
      pagination: {
        currentPage: 1,
        totalPages: 0,
        totalCount: 0,
        hasNextPage: false,
        hasPreviousPage: false
      }
    };
  }
} 