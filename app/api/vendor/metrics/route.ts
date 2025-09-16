import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createServerClerkSupabaseClient } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    const { userId, getToken } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = await getToken();
    if (!token) {
      return NextResponse.json({ error: 'No authentication token' }, { status: 401 });
    }

    const supabase = createServerClerkSupabaseClient(token);
    
    // Get coupons data for metrics
    const { data: coupons, error: couponsError } = await supabase
      .from('vendor_coupons')
      .select('*')
      .eq('vendor_id', userId)
      .order('created_at', { ascending: false });

    if (couponsError) {
      console.error('Error fetching vendor coupons:', couponsError);
      return NextResponse.json({ error: 'Failed to fetch coupons' }, { status: 500 });
    }

    // Get shops data for metrics
    const { data: shops, error: shopsError } = await supabase
      .from('vendor_shops')
      .select('*')
      .eq('vendor_id', userId)
      .order('created_at', { ascending: false });

    if (shopsError) {
      console.error('Error fetching vendor shops:', shopsError);
      return NextResponse.json({ error: 'Failed to fetch shops' }, { status: 500 });
    }

    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const activeCoupons = (coupons || []).filter(c => c.is_active && c.is_approved).length;
    const expiringCoupons = (coupons || []).filter(c => {
      if (!c.expiry_date || !c.is_active || !c.is_approved) return false;
      const expiryDate = new Date(c.expiry_date);
      return expiryDate <= sevenDaysFromNow && expiryDate >= now;
    }).length;
    
    const pendingCoupons = (coupons || []).filter(c => !c.is_approved).length;
    
    // For now, we'll use placeholder values for views and saves
    // These would need to be tracked in separate analytics tables
    const totalViews = activeCoupons * 150; // Placeholder calculation
    const totalSaves = activeCoupons * 25; // Placeholder calculation
    
    const metrics = {
      activeCoupons,
      expiringCoupons,
      totalViews,
      totalSaves,
      pendingCoupons,
      totalShops: (shops || []).length
    };

    return NextResponse.json(metrics);
  } catch (error) {
    console.error('Error in GET /api/vendor/metrics:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 