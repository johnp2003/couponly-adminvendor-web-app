import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createServerClerkSupabaseClient } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { userId, getToken } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get the Clerk session token for third-party auth
    const clerkToken = await getToken();

    if (!clerkToken) {
      return NextResponse.json(
        { error: 'Unable to get authentication token' },
        { status: 401 }
      );
    }

    const supabase = createServerClerkSupabaseClient(clerkToken);

    const body = await request.json();
    const {
      title,
      code,
      description,
      terms_and_conditions,
      expiry_date,
      category,
      coupon_image_url,
    } = body;

    // Validate required fields
    if (!title || !code || !category) {
      return NextResponse.json(
        {
          error:
            'Missing required fields: title, code, and category are required',
        },
        { status: 400 }
      );
    }

    // Get vendor's shop to use as vendor_shop_id
    const { data: shops, error: shopsError } = await supabase
      .from('vendor_shops')
      .select('*')
      .eq('vendor_id', userId);

    if (shopsError) {
      console.error('Error fetching vendor shops:', shopsError);
      return NextResponse.json(
        { error: 'Failed to fetch shops' },
        { status: 500 }
      );
    }

    if (!shops || shops.length === 0) {
      return NextResponse.json(
        {
          error:
            'No shop found. Please create and get approval for your shop first.',
        },
        { status: 400 }
      );
    }

    // Use the first approved shop
    const approvedShop = shops.find((shop) => shop.is_approved);
    if (!approvedShop) {
      return NextResponse.json(
        {
          error:
            'No approved shop found. Please wait for your shop to be approved.',
        },
        { status: 400 }
      );
    }

    // Create the coupon
    const couponData = {
      vendor_id: userId,
      vendor_shop_id: approvedShop.id,
      title,
      code: code.toUpperCase(),
      description: description || null,
      terms_and_conditions: terms_and_conditions || null,
      expiry_date: expiry_date || null,
      category,
      coupon_image_url: coupon_image_url || null,
      is_active: true,
      is_approved: false, // Coupons need admin approval
    };

    const { data: newCoupon, error: insertError } = await supabase
      .from('vendor_coupons')
      .insert([couponData])
      .select()
      .single();

    if (insertError) {
      console.error('Error creating coupon:', insertError);
      return NextResponse.json(
        {
          error: 'Failed to create coupon. Please try again.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        coupon: newCoupon,
        message: 'Coupon created successfully and submitted for approval.',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating coupon:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { userId, getToken } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = await getToken();
    if (!token) {
      return NextResponse.json(
        { error: 'No authentication token' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const vendorId = searchParams.get('vendorId');
    const limit = searchParams.get('limit');

    if (!vendorId) {
      return NextResponse.json(
        { error: 'Vendor ID is required' },
        { status: 400 }
      );
    }

    const supabase = createServerClerkSupabaseClient(token);

    let query = supabase
      .from('vendor_coupons')
      .select('*')
      .eq('vendor_id', vendorId)
      .order('created_at', { ascending: false });

    if (limit) {
      const limitNum = parseInt(limit, 10);
      if (!isNaN(limitNum) && limitNum > 0) {
        query = query.limit(limitNum);
      }
    }

    const { data: coupons, error } = await query;

    if (error) {
      console.error('Error fetching vendor coupons:', error);
      return NextResponse.json(
        { error: 'Failed to fetch coupons' },
        { status: 500 }
      );
    }

    if (!coupons || coupons.length === 0) {
      return NextResponse.json([]);
    }

    // Get save counts for each coupon
    const couponIds = coupons.map((c) => c.id);
    console.log('DEBUG: Fetching save counts for coupon IDs:', couponIds);

    const { data: saveCounts, error: saveError } = await supabase
      .from('user_saved_coupons')
      .select('vendor_coupon_id')
      .in('vendor_coupon_id', couponIds);

    if (saveError) {
      console.error('Error fetching save counts:', saveError);
      // Continue without save counts rather than failing
    } else {
      console.log('DEBUG: Save counts data:', saveCounts);
    }

    // Create a map of coupon ID to save count
    const saveCountMap = new Map<string, number>();
    if (saveCounts) {
      saveCounts.forEach((save) => {
        if (save.vendor_coupon_id) {
          const currentCount = saveCountMap.get(save.vendor_coupon_id) || 0;
          saveCountMap.set(save.vendor_coupon_id, currentCount + 1);
        }
      });
    }

    // Add save counts to coupon data
    const couponsWithStats = coupons.map((coupon) => ({
      ...coupon,
      save_count: saveCountMap.get(coupon.id) || 0,
      view_count: 0, // Views not implemented for vendor coupons yet
    }));

    return NextResponse.json(couponsWithStats);
  } catch (error) {
    console.error('Error in GET /api/vendor/coupons:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { userId, getToken } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = await getToken();
    if (!token) {
      return NextResponse.json(
        { error: 'No authentication token' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      id,
      title,
      code,
      description,
      terms_and_conditions,
      expiry_date,
      category,
      coupon_image_url,
    } = body;

    // Validate required fields
    if (!id || !title || !code || !category) {
      return NextResponse.json(
        {
          error:
            'Missing required fields: id, title, code, and category are required',
        },
        { status: 400 }
      );
    }

    const supabase = createServerClerkSupabaseClient(token);

    // Update the coupon
    const updateData: {
      title: string;
      code: string;
      description: string | null;
      terms_and_conditions: string | null;
      expiry_date: string | null;
      category: string;
      updated_at: string;
      coupon_image_url?: string | null;
    } = {
      title,
      code: code.toUpperCase(),
      description: description || null,
      terms_and_conditions: terms_and_conditions || null,
      expiry_date: expiry_date || null,
      category,
      updated_at: new Date().toISOString(),
    };

    // Only update coupon_image_url if it's provided
    if (coupon_image_url !== undefined) {
      updateData.coupon_image_url = coupon_image_url;
    }

    const { data: updatedCoupon, error: updateError } = await supabase
      .from('vendor_coupons')
      .update(updateData)
      .eq('id', id)
      .eq('vendor_id', userId) // Ensure user can only update their own coupons
      .select()
      .single();

    if (updateError) {
      console.error('Error updating coupon:', updateError);
      return NextResponse.json(
        {
          error: 'Failed to update coupon. Please try again.',
        },
        { status: 500 }
      );
    }

    if (!updatedCoupon) {
      return NextResponse.json(
        {
          error: 'Coupon not found or you do not have permission to update it.',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      coupon: updatedCoupon,
      message: 'Coupon updated successfully.',
    });
  } catch (error) {
    console.error('Error updating coupon:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId, getToken } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = await getToken();
    if (!token) {
      return NextResponse.json(
        { error: 'No authentication token' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const couponId = searchParams.get('id');

    if (!couponId) {
      return NextResponse.json(
        { error: 'Coupon ID is required' },
        { status: 400 }
      );
    }

    const supabase = createServerClerkSupabaseClient(token);

    // Instead of deleting, we'll deactivate the coupon
    const { data: updatedCoupon, error: updateError } = await supabase
      .from('vendor_coupons')
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', couponId)
      .eq('vendor_id', userId) // Ensure user can only deactivate their own coupons
      .select()
      .single();

    if (updateError) {
      console.error('Error deactivating coupon:', updateError);
      return NextResponse.json(
        {
          error: 'Failed to deactivate coupon. Please try again.',
        },
        { status: 500 }
      );
    }

    if (!updatedCoupon) {
      return NextResponse.json(
        {
          error:
            'Coupon not found or you do not have permission to deactivate it.',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      coupon: updatedCoupon,
      message: 'Coupon deactivated successfully.',
    });
  } catch (error) {
    console.error('Error deactivating coupon:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { userId, getToken } = await auth();

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = await getToken();
    if (!token) {
      return NextResponse.json(
        { error: 'No authentication token' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const couponId = searchParams.get('id');
    const action = searchParams.get('action');

    if (!couponId) {
      return NextResponse.json(
        { error: 'Coupon ID is required' },
        { status: 400 }
      );
    }

    if (!action || !['reactivate'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Only "reactivate" is supported.' },
        { status: 400 }
      );
    }

    const supabase = createServerClerkSupabaseClient(token);

    // First, check if the coupon exists and belongs to the user
    const { data: existingCoupon, error: fetchError } = await supabase
      .from('vendor_coupons')
      .select('id, is_active, is_approved')
      .eq('id', couponId)
      .eq('vendor_id', userId)
      .single();

    if (fetchError || !existingCoupon) {
      return NextResponse.json(
        {
          error: 'Coupon not found or you do not have permission to modify it.',
        },
        { status: 404 }
      );
    }

    // Only allow reactivation if the coupon is currently inactive
    if (existingCoupon.is_active) {
      return NextResponse.json(
        {
          error: 'Coupon is already active.',
        },
        { status: 400 }
      );
    }

    // Reactivate the coupon
    const { data: updatedCoupon, error: updateError } = await supabase
      .from('vendor_coupons')
      .update({
        is_active: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', couponId)
      .eq('vendor_id', userId)
      .select()
      .single();

    if (updateError) {
      console.error('Error reactivating coupon:', updateError);
      return NextResponse.json(
        {
          error: 'Failed to reactivate coupon. Please try again.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      coupon: updatedCoupon,
      message: 'Coupon reactivated successfully.',
    });
  } catch (error) {
    console.error('Error reactivating coupon:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}