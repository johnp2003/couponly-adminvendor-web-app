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

    const { vendorId } = await request.json();

    if (!vendorId) {
      return NextResponse.json(
        { error: 'Missing required field: vendorId' },
        { status: 400 }
      );
    }

    console.log('Approving vendor:', vendorId);

    // Update vendor status in Supabase
    const { data, error: supabaseError } = await supabase
      .from('vendors')
      .update({
        status: 'approved',
        approved: true,
        approved_by: userId,
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', vendorId)
      .select();

    if (supabaseError) {
      console.error('Supabase error:', supabaseError);
      return NextResponse.json(
        { error: 'Failed to update vendor status in database' },
        { status: 500 }
      );
    }

    if (!data || data.length === 0) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 });
    }

    console.log('Vendor approved successfully:', data[0]);

    // Update vendor status in Clerk (set access to true)
    try {
      const vendorUser = await clerk.users.getUser(vendorId);
      await clerk.users.updateUserMetadata(vendorId, {
        publicMetadata: {
          ...vendorUser.publicMetadata,
          access: true,
          status: 'approved',
        },
        unsafeMetadata: {
          ...vendorUser.unsafeMetadata,
          access: true,
          status: 'approved',
        },
      });
      console.log('Clerk metadata updated for approved vendor');
    } catch (clerkError) {
      console.error('Error updating Clerk metadata:', clerkError);
      // Don't fail the entire operation if Clerk update fails
    }

    return NextResponse.json({
      success: true,
      message: 'Vendor approved successfully',
      vendor: data[0],
    });
  } catch (error) {
    console.error('Error approving vendor:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
