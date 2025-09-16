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
    const { couponId, rejectionReason } = await request.json();
    if (!couponId) {
      return NextResponse.json(
        { error: 'Coupon ID is required' },
        { status: 400 }
      );
    }
    if (!rejectionReason || rejectionReason.trim() === '') {
      return NextResponse.json(
        { error: 'Rejection reason is required' },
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
        is_approved: false,
        is_active: false,
        approved_at: null,
        approved_by: null,
        rejection_reason: rejectionReason,
        updated_at: new Date().toISOString(),
      })
      .eq('id', couponId);

    if (supabaseError) {
      return NextResponse.json(
        { error: `Failed to update coupon status: ${supabaseError.message}` },
        { status: 500 }
      );
    }

    // Send rejection email notification directly
    try {
      if (!process.env.BREVO_API_KEY) {
        console.error('BREVO_API_KEY not configured');
      } else {
        const subject = 'Update on Your Coupon Submission';
        const htmlContent = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Coupon Update</title>
          </head>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #6B7280 0%, #4B5563 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 28px;">Coupon Update</h1>
              <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">Regarding your coupon submission</p>
            </div>
            
            <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
              <h2 style="color: #4B5563; margin-top: 0;">Dear ${vendor.business_name},</h2>
              
              <p>Thank you for submitting your coupon <strong>"${coupon.title}"</strong> (Code: <strong>${coupon.code}</strong>). After careful review, we regret to inform you that we cannot approve this coupon at this time.</p>
              
              <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ef4444;">
                <h3 style="margin-top: 0; color: #dc2626;">Reason for Decision:</h3>
                <p style="margin: 0; font-style: italic;">${rejectionReason}</p>
              </div>
              
              <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #3b82f6;">
                <h3 style="margin-top: 0; color: #333;">What You Can Do:</h3>
                <ul style="margin: 0; padding-left: 20px;">
                  <li>Review the feedback provided above</li>
                  <li>Make necessary adjustments to your coupon</li>
                  <li>Submit an updated version</li>
                  <li>Contact our support team for clarification</li>
                </ul>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/vendor/dashboard" 
                   style="background: #FF6825; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                  Create New Coupon
                </a>
              </div>
              
              <div style="background: #e8f4fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0; font-size: 14px; color: #0066cc;">
                  <strong>Questions?</strong> Our support team is available to help clarify any concerns. Contact us at support@couponly.com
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
          'Attempting to send coupon rejection email to:',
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
              tags: ['coupon-notification', 'rejection'],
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
          console.error('Failed to send rejection email via Brevo');
        } else {
          console.log('Rejection email sent successfully via Brevo');
        }
      }
    } catch (emailError) {
      console.error('Error sending rejection email:', emailError);
      // Don't fail the entire operation if email fails
    }

    return NextResponse.json({
      success: true,
      message: 'Coupon rejected successfully and notification email sent',
    });
  } catch (error) {
    console.error('Error rejecting coupon:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
