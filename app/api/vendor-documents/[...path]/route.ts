import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { auth } from '@clerk/nextjs/server';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // Use service role for document access
);

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    // Check authentication
    const { userId } = await auth();

    if (!userId) {
      console.log('No user ID found - unauthorized access attempt');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('Authenticated user ID:', userId);

    // Check if user is admin
    const { data: adminData, error: adminError } = await supabase
      .from('admins')
      .select('id, role')
      .eq('id', userId)
      .single();

    if (adminError) {
      console.error('Error checking admin status:', adminError);
    }

    const isAdmin = !!adminData;
    console.log('Admin data:', adminData);
    console.log('Is Admin:', isAdmin);

    // Await params as required by NextJS
    const params = await context.params;
    
    // Reconstruct the file path
    const filePath = params.path.join('/');

    console.log('Attempting to access file:', filePath);

    // For admins, allow access to all documents
    // For vendors, only allow access to their own documents (path should start with their user ID)
    if (!isAdmin) {
      console.log('User is not admin, checking vendor access...');
      // For vendors, check if the path starts with their user ID
      const pathParts = filePath.split('/');
      if (pathParts.length < 2 || pathParts[0] !== userId) {
        console.log('Access denied for vendor - path does not match user ID');
        return NextResponse.json({ error: 'Access denied' }, { status: 403 });
      }
    } else {
      console.log('Admin access granted for file:', filePath);
    }

    // Download the file from Supabase Storage
    const { data: fileData, error } = await supabase.storage
      .from('vendor-documents')
      .download(filePath);

    if (error) {
      console.error('Error downloading file:', error);
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    if (!fileData) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Get file info for proper content type
    const { data: fileInfo } = await supabase.storage
      .from('vendor-documents')
      .list('', {
        search: filePath.split('/').pop(),
      });

    // Convert blob to buffer
    const arrayBuffer = await fileData.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Determine content type
    const fileExtension = filePath.split('.').pop()?.toLowerCase();
    let contentType = 'application/octet-stream';

    switch (fileExtension) {
      case 'pdf':
        contentType = 'application/pdf';
        break;
      case 'jpg':
      case 'jpeg':
        contentType = 'image/jpeg';
        break;
      case 'png':
        contentType = 'image/png';
        break;
      case 'doc':
        contentType = 'application/msword';
        break;
      case 'docx':
        contentType =
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        break;
    }

    // Return the file with appropriate headers
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${filePath
          .split('/')
          .pop()}"`,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Error serving document:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
