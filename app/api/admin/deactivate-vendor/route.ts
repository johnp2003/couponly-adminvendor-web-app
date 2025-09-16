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

    console.log("TEST VENDOR ID:", vendorId);

    // First, get vendor details
    const { data: vendor, error: fetchError } = await supabase
      .from('vendors')
      .select(`
        id,
        business_name,
        email
      `)
      .eq('id', vendorId)
      .single();

    if (fetchError) {
      return NextResponse.json(
        { error: `Failed to fetch vendor: ${fetchError.message}` },
        { status: 500 }
      );
    }

    // Update vendor status to 'rejected' (deactivated)
    const { error: updateError } = await supabase
      .from('vendors')
      .update({
        status: 'rejected',
        rejection_reason: reason || 'Account deactivated by admin',
        rejected_by: userId,
        rejected_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', vendorId);

    if (updateError) {
      return NextResponse.json(
        { error: `Failed to deactivate vendor: ${updateError.message}` },
        { status: 500 }
      );
    }

    // Deactivate all vendor shops
    const { error: shopsError } = await supabase
      .from('vendor_shops')
      .update({
        is_active: false,
        is_approved: false,
        updated_at: new Date().toISOString(),
      })
      .eq('vendor_id', vendorId);

    if (shopsError) {
      console.error('Error deactivating vendor shops:', shopsError);
    }

    // Deactivate all vendor coupons
    const { data: vendorShops } = await supabase
      .from('vendor_shops')
      .select('id')
      .eq('vendor_id', vendorId);

    if (vendorShops && vendorShops.length > 0) {
      const shopIds = vendorShops.map(shop => shop.id);
      
      const { error: couponsError } = await supabase
        .from('vendor_coupons')
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .in('vendor_shop_id', shopIds);

      if (couponsError) {
        console.error('Error deactivating vendor coupons:', couponsError);
      }
    }

    // Send email notification (simplified for this example)
    console.log(
      `Sending deactivation email to ${vendor.email} for business "${vendor.business_name}"`
    );

    return NextResponse.json({ 
      success: true,
      message: 'Vendor deactivated successfully'
    });
  } catch (error) {
    console.error('Error deactivating vendor:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 