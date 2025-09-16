import {
  supabase,
  createClerkSupabaseClient,
  createServerClerkSupabaseClient,
} from '../supabase';
import { SupabaseClient } from '@supabase/supabase-js';

export interface VendorProfile {
  id: string;
  email: string;
  business_name: string;
  business_registration_number: string | null;
  contact_person_name: string;
  phone_number: string;
  business_address: string | null;
  status: string;
  approved: boolean;
  ssm_document_url: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface VendorCoupon {
  id: string;
  vendor_id: string;
  vendor_shop_id: string;
  title: string;
  code: string;
  description: string | null;
  terms_and_conditions: string | null;
  expiry_date: string | null;
  source_url: string | null;
  category: string;
  is_active: boolean;
  coupon_image_url: string | null;
  is_approved: boolean;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface VendorShop {
  id: string;
  vendor_id: string;
  name: string;
  description: string | null;
  category: string;
  formatted_address: string;
  phone_number: string | null;
  email: string | null;
  website_url: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  rating: number;
  review_count: number;
  is_active: boolean;
  is_approved: boolean;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface VendorMetrics {
  activeCoupons: number;
  expiringCoupons: number;
  totalViews: number;
  totalSaves: number;
  pendingCoupons: number;
  totalShops: number;
}

// Get vendor profile by Clerk user ID - now uses API route
export async function getVendorProfile(
  clerkUserId: string
): Promise<VendorProfile | null> {
  try {
    const response = await fetch(`/api/vendor/profile?userId=${clerkUserId}`, {
      method: 'GET',
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('Failed to fetch vendor profile:', response.statusText);
      return null;
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching vendor profile:', error);
    return null;
  }
}

// Get vendor coupons - now uses API route
export async function getVendorCoupons(
  vendorId: string
): Promise<VendorCoupon[]> {
  try {
    const response = await fetch(`/api/vendor/coupons?vendorId=${vendorId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Important for including cookies/session
    });

    if (!response.ok) {
      console.error('Error fetching vendor coupons:', response.statusText);
      return [];
    }

    const data = await response.json();
    return data || [];
  } catch (error) {
    console.error('Error in getVendorCoupons:', error);
    return [];
  }
}

// Get vendor shops - now uses API route
export async function getVendorShops(vendorId: string): Promise<VendorShop[]> {
  try {
    const response = await fetch(`/api/vendor/shop?vendorId=${vendorId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Important for including cookies/session
    });

    if (!response.ok) {
      console.error('Error fetching vendor shops:', response.statusText);
      return [];
    }

    const data = await response.json();
    return data ? [data] : []; // Shop API returns single object, not array
  } catch (error) {
    console.error('Error in getVendorShops:', error);
    return [];
  }
}

// Get vendor metrics - now uses API route
export async function getVendorMetrics(
  vendorId: string
): Promise<VendorMetrics> {
  try {
    const response = await fetch('/api/vendor/metrics', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Important for including cookies/session
    });

    if (!response.ok) {
      console.error('Error fetching vendor metrics:', response.statusText);
      return {
        activeCoupons: 0,
        expiringCoupons: 0,
        totalViews: 0,
        totalSaves: 0,
        pendingCoupons: 0,
        totalShops: 0,
      };
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error in getVendorMetrics:', error);
    return {
      activeCoupons: 0,
      expiringCoupons: 0,
      totalViews: 0,
      totalSaves: 0,
      pendingCoupons: 0,
      totalShops: 0,
    };
  }
}

// Get recent coupons (last 3) - now uses API route
export async function getRecentCoupons(
  vendorId: string,
  limit: number = 3
): Promise<VendorCoupon[]> {
  try {
    const response = await fetch(
      `/api/vendor/coupons?vendorId=${vendorId}&limit=${limit}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Important for including cookies/session
      }
    );

    if (!response.ok) {
      console.error('Error fetching recent coupons:', response.statusText);
      return [];
    }

    const data = await response.json();
    return (data || []).slice(0, limit);
  } catch (error) {
    console.error('Error in getRecentCoupons:', error);
    return [];
  }
}

// Check if vendor is approved - now uses API route
export async function isVendorApproved(clerkUserId: string): Promise<boolean> {
  try {
    const profile = await getVendorProfile(clerkUserId);
    return profile?.status === 'approved';
  } catch (error) {
    console.error('Error checking vendor approval status:', error);
    return false;
  }
}

// Create vendor coupon - this function is now handled by API route
// Keeping this for backward compatibility but it should use the API route
export async function createVendorCoupon(
  couponData: {
    vendor_id: string;
    vendor_shop_id: string;
    title: string;
    code: string;
    description?: string | null;
    terms_and_conditions?: string | null;
    expiry_date?: string | null;
    category: string;
    coupon_image_url?: string | null;
    source_url?: string | null;
  },
  clerkToken?: string
): Promise<VendorCoupon | null> {
  try {
    // Use API route instead of direct database access
    const response = await fetch('/api/vendor/coupons', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(couponData),
    });

    if (!response.ok) {
      console.error('Error creating vendor coupon:', response.statusText);
      return null;
    }

    const result = await response.json();
    return result.coupon;
  } catch (error) {
    console.error('Error in createVendorCoupon:', error);
    return null;
  }
}

// Update vendor coupon - now uses API route
export async function updateVendorCoupon(
  couponId: string,
  updates: {
    title?: string;
    code?: string;
    description?: string;
    terms_and_conditions?: string;
    expiry_date?: string;
    category?: string;
    coupon_image_url?: string;
  }
): Promise<VendorCoupon | null> {
  try {
    const response = await fetch('/api/vendor/coupons', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        id: couponId,
        ...updates,
      }),
    });

    if (!response.ok) {
      console.error('Error updating vendor coupon:', response.statusText);
      return null;
    }

    const result = await response.json();
    return result.coupon;
  } catch (error) {
    console.error('Error in updateVendorCoupon:', error);
    return null;
  }
}

// Delete vendor coupon - now uses API route (deactivates the coupon)
export async function deleteVendorCoupon(couponId: string): Promise<boolean> {
  try {
    const response = await fetch(`/api/vendor/coupons?id=${couponId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('Error deleting vendor coupon:', response.statusText);
      return false;
    }

    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error in deleteVendorCoupon:', error);
    return false;
  }
}

// Reactivate vendor coupon - now uses API route
export async function reactivateVendorCoupon(couponId: string): Promise<boolean> {
  try {
    const response = await fetch(`/api/vendor/coupons?id=${couponId}&action=reactivate`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      console.error('Error reactivating vendor coupon:', response.statusText);
      return false;
    }

    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error in reactivateVendorCoupon:', error);
    return false;
  }
}

// Get coupon statistics (save counts) for vendor's coupons
export async function getVendorCouponStats(
  couponIds: string[]
): Promise<Record<string, number>> {
  try {
    if (couponIds.length === 0) {
      return {};
    }

    const response = await fetch(
      `/api/vendor/coupon-stats?couponIds=${couponIds.join(',')}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      }
    );

    if (!response.ok) {
      console.error('Error fetching coupon stats:', response.statusText);
      return {};
    }

    const data = await response.json();
    return data || {};
  } catch (error) {
    console.error('Error in getVendorCouponStats:', error);
    return {};
  }
}

export async function updateVendorProfile(
  clerkUserId: string,
  updates: Partial<
    Pick<
      VendorProfile,
      | 'business_name'
      | 'contact_person_name'
      | 'phone_number'
      | 'business_address'
      | 'business_registration_number'
      | 'email'
    >
  >
): Promise<VendorProfile | null> {
  try {
    const response = await fetch('/api/vendor/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        userId: clerkUserId,
        ...updates,
      }),
    });

    if (!response.ok) {
      console.error('Failed to update vendor profile:', response.statusText);
      return null;
    }

    const data = await response.json();
    return data.vendor;
  } catch (error) {
    console.error('Error updating vendor profile:', error);
    return null;
  }
}
