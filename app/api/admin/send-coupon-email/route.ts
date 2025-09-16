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
      vendorEmail,
      businessName,
      emailType,
      couponTitle,
      couponCode,
      rejectionReason,
    } = await request.json();

    if (
      !vendorEmail ||
      !emailType ||
      !businessName ||
      !couponTitle ||
      !couponCode
    ) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Prepare email content based on type
    let subject: string;
    let htmlContent: string;

    if (emailType === 'approval') {
      subject = '🎉 Your Coupon Has Been Approved!';
      htmlContent = `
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
    } else if (emailType === 'rejection') {
      subject = 'Update on Your Coupon Submission';
      htmlContent = `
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
            <h2 style="color: #4B5563; margin-top: 0;">Dear ${businessName},</h2>
            
            <p>Thank you for submitting your coupon <strong>"${couponTitle}"</strong> (Code: <strong>${couponCode}</strong>). After careful review, we regret to inform you that we cannot approve this coupon at this time.</p>
            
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
    } else {
      return NextResponse.json(
        { error: 'Invalid email type' },
        { status: 400 }
      );
    }

    if (!process.env.BREVO_API_KEY) {
      return NextResponse.json(
        { error: 'BREVO_API_KEY not configured' },
        { status: 500 }
      );
    }

    console.log('Attempting to send coupon email to:', vendorEmail);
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
          email: 'johnpaulose1990@gmail.com',
        },
        to: [
          {
            email: vendorEmail,
            name: businessName,
          },
        ],
        subject: subject,
        htmlContent: htmlContent,
        tags: ['coupon-notification', emailType],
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
      message: `Coupon ${emailType} email sent successfully to ${vendorEmail}`,
    });
  } catch (error) {
    console.error('Error sending coupon email:', error);
    return NextResponse.json(
      { error: 'Failed to send email' },
      { status: 500 }
    );
  }
}
