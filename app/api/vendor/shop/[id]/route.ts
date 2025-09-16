import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createServerClerkSupabaseClient } from '@/lib/supabase';

// PUT - Update existing vendor shop
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { userId, getToken } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    
    // Validate required fields - match what the frontend actually sends
    const requiredFields = ['name', 'category', 'latitude', 'longitude'];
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

    // Debug logging
    console.log('Shop update - User ID:', userId);
    console.log('Shop update - Shop ID:', id);
    console.log('Shop update - Vendor ID from body:', body.vendorId);

    // Check if shop exists and belongs to vendor
    const { data: existingShop, error: checkError } = await supabase
      .from('vendor_shops')
      .select('vendor_id')
      .eq('id', id)
      .single();

    console.log('Shop update - Existing shop:', existingShop);
    console.log('Shop update - Check error:', checkError);

    if (checkError) {
      console.error('Error checking shop:', checkError);
      return NextResponse.json({ error: 'Shop not found' }, { status: 404 });
    }

    if (existingShop.vendor_id !== body.vendorId) {
      return NextResponse.json({ error: 'Unauthorized to update this shop' }, { status: 403 });
    }

    // Transform the data to match database schema
    const shopData = {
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

    // Update shop
    const { data: updatedShop, error: updateError } = await supabase
      .from('vendor_shops')
      .update(shopData)
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating vendor shop:', updateError);
      return NextResponse.json({ error: 'Failed to update shop' }, { status: 500 });
    }

    return NextResponse.json(updatedShop);
  } catch (error) {
    console.error('Error in PUT /api/vendor/shop/[id]:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE - Delete vendor shop
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { userId, getToken } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const token = await getToken();
    if (!token) {
      return NextResponse.json({ error: 'No authentication token' }, { status: 401 });
    }

    const supabase = createServerClerkSupabaseClient(token);

    // Check if shop exists
    const { data: existingShop, error: checkError } = await supabase
      .from('vendor_shops')
      .select('id')
      .eq('id', id)
      .single();

    if (checkError) {
      console.error('Error checking shop:', checkError);
      return NextResponse.json({ error: 'Shop not found' }, { status: 404 });
    }

    // Delete shop
    const { error: deleteError } = await supabase
      .from('vendor_shops')
      .delete()
      .eq('id', id);

    if (deleteError) {
      console.error('Error deleting vendor shop:', deleteError);
      return NextResponse.json({ error: 'Failed to delete shop' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Shop deleted successfully' });
  } catch (error) {
    console.error('Error in DELETE /api/vendor/shop/[id]:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 