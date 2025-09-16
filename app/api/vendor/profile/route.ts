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
    
    const { data: vendor, error } = await supabase
      .from('vendors')
      .select('*')
      .eq('id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching vendor profile:', error);
      return NextResponse.json({ error: 'Failed to fetch vendor profile' }, { status: 500 });
    }

    if (!vendor) {
      // Return a default vendor structure if no record exists
      return NextResponse.json({
        id: userId,
        email: '', // Will be populated from Clerk
        business_name: '',
        business_registration_number: null,
        contact_person_name: '',
        phone_number: '',
        business_address: null,
        status: 'pending',
        approved: false,
        ssm_document_url: null,
        created_at: null,
        updated_at: null
      });
    }

    return NextResponse.json(vendor);
  } catch (error) {
    console.error('Error in GET /api/vendor/profile:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { userId, getToken } = await auth();
    
    console.log('PUT /api/vendor/profile - userId:', userId);
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = await getToken();
    if (!token) {
      return NextResponse.json({ error: 'No authentication token' }, { status: 401 });
    }

    const body = await request.json();
    console.log('PUT /api/vendor/profile - request body:', body);
    
    const { 
      business_name, 
      contact_person_name, 
      phone_number, 
      business_address, 
      business_registration_number,
      email 
    } = body;

    // Validate required fields
    if (!business_name || !contact_person_name || !phone_number) {
      return NextResponse.json({ 
        error: 'Missing required fields: business_name, contact_person_name, and phone_number are required' 
      }, { status: 400 });
    }

    const supabase = createServerClerkSupabaseClient(token);

    // First, check if vendor exists
    console.log('PUT /api/vendor/profile - checking if vendor exists for userId:', userId);
    const { data: existingVendor, error: fetchError } = await supabase
      .from('vendors')
      .select('*')
      .eq('id', userId)
      .single();

    console.log('PUT /api/vendor/profile - existing vendor:', existingVendor);
    console.log('PUT /api/vendor/profile - fetch error:', fetchError);

    let updatedVendor;

    if (fetchError && fetchError.code === 'PGRST116') {
      // Vendor doesn't exist, create new record
      console.log('PUT /api/vendor/profile - vendor does not exist, creating new record');
      const { data: newVendor, error: createError } = await supabase
        .from('vendors')
        .insert({
          id: userId,
          email: email || '', // Get from request body
          business_name,
          contact_person_name,
          phone_number,
          business_address: business_address || null,
          business_registration_number: business_registration_number || null,
          status: 'pending',
          approved: false,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      console.log('PUT /api/vendor/profile - create result:', newVendor);
      console.log('PUT /api/vendor/profile - create error:', createError);

      if (createError) {
        console.error('Error creating vendor profile:', createError);
        return NextResponse.json({ 
          error: 'Failed to create vendor profile. Please try again.' 
        }, { status: 500 });
      }

      updatedVendor = newVendor;
    } else if (fetchError) {
      console.error('Error fetching vendor for update:', fetchError);
      return NextResponse.json({ 
        error: 'Failed to fetch vendor profile. Please try again.' 
      }, { status: 500 });
    } else {
      // Vendor exists, update it
      console.log('PUT /api/vendor/profile - vendor exists, updating record');
      
      // Now perform the update
      const { data: updated, error: updateError } = await supabase
        .from('vendors')
        .update({
          business_name,
          contact_person_name,
          phone_number,
          business_address: business_address || null,
          business_registration_number: business_registration_number || null,
          email: email || existingVendor.email,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select('*')  // Explicitly select all columns
        .single();

      console.log('PUT /api/vendor/profile - update result:', updated);
      console.log('PUT /api/vendor/profile - update error:', updateError);

      if (updateError) {
        console.error('Error updating vendor profile:', updateError);
        return NextResponse.json({ 
          error: 'Failed to update vendor profile. Please try again.' 
        }, { status: 500 });
      }

      if (!updated) {
        return NextResponse.json({ 
          error: 'Failed to update vendor profile. Record not found.' 
        }, { status: 404 });
      }

      updatedVendor = updated;
    }

    if (!updatedVendor) {
      return NextResponse.json({ 
        error: 'Failed to save vendor profile.' 
      }, { status: 500 });
    }

    console.log('PUT /api/vendor/profile - final result:', updatedVendor);

    return NextResponse.json({ 
      success: true, 
      vendor: updatedVendor,
      message: 'Vendor profile saved successfully.'
    });

  } catch (error) {
    console.error('Error updating vendor profile:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
} 