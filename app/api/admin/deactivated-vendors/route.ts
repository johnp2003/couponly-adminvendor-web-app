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

    // Fetch deactivated vendors
    const { data: deactivatedVendors, error: fetchError } = await supabase
      .from('vendors')
      .select(`
        id,
        email,
        business_name,
        business_registration_number,
        contact_person_name,
        phone_number,
        business_address,
        status,
        rejection_reason,
        created_at,
        updated_at,
        rejected_at,
        rejected_by
      `)
      .eq('status', 'rejected')
      .order('rejected_at', { ascending: false });

    if (fetchError) {
      return NextResponse.json(
        { error: `Failed to fetch deactivated vendors: ${fetchError.message}` },
        { status: 500 }
      );
    }

    // Transform the data to match the frontend expectations
    const transformedVendors = deactivatedVendors.map(vendor => ({
      id: vendor.id,
      businessName: vendor.business_name,
      contactPerson: vendor.contact_person_name,
      email: vendor.email,
      phone: vendor.phone_number,
      registrationNumber: vendor.business_registration_number,
      address: vendor.business_address,
      status: vendor.status,
      rejectionReason: vendor.rejection_reason,
      deactivatedDate: vendor.rejected_at,
      createdAt: vendor.created_at,
      updatedAt: vendor.updated_at
    }));

    return NextResponse.json({
      success: true,
      data: transformedVendors,
      count: transformedVendors.length
    });
  } catch (error) {
    console.error('Error fetching deactivated vendors:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 