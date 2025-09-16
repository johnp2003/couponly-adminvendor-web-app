import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';

// Use service role key to bypass RLS for vendor's own coupon statistics
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const couponIds = searchParams.get('couponIds');

    if (!couponIds) {
      return NextResponse.json(
        { error: 'Coupon IDs are required' },
        { status: 400 }
      );
    }

    const couponIdArray = couponIds.split(',');

    // Verify that all requested coupons belong to this vendor
    const { data: vendorCoupons, error: verifyError } = await supabase
      .from('vendor_coupons')
      .select('id')
      .eq('vendor_id', userId)
      .in('id', couponIdArray);

    if (verifyError) {
      console.error('Error verifying vendor coupons:', verifyError);
      return NextResponse.json(
        { error: 'Failed to verify coupon ownership' },
        { status: 500 }
      );
    }

    // Only allow stats for coupons that belong to this vendor
    const verifiedCouponIds = vendorCoupons.map((c) => c.id);

    if (verifiedCouponIds.length === 0) {
      return NextResponse.json({});
    }

    // Get save counts for the verified coupons
    const { data: saveCounts, error: saveError } = await supabase
      .from('user_saved_coupons')
      .select('vendor_coupon_id')
      .in('vendor_coupon_id', verifiedCouponIds);

    if (saveError) {
      console.error('Error fetching save counts:', saveError);
      return NextResponse.json(
        { error: 'Failed to fetch save counts' },
        { status: 500 }
      );
    }

    // Create a map of coupon ID to save count
    const saveCountMap: Record<string, number> = {};

    // Initialize all verified coupons with 0 saves
    verifiedCouponIds.forEach((id) => {
      saveCountMap[id] = 0;
    });

    // Count saves for each coupon
    if (saveCounts) {
      saveCounts.forEach((save) => {
        if (
          save.vendor_coupon_id &&
          saveCountMap.hasOwnProperty(save.vendor_coupon_id)
        ) {
          saveCountMap[save.vendor_coupon_id]++;
        }
      });
    }

    return NextResponse.json(saveCountMap);
  } catch (error) {
    console.error('Error in GET /api/vendor/coupon-stats:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
