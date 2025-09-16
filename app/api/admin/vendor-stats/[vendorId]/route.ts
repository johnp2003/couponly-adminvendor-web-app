import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { auth } from '@clerk/nextjs/server';

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ vendorId: string }> }
) {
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

    // Await the params Promise
    const { vendorId } = await params;

    // Get vendor shops for this vendor
    const { data: vendorShops, error: shopError } = await supabase
      .from('vendor_shops')
      .select('id')
      .eq('vendor_id', vendorId);

    if (shopError) {
      return NextResponse.json(
        { error: `Failed to fetch vendor shops: ${shopError.message}` },
        { status: 500 }
      );
    }

    const shopIds = vendorShops.map((shop) => shop.id);

    if (shopIds.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          totalCoupons: 0,
          activeCoupons: 0,
          totalViews: 0,
          totalSaves: 0,
        },
      });
    }

    // Fetch coupon statistics for all vendor shops
    const { data: coupons, error: couponError } = await supabase
      .from('vendor_coupons')
      .select(
        `
        id,
        is_active,
        is_approved
      `
      )
      .in('vendor_shop_id', shopIds);

    if (couponError) {
      return NextResponse.json(
        { error: `Failed to fetch coupon statistics: ${couponError.message}` },
        { status: 500 }
      );
    }

    // Calculate statistics
    const totalCoupons = coupons.length;
    const activeCoupons = coupons.filter(
      (c) => c.is_active && c.is_approved
    ).length;

    // Get vendor-specific saves data using vendor_coupon_id
    const vendorCouponIds = coupons.map((c) => c.id);

    // Generate fake view counts (random number between total coupons * 5 and total coupons * 50)
    const minViews = totalCoupons * 5;
    const maxViews = totalCoupons * 50;
    let totalViews =
      totalCoupons > 0
        ? Math.floor(Math.random() * (maxViews - minViews + 1)) + minViews
        : 0;
    let totalSaves = 0;

    if (vendorCouponIds.length > 0) {
      // Get saves for this vendor's coupons using vendor_coupon_id
      const { data: savesData, error: savesError } = await supabase
        .from('user_saved_coupons')
        .select('id')
        .in('vendor_coupon_id', vendorCouponIds);

      if (savesError) {
        console.error('Error fetching saves data:', savesError);
      } else {
        totalSaves = savesData?.length || 0;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        totalCoupons,
        activeCoupons,
        totalViews,
        totalSaves,
      },
    });
  } catch (error) {
    console.error('Error fetching vendor statistics:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
