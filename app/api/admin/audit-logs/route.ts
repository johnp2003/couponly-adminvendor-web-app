import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { auth } from '@clerk/nextjs/server';

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
  try {
    // Check if user is authenticated and is an admin
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify admin role
    const { data: adminData } = await supabase
      .from('admins')
      .select('role')
      .eq('id', userId)
      .single();

    if (!adminData) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      );
    }

    // Parse query parameters
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '50', 10);
    const type = url.searchParams.get('type');
    const search = url.searchParams.get('search');

    // Calculate offset for pagination
    const offset = (page - 1) * limit;

    // Build query
    let query = supabase
      .from('audit_logs')
      .select('*')
      .order('timestamp', { ascending: false });

    // Apply filters
    if (type && type !== 'all') {
      query = query.eq('type', type);
    }

    if (search) {
      query = query.or(`details.ilike.%${search}%,user_name.ilike.%${search}%,action.ilike.%${search}%`);
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1);

    const { data: logs, error, count } = await query;

    if (error) {
      console.error('Error fetching audit logs:', error);
      return NextResponse.json(
        { error: 'Failed to fetch audit logs' },
        { status: 500 }
      );
    }

    // Get total count for pagination
    let countQuery = supabase
      .from('audit_logs')
      .select('*', { count: 'exact', head: true });

    if (type && type !== 'all') {
      countQuery = countQuery.eq('type', type);
    }

    if (search) {
      countQuery = countQuery.or(`details.ilike.%${search}%,user_name.ilike.%${search}%,action.ilike.%${search}%`);
    }

    const { count: totalCount } = await countQuery;

    // Transform the data for frontend
    const transformedLogs = logs?.map(log => ({
      id: log.id,
      userName: log.user_name,
      action: log.action,
      type: log.type,
      details: log.details,
      metadata: log.metadata,
      timestamp: log.timestamp,
      createdAt: log.created_at
    })) || [];

    return NextResponse.json({
      success: true,
      data: {
        logs: transformedLogs,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil((totalCount || 0) / limit),
          totalCount: totalCount || 0,
          hasNextPage: page * limit < (totalCount || 0),
          hasPreviousPage: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 