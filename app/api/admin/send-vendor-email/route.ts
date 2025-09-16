import { NextRequest, NextResponse } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';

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

    const {
      vendorId,
      emailType,
      rejectionReason,
      businessName,
      activationReason,
      deactivationReason,
    } = await request.json();

    if (!vendorId || !emailType) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get vendor user from Clerk
    const vendorUser = await clerk.users.getUser(vendorId);
    const vendorEmail = vendorUser.emailAddresses.find(
      (email: any) => email.id === vendorUser.primaryEmailAddressId
    )?.emailAddress;

    if (!vendorEmail) {
      return NextResponse.json(
        { error: 'Vendor email not found' },
        { status: 404 }
      );
    }

    // Prepare email content based on type
    let subject: string;
    let htmlContent: string;

    if (emailType === 'approval') {
      subject = '🎉 Your Couponly Vendor Application Has Been Approved!';
      htmlContent = `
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
    } else if (emailType === 'rejection') {
      subject = 'Update on Your Couponly Vendor Application';
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Vendor Application Update</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #6B7280 0%, #4B5563 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px;">Application Update</h1>
            <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">Regarding your vendor application</p>
          </div>
          
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <h2 style="color: #4B5563; margin-top: 0;">Dear ${businessName},</h2>
            
            <p>Thank you for your interest in joining Couponly as a vendor. After careful review of your application, we regret to inform you that we cannot approve your application at this time.</p>
            
            <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ef4444;">
              <h3 style="margin-top: 0; color: #dc2626;">Reason for Decision:</h3>
              <p style="margin: 0; font-style: italic;">${rejectionReason}</p>
            </div>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #3b82f6;">
              <h3 style="margin-top: 0; color: #333;">What You Can Do:</h3>
              <ul style="margin: 0; padding-left: 20px;">
                <li>Review the feedback provided above</li>
                <li>Address the mentioned concerns</li>
                <li>Submit a new application when ready</li>
                <li>Contact our support team for clarification</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.NEXT_PUBLIC_APP_URL}/register" 
                 style="background: #FF6825; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                Submit New Application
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
              <a href="${process.env.NEXT_PUBLIC_APP_URL}" style="color: #FF6825;">https://couponly-sage.vercel.app/</a>
            </p>
          </div>
        </body>
        </html>
      `;
    } else if (emailType === 'activation') {
      subject = '🎉 Your Couponly Account Has Been Reactivated!';
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Account Reactivated</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #10B981 0%, #059669 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px;">Welcome Back!</h1>
            <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">Your account has been reactivated</p>
          </div>
          
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <h2 style="color: #10B981; margin-top: 0;">Great news, ${businessName}!</h2>
            
            <p>We're pleased to inform you that your Couponly vendor account has been <strong>reactivated</strong>! You can now access your dashboard and resume your coupon campaigns.</p>
            
            <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10B981;">
              <h3 style="margin-top: 0; color: #166534;">Reactivation Details:</h3>
              <p style="margin: 0; font-style: italic;">${
                activationReason ||
                'Your account has been reviewed and reactivated.'
              }</p>
            </div>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #FF6825;">
              <h3 style="margin-top: 0; color: #333;">What's Available Now:</h3>
              <ul style="margin: 0; padding-left: 20px;">
                <li>Access to your vendor dashboard</li>
                <li>Create and manage coupon campaigns</li>
                <li>View performance analytics</li>
                <li>Reach thousands of customers</li>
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
                <strong>Need Help?</strong> Our support team is here to help you get back on track. Contact us at support@couponly.com
              </p>
            </div>
            
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            
            <p style="font-size: 14px; color: #666; text-align: center; margin: 0;">
              Best regards,<br>
              <strong>The Couponly Team</strong><br>
              <a href="${
                process.env.NEXT_PUBLIC_APP_URL
              }" style="color: #FF6825;">www.couponly.com</a>
            </p>
          </div>
        </body>
        </html>
      `;
    } else if (emailType === 'deactivation') {
      subject = 'Important: Your Couponly Account Status Update';
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Account Status Update</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px;">Account Update</h1>
            <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">Important information about your account</p>
          </div>
          
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <h2 style="color: #EF4444; margin-top: 0;">Dear ${businessName},</h2>
            
            <p>We're writing to inform you that your Couponly vendor account has been <strong>temporarily deactivated</strong>. This means your coupons are currently not visible to customers.</p>
            
            <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ef4444;">
              <h3 style="margin-top: 0; color: #dc2626;">Reason for Deactivation:</h3>
              <p style="margin: 0; font-style: italic;">${
                deactivationReason ||
                'Your account has been temporarily deactivated for review.'
              }</p>
            </div>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #3b82f6;">
              <h3 style="margin-top: 0; color: #333;">What This Means:</h3>
              <ul style="margin: 0; padding-left: 20px;">
                <li>Your coupons are temporarily hidden from customers</li>
                <li>You cannot create new coupon campaigns</li>
                <li>Your account is under review</li>
                <li>This action may be reversible upon review</li>
              </ul>
            </div>
            
            <div style="background: #e8f4fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0; font-size: 14px; color: #0066cc;">
                <strong>Questions or Concerns?</strong> Please contact our support team for clarification or to discuss your account status. Email us at support@couponly.com
              </p>
            </div>
            
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            
            <p style="font-size: 14px; color: #666; text-align: center; margin: 0;">
              Best regards,<br>
              <strong>The Couponly Team</strong><br>
              <a href="${
                process.env.NEXT_PUBLIC_APP_URL
              }" style="color: #FF6825;">www.couponly.com</a>
            </p>
          </div>
        </body>
        </html>
      `;
    } else {
      return NextResponse.json(
        { error: 'Invalid email type' },
        { status: 400 }
      );
    }

    // Debug: Check if API key is loaded
    console.log('BREVO_API_KEY exists:', !!process.env.BREVO_API_KEY);
    console.log(
      'BREVO_API_KEY starts with:',
      process.env.BREVO_API_KEY?.substring(0, 10)
    );

    if (!process.env.BREVO_API_KEY) {
      return NextResponse.json(
        { error: 'BREVO_API_KEY not configured' },
        { status: 500 }
      );
    }

    console.log('Attempting to send email to:', vendorEmail);
    console.log('Email subject:', subject);

    // Send email using Brevo (Sendinblue) API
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
          email: 'johnpaulose1990@gmail.com', // Use neutral domain instead of Gmail
        },
        to: [
          {
            email: vendorEmail,
            name: businessName,
          },
        ],
        subject: subject,
        htmlContent: htmlContent,
        // Add tracking and delivery options
        tags: ['vendor-notification', emailType],
        trackOpens: true,
        trackClicks: true,
      }),
    });

    const emailResult = await brevoResponse.json();
    console.log('Brevo response status:', brevoResponse.status);
    console.log('Brevo response:', emailResult);

    if (!brevoResponse.ok) {
      console.error('Brevo API error details:', {
        status: brevoResponse.status,
        statusText: brevoResponse.statusText,
        response: emailResult,
      });
      throw new Error(
        `Brevo API error (${brevoResponse.status}): ${
          emailResult.message || emailResult.code || 'Unknown error'
        }`
      );
    }

    return NextResponse.json({
      success: true,
      message: `${emailType} email sent successfully to ${vendorEmail}`,
    });
  } catch (error) {
    console.error('Error sending vendor email:', error);
    return NextResponse.json(
      { error: 'Failed to send email' },
      { status: 500 }
    );
  }
}
