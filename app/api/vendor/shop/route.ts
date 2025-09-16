import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createServerClerkSupabaseClient } from '@/lib/supabase';

// GET - Fetch vendor shop by vendor ID
export async function GET(request: NextRequest) {
  try {
    const { userId, getToken } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const vendorId = searchParams.get('vendorId');

    if (!vendorId) {
      return NextResponse.json({ error: 'Vendor ID is required' }, { status: 400 });
    }

    const token = await getToken();
    if (!token) {
      return NextResponse.json({ error: 'No authentication token' }, { status: 401 });
    }

    const supabase = createServerClerkSupabaseClient(token);
    
    const { data: shop, error } = await supabase
      .from('vendor_shops')
      .select('*')
      .eq('vendor_id', vendorId)
      .single();

    if (error) {
      console.error('Error fetching vendor shop:', error);
      return NextResponse.json({ error: 'Failed to fetch shop' }, { status: 500 });
    }

    return NextResponse.json(shop);
  } catch (error) {
    console.error('Error in GET /api/vendor/shop:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST - Create new vendor shop
export async function POST(request: NextRequest) {
  try {
    const { userId, getToken } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    
    // Validate required fields - match what the frontend actually sends
    const requiredFields = ['vendorId', 'name', 'category', 'latitude', 'longitude'];
    const missingFields = requiredFields.filter(field => !body[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json({ 
        error: `Missing required fields: ${missingFields.join(', ')}` 
      }, { status: 400 });
    }

    const token = await getToken();
    if (!token) {
      return NextResponse.json({ error: 'No authentication token' }, { status: 401 });
    }

    const supabase = createServerClerkSupabaseClient(token);

    // Check if vendor already has a shop
    const { data: existingShop, error: checkError } = await supabase
      .from('vendor_shops')
      .select('id')
      .eq('vendor_id', body.vendorId)
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      console.error('Error checking existing shop:', checkError);
      return NextResponse.json({ error: 'Failed to check existing shop' }, { status: 500 });
    }

    if (existingShop) {
      return NextResponse.json({ error: 'Vendor already has a shop profile' }, { status: 400 });
    }

    // Transform the data to match database schema
    const shopData = {
      vendor_id: body.vendorId,
      name: body.name,
      description: body.description,
      category: body.category,
      latitude: body.latitude,
      longitude: body.longitude,
      street_number: body.streetNumber,
      route: body.route,
      locality: body.locality,
      administrative_area_level_1: body.administrativeAreaLevel1,
      administrative_area_level_2: body.administrativeAreaLevel2,
      country: body.country,
      postal_code: body.postalCode,
      formatted_address: body.formattedAddress,
      phone_number: body.phoneNumber,
      email: body.email,
      website_url: body.websiteUrl,
      business_hours: body.businessHours,
      logo_url: body.logoUrl,
      cover_image_url: body.coverImageUrl,
      gallery_images: body.galleryImages
    };

    // Create new shop
    const { data: newShop, error: insertError } = await supabase
      .from('vendor_shops')
      .insert([shopData])
      .select()
      .single();

    if (insertError) {
      console.error('Error creating vendor shop:', insertError);
      return NextResponse.json({ error: 'Failed to create shop' }, { status: 500 });
    }

    return NextResponse.json(newShop, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/vendor/shop:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 