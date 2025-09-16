import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL environment variable');
}

if (!supabaseKey) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable');
}

export const supabase = createClient(supabaseUrl, supabaseKey);

// Service role client for server-side operations (bypasses RLS)
export const supabaseAdmin = supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

// Create a Supabase client that works with Clerk authentication
// Following the official Clerk-Supabase integration documentation
export const createClerkSupabaseClient = (
  getToken: () => Promise<string | null>
) => {
  return createClient(supabaseUrl, supabaseKey, {
    accessToken: async () => {
      const token = await getToken();
      return token || '';
    },
  });
};

// For server-side use with Clerk authentication
export const createServerClerkSupabaseClient = (clerkToken: string) => {
  return createClient(supabaseUrl, supabaseKey, {
    accessToken: () => Promise.resolve(clerkToken),
  });
};

// Types for database tables
export interface VendorData {
  id: string; // Clerk user ID
  business_name: string;
  contact_person: string;
  email: string;
  phone: string;
  address: string;
  registration_number: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string;
}

export interface AdminData {
  id: string; // Clerk user ID
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
}
