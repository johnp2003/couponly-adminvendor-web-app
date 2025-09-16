import { auth } from "@clerk/nextjs/server"

// Role checking utility for server components (following Clerk documentation)
export async function checkRole(role: string) {
  const { sessionClaims } = await auth()
  return sessionClaims?.metadata?.role === role
} 