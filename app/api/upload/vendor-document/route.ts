import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // Use service role for admin operations
);

// Allowed file types and size limits
const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg', 
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// Store pending uploads with file data (in production, use Redis or database)
interface PendingUpload {
  fileName: string;
  fileData: Buffer;
  contentType: string;
  originalName: string;
  uploadedPath?: string;
}

const pendingUploads = new Map<string, PendingUpload>();

export async function POST(request: NextRequest) {
  try {
    console.log('Upload request received');
    
    const url = new URL(request.url);
    const action = url.searchParams.get('action'); // 'prepare' or 'commit'
    
    // Generate or get session ID
    let sessionId = request.headers.get('x-session-id') || request.headers.get('x-forwarded-for') || uuidv4();
    
    if (action === 'commit') {
      // Commit the previously prepared file
      const pendingUpload = pendingUploads.get(sessionId);
      
      if (!pendingUpload) {
        return NextResponse.json({ error: 'No file prepared for upload' }, { status: 400 });
      }

      // Generate unique filename for final storage
      const timestamp = new Date().getTime();
      const fileExtension = pendingUpload.fileName.split('.').pop();
      const uniqueFileName = `vendor-doc-${timestamp}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = `temp/${uniqueFileName}`;

      console.log('Committing upload to path:', filePath);

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from('vendor-documents')
        .upload(filePath, pendingUpload.fileData, {
          contentType: pendingUpload.contentType,
          metadata: {
            originalName: pendingUpload.originalName,
            uploadedAt: new Date().toISOString(),
            sessionId: sessionId
          }
        });

      if (error) {
        console.error('Storage upload error:', error);
        return NextResponse.json({ 
          error: 'Failed to upload file to storage: ' + error.message 
        }, { status: 500 });
      }

      console.log('Commit successful:', data);

      // Update the pending upload with the actual path
      pendingUpload.uploadedPath = data.path;
      pendingUploads.set(sessionId, pendingUpload);

      return NextResponse.json({ 
        fileName: uniqueFileName,
        filePath: data.path,
        sessionId: sessionId,
        message: 'File uploaded successfully' 
      });
    }
    
    // Default action: prepare (validate and store in memory)
    const formData = await request.formData();
    const file = formData.get('file') as File;

    console.log('File received for preparation:', file?.name, file?.type, file?.size);

    if (!file) {
      console.log('No file provided');
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      console.log('Invalid file type:', file.type);
      return NextResponse.json({ 
        error: 'Invalid file type. Only PDF, Word documents, and images are allowed.' 
      }, { status: 400 });
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      console.log('File too large:', file.size);
      return NextResponse.json({ 
        error: 'File too large. Maximum size is 10MB.' 
      }, { status: 400 });
    }

    // Convert file to buffer and store in memory
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Store the file data temporarily
    const pendingUpload: PendingUpload = {
      fileName: file.name,
      fileData: buffer,
      contentType: file.type,
      originalName: file.name
    };

    pendingUploads.set(sessionId, pendingUpload);

    console.log('File prepared for upload:', file.name);

    return NextResponse.json({ 
      fileName: file.name,
      sessionId: sessionId,
      message: 'File prepared for upload',
      prepared: true
    });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const sessionId = request.headers.get('x-session-id') || 'anonymous';
    
    // Get the file path from pending uploads
    const pendingUpload = pendingUploads.get(sessionId);
    
    if (pendingUpload?.uploadedPath) {
      // Delete from Supabase Storage if it was already uploaded
      const { error } = await supabase.storage
        .from('vendor-documents')
        .remove([pendingUpload.uploadedPath]);

      if (error) {
        console.error('Storage delete error:', error);
      }
    }

    // Remove from pending uploads
    pendingUploads.delete(sessionId);

    return NextResponse.json({ message: 'File deleted successfully' });

  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
} 