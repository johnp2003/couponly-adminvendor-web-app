'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole: 'vendor' | 'admin';
  fallbackPath?: string;
}

export function ProtectedRoute({ children, requiredRole, fallbackPath = '/' }: ProtectedRouteProps) {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    if (isLoaded) {
      if (!user) {
        // User is not authenticated, redirect to fallback
        router.push(fallbackPath);
        return;
      }

      // Check both publicMetadata and unsafeMetadata for role
      const userRole = (user.publicMetadata?.role || user.unsafeMetadata?.role) as string;
      
      if (userRole !== requiredRole) {
        // User doesn't have the required role
        if (userRole === 'admin') {
          router.push('/admin/dashboard');
        } else if (userRole === 'vendor') {
          router.push('/vendor/dashboard');
        } else {
          router.push(fallbackPath);
        }
        return;
      }

      // User is authenticated and has the required role
      setIsAuthorized(true);
    }
  }, [isLoaded, user, requiredRole, fallbackPath, router]);

  // Show loading state while checking authentication
  if (!isLoaded || (user && !isAuthorized)) {
    // Determine if we're in a dashboard context
    const isDashboardRoute = pathname?.includes('/dashboard') || pathname?.includes('/admin/') || pathname?.includes('/vendor/');
    
    if (isDashboardRoute) {
      // Show dashboard skeleton
      return (
        <div className="min-h-screen bg-gray-50">
          {/* Sidebar Skeleton */}
          <div className="fixed inset-y-0 left-0 w-64 bg-white border-r border-gray-200 p-6">
            <div className="space-y-6">
              <div className="flex items-center space-x-3">
                <Skeleton className="w-8 h-8 rounded-lg" />
                <Skeleton className="h-6 w-32" />
              </div>
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            </div>
          </div>

          {/* Main Content Skeleton */}
          <div className="ml-64 p-8">
            <div className="space-y-8">
              {/* Header Skeleton */}
              <div className="flex justify-between items-center">
                <div className="space-y-2">
                  <Skeleton className="h-8 w-48" />
                  <Skeleton className="h-4 w-64" />
                </div>
                <div className="flex space-x-3">
                  <Skeleton className="h-10 w-32" />
                  <Skeleton className="h-10 w-36" />
                </div>
              </div>

              {/* Metrics Cards Skeleton */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Card key={i}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-4" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-8 w-12 mb-2" />
                      <Skeleton className="h-3 w-20" />
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Content Skeleton */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-4 w-48" />
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4 flex-1">
                          <Skeleton className="w-16 h-16 rounded-lg" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-3 w-24" />
                            <div className="flex space-x-4">
                              <Skeleton className="h-3 w-16" />
                              <Skeleton className="h-3 w-16" />
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end space-y-2">
                          <Skeleton className="h-6 w-20" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                    ))}
                    <Skeleton className="h-10 w-full" />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <Skeleton className="h-6 w-40" />
                    <Skeleton className="h-4 w-56" />
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-6 w-20" />
                        </div>
                      ))}
                    </div>
                    <div className="pt-4 border-t">
                      <Skeleton className="h-4 w-40" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <div className="grid grid-cols-1 gap-2">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <Skeleton key={i} className="h-8 w-full" />
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      );
    } else {
      // Show landing page skeleton
      return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white">
          {/* Navigation Skeleton */}
          <nav className="border-b border-orange-100 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between h-16 items-center">
                <div className="flex items-center space-x-3">
                  <Skeleton className="w-8 h-8 rounded-lg" />
                  <Skeleton className="h-6 w-32" />
                </div>
                <div className="flex items-center space-x-4">
                  <Skeleton className="h-9 w-20" />
                  <Skeleton className="h-9 w-24" />
                </div>
              </div>
            </div>
          </nav>

          {/* Hero Section Skeleton */}
          <section className="pt-20 pb-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <Skeleton className="h-6 w-48 mx-auto mb-4" />
                <Skeleton className="h-16 w-96 mx-auto mb-6" />
                <Skeleton className="h-6 w-80 mx-auto mb-8" />
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Skeleton className="h-12 w-40 mx-auto" />
                  <Skeleton className="h-12 w-32 mx-auto" />
                </div>
              </div>
            </div>
          </section>

          {/* Features Section Skeleton */}
          <section className="py-16 bg-white">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-16">
                <Skeleton className="h-8 w-64 mx-auto mb-4" />
                <Skeleton className="h-5 w-80 mx-auto" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Card key={i} className="border-0 shadow-lg">
                    <CardHeader>
                      <Skeleton className="w-12 h-12 rounded-lg mb-4" />
                      <Skeleton className="h-6 w-40 mb-2" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* Footer Skeleton */}
          <footer className="bg-white border-t border-gray-200 py-8">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <Skeleton className="w-8 h-8 rounded-lg" />
                  <Skeleton className="h-6 w-32" />
                </div>
                <Skeleton className="h-4 w-48" />
              </div>
            </div>
          </footer>
        </div>
      );
    }
  }

  // If not authenticated or authorized, don't render children
  if (!user || !isAuthorized) {
    return null;
  }

  // User is authenticated and authorized
  return <>{children}</>;
} 