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

    // Fetch vendor statistics
    const [
      { count: pendingVendors },
      { count: activeVendors },
      { count: deactivatedVendors },
      { count: activeCoupons },
      { count: flaggedCoupons }
    ] = await Promise.all([
      supabase
        .from('vendors')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending'),
      
      supabase
        .from('vendors')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'approved'),
      
      supabase
        .from('vendors')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'rejected'),
      
      supabase
        .from('vendor_coupons')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)
        .eq('is_approved', true),
      
      // For now, flagged coupons are those that are pending approval or rejected
      supabase
        .from('vendor_coupons')
        .select('*', { count: 'exact', head: true })
        .or('is_approved.eq.false,rejection_reason.not.is.null')
    ]);

    return NextResponse.json({
      success: true,
      data: {
        pendingVendors: pendingVendors || 0,
        activeVendors: activeVendors || 0,
        deactivatedVendors: deactivatedVendors || 0,
        activeCoupons: activeCoupons || 0,
        flaggedCoupons: flaggedCoupons || 0
      }
    });
  } catch (error) {
    console.error('Error fetching admin metrics:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 