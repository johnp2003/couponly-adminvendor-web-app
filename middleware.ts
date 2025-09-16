import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Roles } from '@/types/globals'

const isAdminRoute = createRouteMatcher(['/admin(.*)'])
const isVendorRoute = createRouteMatcher(['/vendor(.*)'])
const isProtectedRoute = createRouteMatcher(['/admin(.*)', '/vendor(.*)'])

// Initialize Supabase client for middleware
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

async function getUserRoleFromDatabase(userId: string): Promise<Roles | null> {
  try {
    // Check if user is an admin
    const { data: adminData } = await supabase
      .from('admins')
      .select('role')
      .eq('id', userId)
      .single()
    
    if (adminData) {
      return 'admin'
    }

    // Check if user is a vendor
    const { data: vendorData } = await supabase
      .from('vendors')
      .select('status')
      .eq('id', userId)
      .single()
    
    if (vendorData && vendorData.status === 'approved') {
      return 'vendor'
    }

    return null
  } catch (error) {
    console.error('Error fetching user role from database:', error)
    return null
  }
}

export default clerkMiddleware(async (auth, req) => {
  const { userId, sessionClaims } = await auth()
  
  // Redirect to landing page if trying to access protected routes without auth
  if (isProtectedRoute(req) && !userId) {
    const url = new URL('/', req.url)
    return NextResponse.redirect(url)
  }

  // If user is authenticated, check roles
  if (userId && sessionClaims) {
    let userRole: Roles | null = sessionClaims?.metadata?.role || null
    
    // If role is not in metadata, check database as fallback
    if (!userRole) {
      userRole = await getUserRoleFromDatabase(userId)
    }
    
    console.log('User role middleware:', userRole)

    // Protect admin routes - only allow admin role
    if (isAdminRoute(req) && userRole !== 'admin') {
      const url = new URL('/', req.url)
      return NextResponse.redirect(url)
    }

    // Protect vendor routes - only allow vendor role
    if (isVendorRoute(req) && userRole !== 'vendor') {
      const url = new URL('/', req.url)
      return NextResponse.redirect(url)
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
} 