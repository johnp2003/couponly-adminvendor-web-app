import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.CLERK_SECRET_KEY!
);

export async function GET(request: Request) {
  try {
    // List all buckets
    const { data: buckets, error: bucketsError } =
      await supabase.storage.listBuckets();

    if (bucketsError) {
      return NextResponse.json(
        { error: `Failed to list buckets: ${bucketsError.message}` },
        { status: 500 }
      );
    }

    // Get vendor-documents bucket details
    const vendorDocumentsBucket = buckets.find(
      (b) => b.name === 'vendor-documents'
    );

    if (!vendorDocumentsBucket) {
      return NextResponse.json(
        { error: 'vendor-documents bucket not found' },
        { status: 404 }
      );
    }

    // List files in vendor-documents bucket
    const { data: files, error: filesError } = await supabase.storage
      .from('vendor-documents')
      .list('temp');

    if (filesError) {
      return NextResponse.json(
        { error: `Failed to list files: ${filesError.message}` },
        { status: 500 }
      );
    }

    // Get a sample vendor with document
    const { data: vendor, error: vendorError } = await supabase
      .from('vendors')
      .select('id, business_name, ssm_document_url, document_uploaded_at')
      .not('ssm_document_url', 'is', null)
      .limit(1)
      .single();

    if (vendorError) {
      console.log('No vendor with document found');
    }

    // If we have a vendor with document, get the public URL
    let publicUrl = null;
    if (vendor && vendor.ssm_document_url) {
      const { data: publicUrlData } = await supabase.storage
        .from('vendor-documents')
        .getPublicUrl(vendor.ssm_document_url);

      publicUrl = publicUrlData.publicUrl;
    }

    return NextResponse.json({
      buckets,
      vendorDocumentsBucket,
      tempFiles: files,
      sampleVendorWithDocument: vendor,
      publicUrl,
    });
  } catch (error) {
    console.error('Debug error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
