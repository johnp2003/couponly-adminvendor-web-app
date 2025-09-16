import { NextRequest, NextResponse } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Function to send coupon approval email
async function sendCouponApprovalEmail(email: string, businessName: string, couponTitle: string, couponCode: string): Promise<void> {
  if (!process.env.BREVO_API_KEY) {
    throw new Error('BREVO_API_KEY not configured');
  }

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
        <h2 style="color: #FF6825; margin-top: 0;">Great news, ${businessName}!</h2>
        
        <p>We're excited to inform you that your coupon <strong>"${couponTitle}"</strong> (Code: <strong>${couponCode}</strong>) has been <strong>approved</strong> and is now live on Couponly!</p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #FF6825;">
          <h3 style="margin-top: 0; color: #333;">Coupon Details:</h3>
          <ul style="margin: 0; padding-left: 20px;">
            <li><strong>Title:</strong> ${couponTitle}</li>
            <li><strong>Code:</strong> ${couponCode}</li>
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

  const brevoResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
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
          email: email,
          name: businessName,
        },
      ],
      subject: subject,
      htmlContent: htmlContent,
      tags: ['coupon-notification', 'approval'],
      trackOpens: true,
      trackClicks: true,
    }),
  });

  if (!brevoResponse.ok) {
    const errorResult = await brevoResponse.json();
    throw new Error(`Brevo API error (${brevoResponse.status}): ${errorResult.message || 'Unknown error'}`);
  }
}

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

    const { couponIds } = await request.json();

    if (!couponIds || !Array.isArray(couponIds) || couponIds.length === 0) {
      return NextResponse.json(
        { error: 'Missing or invalid couponIds array' },
        { status: 400 }
      );
    }

    console.log('Batch approving coupons:', couponIds);

    const results = {
      successful: [] as string[],
      failed: [] as { couponId: string; error: string }[],
    };

    // Process each coupon approval
    for (const couponId of couponIds) {
      try {
        // Get coupon details first (same approach as individual approval)
        const { data: coupon, error: fetchError } = await supabase
          .from('vendor_coupons')
          .select('id, title, code, vendor_shop_id, is_approved, rejection_reason')
          .eq('id', couponId)
          .single();

        if (fetchError || !coupon) {
          results.failed.push({
            couponId,
            error: 'Coupon not found',
          });
          continue;
        }

        // Check if coupon is actually pending (not approved and not rejected)
        if (coupon.is_approved || coupon.rejection_reason !== null) {
          results.failed.push({
            couponId,
            error: `Coupon is not in pending status (approved: ${coupon.is_approved}, rejected: ${coupon.rejection_reason !== null})`,
          });
          continue;
        }

        // Get vendor shop details
        const { data: vendorShop, error: shopError } = await supabase
          .from('vendor_shops')
          .select('vendor_id')
          .eq('id', coupon.vendor_shop_id)
          .single();

        if (shopError || !vendorShop) {
          results.failed.push({
            couponId,
            error: 'Failed to fetch vendor shop details',
          });
          continue;
        }

        // Get vendor details
        const { data: vendor, error: vendorError } = await supabase
          .from('vendors')
          .select('email, business_name')
          .eq('id', vendorShop.vendor_id)
          .single();

        if (vendorError || !vendor) {
          results.failed.push({
            couponId,
            error: 'Failed to fetch vendor details',
          });
          continue;
        }

        // Update coupon status in Supabase (same as individual approval)
        const { data: updateData, error: supabaseError } = await supabase
          .from('vendor_coupons')
          .update({
            is_approved: true,
            is_active: true,
            approved_at: new Date().toISOString(),
            approved_by: userId,
            rejection_reason: null, // Clear any previous rejection reason
          })
          .eq('id', couponId)
          .select();

        if (supabaseError || !updateData || updateData.length === 0) {
          results.failed.push({
            couponId,
            error: 'Failed to update coupon status in database',
          });
          continue;
        }

        // Send approval email notification
        try {
          await sendCouponApprovalEmail(vendor.email, vendor.business_name, coupon.title, coupon.code);
          console.log(`Approval email sent successfully to ${vendor.email}`);
        } catch (emailError) {
          console.error(`Error sending approval email for coupon ${couponId}:`, emailError);
          // Continue with success even if email fails
        }

        console.log(`Coupon ${couponId} approved successfully`);

        results.successful.push(couponId);

      } catch (error) {
        console.error(`Error processing coupon ${couponId}:`, error);
        results.failed.push({
          couponId,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const totalProcessed = results.successful.length + results.failed.length;
    const successCount = results.successful.length;
    const failureCount = results.failed.length;

    console.log(`Batch coupon approval completed: ${successCount}/${totalProcessed} successful`);

    return NextResponse.json({
      success: true,
      message: `Batch approval completed: ${successCount}/${totalProcessed} coupons approved successfully`,
      results: {
        totalProcessed,
        successful: successCount,
        failed: failureCount,
        successfulCouponIds: results.successful,
        failedCoupons: results.failed,
      },
    });

  } catch (error) {
    console.error('Error in batch coupon approval:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
