import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { auth } from '@clerk/nextjs/server';

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
  try {
    // Check if user is authenticated and is an admin
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify admin role
    const { data: adminData } = await supabase
      .from('admins')
      .select('role')
      .eq('id', userId)
      .single();

    if (!adminData) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      );
    }

    // Fetch pending coupons with vendor and shop information
    // Only show coupons that are not approved AND not rejected (rejection_reason is null)
    const { data: pendingCoupons, error: fetchError } = await supabase
      .from('vendor_coupons')
      .select(
        `
        id,
        title,
        code,
        description,
        terms_and_conditions,
        expiry_date,
        category,
        is_active,
        is_approved,
        coupon_image_url,
        created_at,
        updated_at,
        vendor_shop_id,
        vendor_shops!inner (
          id,
          name,
          category,
          vendor_id,
          vendors!inner (
            id,
            email,
            business_name,
            contact_person_name,
            phone_number
          )
        )
      `
      )
      .eq('is_approved', false)
      .is('rejection_reason', null)
      .order('created_at', { ascending: false });

    if (fetchError) {
      return NextResponse.json(
        { error: `Failed to fetch pending coupons: ${fetchError.message}` },
        { status: 500 }
      );
    }

    // Transform the data to match the frontend expectations
    const transformedCoupons = pendingCoupons.map((coupon) => {
      // Ensure shop and vendor are objects, not arrays
      const shop = Array.isArray(coupon.vendor_shops)
        ? coupon.vendor_shops[0]
        : coupon.vendor_shops;
      const vendor =
        shop && Array.isArray(shop.vendors) ? shop.vendors[0] : shop?.vendors;

      return {
        id: coupon.id,
        title: coupon.title,
        code: coupon.code,
        description: coupon.description,
        terms_and_conditions: coupon.terms_and_conditions,
        expiry_date: coupon.expiry_date,
        category: coupon.category,
        is_active: coupon.is_active,
        is_approved: coupon.is_approved,
        coupon_image_url: coupon.coupon_image_url,
        created_at: coupon.created_at,
        updated_at: coupon.updated_at,
        vendor_shop_name:
          shop && !Array.isArray(shop)
            ? shop.name || 'Unknown Shop'
            : 'Unknown Shop',
        vendor_shop_category:
          shop && !Array.isArray(shop) ? shop.category || 'Unknown' : 'Unknown',
        vendor_name:
          vendor && !Array.isArray(vendor)
            ? vendor.business_name || 'Unknown Vendor'
            : 'Unknown Vendor',
        vendor_email:
          vendor && !Array.isArray(vendor)
            ? vendor.email || 'No email'
            : 'No email',
        vendor_contact_person:
          vendor && !Array.isArray(vendor)
            ? vendor.contact_person_name || 'Unknown'
            : 'Unknown',
        vendor_phone:
          vendor && !Array.isArray(vendor)
            ? vendor.phone_number || 'No phone'
            : 'No phone',
        status: 'pending', // All fetched coupons are pending
      };
    });

    return NextResponse.json({
      success: true,
      data: transformedCoupons,
      count: transformedCoupons.length,
    });
  } catch (error) {
    console.error('Error fetching pending coupons:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
