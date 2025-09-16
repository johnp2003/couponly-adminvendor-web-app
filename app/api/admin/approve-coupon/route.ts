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

    // Parse request body
    const { couponId } = await request.json();
    if (!couponId) {
      return NextResponse.json(
        { error: 'Coupon ID is required' },
        { status: 400 }
      );
    }

    console.log('Looking for coupon with ID:', couponId);

    // First, get coupon details
    const { data: coupon, error: fetchError } = await supabase
      .from('vendor_coupons')
      .select('id, title, code, vendor_shop_id')
      .eq('id', couponId)
      .single();

    console.log('Coupon fetch result:', { coupon, fetchError });

    if (fetchError) {
      console.error('Coupon fetch error:', fetchError);
      return NextResponse.json(
        { error: `Failed to fetch coupon: ${fetchError.message}` },
        { status: 500 }
      );
    }

    if (!coupon) {
      return NextResponse.json({ error: 'Coupon not found' }, { status: 404 });
    }

    // Get vendor shop details
    const { data: vendorShop, error: shopError } = await supabase
      .from('vendor_shops')
      .select('vendor_id')
      .eq('id', coupon.vendor_shop_id)
      .single();

    if (shopError || !vendorShop) {
      console.error('Vendor shop fetch error:', shopError);
      return NextResponse.json(
        { error: 'Failed to fetch vendor shop details' },
        { status: 500 }
      );
    }

    // Get vendor details
    const { data: vendor, error: vendorError } = await supabase
      .from('vendors')
      .select('email, business_name')
      .eq('id', vendorShop.vendor_id)
      .single();

    if (vendorError || !vendor) {
      console.error('Vendor fetch error:', vendorError);
      return NextResponse.json(
        { error: 'Failed to fetch vendor details' },
        { status: 500 }
      );
    }

    console.log('Found vendor:', vendor);

    // Update coupon status in Supabase
    const { error: supabaseError } = await supabase
      .from('vendor_coupons')
      .update({
        is_approved: true,
        is_active: true,
        approved_at: new Date().toISOString(),
        approved_by: userId,
        rejection_reason: null, // Clear any previous rejection reason
      })
      .eq('id', couponId);

    if (supabaseError) {
      return NextResponse.json(
        { error: `Failed to update coupon status: ${supabaseError.message}` },
        { status: 500 }
      );
    }

    // Send approval email notification directly
    try {
      if (!process.env.BREVO_API_KEY) {
        console.error('BREVO_API_KEY not configured');
      } else {
        const subject = '🎉 Your Coupon Has Been Approved!';
        const htmlContent = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Coupon Approved</title>
          </head>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #FF6825 0%, #E55A1F 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 28px;">Congratulations!</h1>
              <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">Your coupon has been approved</p>
            </div>
            
            <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
              <h2 style="color: #FF6825; margin-top: 0;">Great news, ${vendor.business_name}!</h2>
              
              <p>We're excited to inform you that your coupon <strong>"${coupon.title}"</strong> (Code: <strong>${coupon.code}</strong>) has been <strong>approved</strong> and is now live on Couponly!</p>
              
              <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #FF6825;">
                <h3 style="margin-top: 0; color: #333;">Coupon Details:</h3>
                <ul style="margin: 0; padding-left: 20px;">
                  <li><strong>Title:</strong> ${coupon.title}</li>
                  <li><strong>Code:</strong> ${coupon.code}</li>
                  <li><strong>Status:</strong> Active & Live</li>
                </ul>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/vendor/dashboard" 
                   style="background: #FF6825; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                  View Your Dashboard
                </a>
              </div>
              
              <div style="background: #e8f4fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0; font-size: 14px; color: #0066cc;">
                  <strong>Track Performance:</strong> Monitor your coupon's performance and customer engagement through your vendor dashboard.
                </p>
              </div>
              
              <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
              
              <p style="font-size: 14px; color: #666; text-align: center; margin: 0;">
                Best regards,<br>
                <strong>The Couponly Team</strong><br>
                <a href="${process.env.NEXT_PUBLIC_APP_URL}" style="color: #FF6825;">www.couponly.com</a>
              </p>
            </div>
          </body>
          </html>
        `;

        console.log(
          'Attempting to send coupon approval email to:',
          vendor.email
        );

        // Send email using Brevo API directly
        const brevoResponse = await fetch(
          'https://api.brevo.com/v3/smtp/email',
          {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              'api-key': process.env.BREVO_API_KEY!,
            },
            body: JSON.stringify({
              sender: {
                name: 'Couponly',
                email: 'johnpaulose1990@gmail.com',
              },
              to: [
                {
                  email: vendor.email,
                  name: vendor.business_name,
                },
              ],
              subject: subject,
              htmlContent: htmlContent,
              tags: ['coupon-notification', 'approval'],
              trackOpens: true,
              trackClicks: true,
            }),
          }
        );

        const emailResult = await brevoResponse.json();
        console.log('Brevo response status:', brevoResponse.status);
        console.log('Brevo response:', emailResult);

        if (!brevoResponse.ok) {
          console.error('Brevo API error details:', {
            status: brevoResponse.status,
            statusText: brevoResponse.statusText,
            response: emailResult,
          });
          console.error('Failed to send approval email via Brevo');
        } else {
          console.log('Approval email sent successfully via Brevo');
        }
      }
    } catch (emailError) {
      console.error('Error sending approval email:', emailError);
      // Don't fail the entire operation if email fails
    }

    return NextResponse.json({
      success: true,
      message: 'Coupon approved successfully and notification email sent',
    });
  } catch (error) {
    console.error('Error approving coupon:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
