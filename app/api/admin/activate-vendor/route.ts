import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { auth } from '@clerk/nextjs/server';

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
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

    // Parse request body
    const { vendorId, reason } = await request.json();
    if (!vendorId) {
      return NextResponse.json(
        { error: 'Vendor ID is required' },
        { status: 400 }
      );
    }

    // First, get vendor details to ensure it exists
    const { data: vendor, error: fetchError } = await supabase
      .from('vendors')
      .select(`
        id,
        business_name,
        email,
        status
      `)
      .eq('id', vendorId)
      .single();

    if (fetchError) {
      return NextResponse.json(
        { error: `Failed to fetch vendor: ${fetchError.message}` },
        { status: 500 }
      );
    }

    if (vendor.status === 'approved') {
      return NextResponse.json(
        { error: 'Vendor is already active' },
        { status: 400 }
      );
    }

    // Update vendor status to 'approved' (reactivated)
    const { error: updateError } = await supabase
      .from('vendors')
      .update({
        status: 'approved',
        rejection_reason: null, // Clear previous rejection reason
        approved_by: userId,
        approved_at: new Date().toISOString(),
        rejected_by: null,
        rejected_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', vendorId);

    if (updateError) {
      return NextResponse.json(
        { error: `Failed to activate vendor: ${updateError.message}` },
        { status: 500 }
      );
    }

    // Reactivate all vendor shops
    const { error: shopsError } = await supabase
      .from('vendor_shops')
      .update({
        is_active: true,
        is_approved: true,
        updated_at: new Date().toISOString(),
      })
      .eq('vendor_id', vendorId);

    if (shopsError) {
      console.error('Error reactivating vendor shops:', shopsError);
    }

    // Reactivate all vendor coupons that were previously approved
    const { data: vendorShops } = await supabase
      .from('vendor_shops')
      .select('id')
      .eq('vendor_id', vendorId);

    if (vendorShops && vendorShops.length > 0) {
      const shopIds = vendorShops.map(shop => shop.id);
      
      // Only reactivate coupons that are approved
      const { error: couponsError } = await supabase
        .from('vendor_coupons')
        .update({
          is_active: true,
          updated_at: new Date().toISOString(),
        })
        .in('vendor_shop_id', shopIds)
        .eq('is_approved', true);

      if (couponsError) {
        console.error('Error reactivating vendor coupons:', couponsError);
      }
    }

    // Send email notification (simplified for this example)
    console.log(
      `Sending reactivation email to ${vendor.email} for business "${vendor.business_name}". Reason: ${reason || 'Account reactivated by admin'}`
    );

    return NextResponse.json({ 
      success: true,
      message: 'Vendor activated successfully'
    });
  } catch (error) {
    console.error('Error activating vendor:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 