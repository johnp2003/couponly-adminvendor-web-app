'use server'

import { checkRole } from '@/utils/roles'
import { clerkClient } from '@clerk/nextjs/server'
import { createClient } from '@supabase/supabase-js'

// Initialize Supabase with service role key for admin operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function setRole(formData: FormData) {
  const client = await clerkClient()

  // Check that the user trying to set the role is an admin
  if (!(await checkRole('admin'))) {
    return { message: 'Not Authorized' }
  }

  try {
    const res = await client.users.updateUserMetadata(formData.get('id') as string, {
      publicMetadata: { role: formData.get('role') },
    })
    return { message: res.publicMetadata }
  } catch (err) {
    return { message: err }
  }
}

export async function removeRole(formData: FormData) {
  const client = await clerkClient()

  // Check that the user trying to remove the role is an admin
  if (!(await checkRole('admin'))) {
    return { message: 'Not Authorized' }
  }

  try {
    const res = await client.users.updateUserMetadata(formData.get('id') as string, {
      publicMetadata: { role: null },
    })
    return { message: res.publicMetadata }
  } catch (err) {
    return { message: err }
  }
}

export async function syncUserRoleFromDatabase(userId: string) {
  const client = await clerkClient()

  try {
    // Check if user is an admin in Supabase
    const { data: adminData } = await supabase
      .from('admins')
      .select('role, is_active')
      .eq('id', userId)
      .single()
    
    if (adminData && adminData.is_active) {
      // Update Clerk metadata with admin role
      const res = await client.users.updateUserMetadata(userId, {
        publicMetadata: { role: 'admin' },
        privateMetadata: { supabaseRole: 'admin', isActive: true }
      })
      console.log('Synced admin role for user:', userId)
      return { success: true, role: 'admin', message: 'Admin role synced successfully' }
    }

    // Check if user is a vendor in Supabase
    const { data: vendorData } = await supabase
      .from('vendors')
      .select('status')
      .eq('id', userId)
      .single()
    
    if (vendorData && vendorData.status === 'approved') {
      // Update Clerk metadata with vendor role
      const res = await client.users.updateUserMetadata(userId, {
        publicMetadata: { role: 'vendor' },
        privateMetadata: { supabaseRole: 'vendor', status: vendorData.status }
      })
      console.log('Synced vendor role for user:', userId)
      return { success: true, role: 'vendor', message: 'Vendor role synced successfully' }
    }

    // User not found in either table or not approved
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { role: null },
      privateMetadata: { supabaseRole: null }
    })
    return { success: false, role: null, message: 'User not found in admin or approved vendor records' }

  } catch (error: any) {
    console.error('Error syncing user role from database:', error)
    return { success: false, error: error?.message || 'Unknown error occurred' }
  }
}

export async function syncAllUsersFromDatabase() {
  // Check that the user trying to sync is an admin
  if (!(await checkRole('admin'))) {
    return { message: 'Not Authorized' }
  }

  const client = await clerkClient()
  let syncedCount = 0
  let errorCount = 0

  try {
    // Get all users from Clerk
    const users = await client.users.getUserList({ limit: 100 })
    
    for (const user of users.data) {
      try {
        await syncUserRoleFromDatabase(user.id)
        syncedCount++
      } catch (error) {
        console.error(`Error syncing user ${user.id}:`, error)
        errorCount++
      }
    }

    return { 
      success: true, 
      message: `Sync completed. ${syncedCount} users synced, ${errorCount} errors.` 
    }
  } catch (error: any) {
    console.error('Error in batch sync:', error)
    return { success: false, message: 'Batch sync failed', error: error?.message || 'Unknown error occurred' }
  }
} 