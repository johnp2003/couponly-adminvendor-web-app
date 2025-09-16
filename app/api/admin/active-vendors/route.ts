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

    // Fetch active vendors with vendor shop logo
    const { data: activeVendors, error: fetchError } = await supabase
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
        created_at,
        updated_at,
        approved_at,
        approved_by,
        vendor_shops!inner(logo_url)
      `)
      .eq('status', 'approved')
      .order('approved_at', { ascending: false });

    if (fetchError) {
      return NextResponse.json(
        { error: `Failed to fetch active vendors: ${fetchError.message}` },
        { status: 500 }
      );
    }

    // Transform the data to match the frontend expectations
    const transformedVendors = activeVendors.map(vendor => ({
      id: vendor.id,
      businessName: vendor.business_name,
      contactPerson: vendor.contact_person_name,
      email: vendor.email,
      phone: vendor.phone_number,
      registrationNumber: vendor.business_registration_number,
      address: vendor.business_address,
      status: vendor.status,
      approvedDate: vendor.approved_at,
      createdAt: vendor.created_at,
      updatedAt: vendor.updated_at,
      shop_logo_url: vendor.vendor_shops?.[0]?.logo_url || null
    }));

    return NextResponse.json({
      success: true,
      data: transformedVendors,
      count: transformedVendors.length
    });
  } catch (error) {
    console.error('Error fetching active vendors:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 