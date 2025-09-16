import { NextRequest, NextResponse } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Function to send approval email
async function sendApprovalEmail(email: string, businessName: string): Promise<void> {
  console.log(`📧 Preparing to send approval email to: ${email} for business: ${businessName}`);
  
  if (!process.env.BREVO_API_KEY) {
    console.error('❌ BREVO_API_KEY not configured');
    throw new Error('BREVO_API_KEY not configured');
  }
  
  console.log('✅ BREVO_API_KEY is configured');

  const subject = '🎉 Your Couponly Vendor Application Has Been Approved!';
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Vendor Application Approved</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #FF6825 0%, #E55A1F 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">Congratulations!</h1>
        <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">Your vendor application has been approved</p>
      </div>
      
      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
        <h2 style="color: #FF6825; margin-top: 0;">Welcome to Couponly, ${businessName}!</h2>
        
        <p>We're excited to inform you that your vendor application has been <strong>approved</strong>! You can now access your vendor dashboard and start creating amazing coupon campaigns.</p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #FF6825;">
          <h3 style="margin-top: 0; color: #333;">What's Next?</h3>
          <ul style="margin: 0; padding-left: 20px;">
            <li>Log in to your vendor dashboard</li>
            <li>Complete your business profile</li>
            <li>Create your first coupon campaign</li>
            <li>Start reaching thousands of customers</li>
          </ul>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL}/login" 
             style="background: #FF6825; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Access Your Dashboard
          </a>
        </div>
        
        <div style="background: #e8f4fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0; font-size: 14px; color: #0066cc;">
            <strong>Need Help?</strong> Our support team is here to help you get started. Contact us at support@couponly.com
          </p>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
        
        <p style="font-size: 14px; color: #666; text-align: center; margin: 0;">
          Best regards,<br>
          <strong>The Couponly Team</strong><br>
          <a href="${process.env.NEXT_PUBLIC_APP_URL}" style="color: #FF6825;">https://couponly-sage.vercel.app/</a>
        </p>
      </div>
    </body>
    </html>
  `;

  console.log('📤 Sending email via Brevo API...');
  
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
      tags: ['vendor-notification', 'approval'],
      trackOpens: true,
      trackClicks: true,
    }),
  });

  console.log(`📨 Brevo API response status: ${brevoResponse.status}`);

  if (!brevoResponse.ok) {
    const errorResult = await brevoResponse.json();
    console.error('❌ Brevo API error details:', errorResult);
    throw new Error(`Brevo API error (${brevoResponse.status}): ${errorResult.message || 'Unknown error'}`);
  }
  
  const successResult = await brevoResponse.json();
  console.log('✅ Brevo API success response:', successResult);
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

    const { vendorIds } = await request.json();

    if (!vendorIds || !Array.isArray(vendorIds) || vendorIds.length === 0) {
      return NextResponse.json(
        { error: 'Missing or invalid vendorIds array' },
        { status: 400 }
      );
    }

    console.log('Batch approving vendors:', vendorIds);

    const results = {
      successful: [] as string[],
      failed: [] as { vendorId: string; error: string }[],
    };

    // Process each vendor approval
    for (const vendorId of vendorIds) {
      try {
        // Get vendor details first
        const { data: vendor, error: fetchError } = await supabase
          .from('vendors')
          .select('id, email, business_name, status')
          .eq('id', vendorId)
          .single();

        if (fetchError || !vendor) {
          results.failed.push({
            vendorId,
            error: 'Vendor not found',
          });
          continue;
        }

        if (vendor.status !== 'pending') {
          results.failed.push({
            vendorId,
            error: `Vendor is not in pending status (current: ${vendor.status})`,
          });
          continue;
        }

        // Update vendor status in Supabase
        const { data: updateData, error: supabaseError } = await supabase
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

        if (supabaseError || !updateData || updateData.length === 0) {
          results.failed.push({
            vendorId,
            error: 'Failed to update vendor status in database',
          });
          continue;
        }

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
        } catch (clerkError) {
          console.error(`Error updating Clerk metadata for vendor ${vendorId}:`, clerkError);
          // Continue with success even if Clerk update fails
        }

        // Send approval email notification
        try {
          console.log(`Attempting to send approval email to ${vendor.email} for ${vendor.business_name}`);
          await sendApprovalEmail(vendor.email, vendor.business_name);
          console.log(`✅ Approval email sent successfully to ${vendor.email}`);
        } catch (emailError) {
          console.error(`❌ Error sending approval email for vendor ${vendorId}:`, emailError);
          // Continue with success even if email fails
        }

        results.successful.push(vendorId);
        console.log(`Vendor ${vendorId} approved successfully`);

      } catch (error) {
        console.error(`Error processing vendor ${vendorId}:`, error);
        results.failed.push({
          vendorId,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const totalProcessed = results.successful.length + results.failed.length;
    const successCount = results.successful.length;
    const failureCount = results.failed.length;

    console.log(`Batch approval completed: ${successCount}/${totalProcessed} successful`);

    return NextResponse.json({
      success: true,
      message: `Batch approval completed: ${successCount}/${totalProcessed} vendors approved successfully`,
      results: {
        totalProcessed,
        successful: successCount,
        failed: failureCount,
        successfulVendorIds: results.successful,
        failedVendors: results.failed,
      },
    });

  } catch (error) {
    console.error('Error in batch approval:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
