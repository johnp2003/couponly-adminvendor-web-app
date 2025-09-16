import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.CLERK_SECRET_KEY!
);

export async function GET(request: Request) {
  try {
    // Create a simple test file
    const testContent = 'This is a test document';
    const testBuffer = Buffer.from(testContent);

    // Generate a test file path
    const timestamp = new Date().getTime();
    const testFilePath = `test/test-document-${timestamp}.txt`;

    // Upload the test file
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('vendor-documents')
      .upload(testFilePath, testBuffer, {
        contentType: 'text/plain',
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        {
          error: `Upload failed: ${uploadError.message}`,
        },
        { status: 500 }
      );
    }

    // Get the public URL
    const { data: publicUrlData } = await supabase.storage
      .from('vendor-documents')
      .getPublicUrl(testFilePath);

    // Create a test vendor record with the document URL
    const testVendorId = `test-${timestamp}`;
    const { data: vendorData, error: vendorError } = await supabase
      .from('vendors')
      .insert({
        id: testVendorId,
        business_name: 'Test Business',
        contact_person_name: 'Test Person',
        email: `test-${timestamp}@example.com`,
        phone_number: '+123456789',
        business_registration_number: 'TEST123',
        status: 'pending',
        approved: false,
        ssm_document_url: testFilePath,
        document_uploaded_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (vendorError) {
      // Clean up the uploaded file
      await supabase.storage.from('vendor-documents').remove([testFilePath]);

      return NextResponse.json(
        {
          error: `Failed to create test vendor: ${vendorError.message}`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Test document uploaded and vendor created successfully',
      uploadData,
      publicUrl: publicUrlData.publicUrl,
      vendorData,
    });
  } catch (error) {
    console.error('Test error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}
