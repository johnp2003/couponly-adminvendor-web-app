'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSignIn, useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Tag } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';

function LoginForm() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const { user, isLoaded: userLoaded } = useUser();
  const router = useRouter();

  const searchParams = useSearchParams();
  const initialTab = searchParams.get('type') === 'admin' ? 'admin' : 'vendor';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Only redirect if user is already authenticated
  useEffect(() => {
    if (isLoaded && user) {
      console.log('Complete user object:', user);
      console.log('user.publicMetadata:', user.publicMetadata);
      console.log('user.unsafeMetadata:', user.unsafeMetadata);

      const currentUserRole = (user.publicMetadata?.role ||
        user.unsafeMetadata?.role) as string;
      const hasAccess = user.publicMetadata?.access as boolean;

      console.log('Current user role:', currentUserRole, 'Access:', hasAccess);

      if (currentUserRole === 'admin') {
        router.push('/admin/dashboard');
      } else if (currentUserRole === 'vendor') {
        // Check if vendor has access
        if (hasAccess) {
          router.push('/vendor/dashboard');
        } else {
          // Vendor without access should stay on login page with error
          setError(
            'Your vendor account is pending approval or has been denied access. Please contact support.'
          );
        }
      }
    }
  }, [isLoaded, user, router]);

  // Show loading while checking authentication
  if (!userLoaded || !isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-white">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#FF6825] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // If user is authenticated and being redirected, show loading
  if (user) {
    const userRole = (user.publicMetadata?.role ||
      user.unsafeMetadata?.role) as string;
    if (userRole === 'admin' || userRole === 'vendor') {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-white">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-[#FF6825] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Redirecting to dashboard...</p>
          </div>
        </div>
      );
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isLoaded) return;

    setIsLoading(true);
    setError('');

    try {
      const result = await signIn.create({
        identifier: email,
        password,
      });

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });

        // Wait a moment for the user context to update, then validate access
        setTimeout(async () => {
          try {
            // Reload user to get latest metadata
            await user?.reload();
            const currentUser = user;

            if (!currentUser) {
              setError('Failed to load user information. Please try again.');
              setIsLoading(false);
              return;
            }

            const userMetadata = currentUser.publicMetadata || {};
            const userRole = userMetadata.role as string;
            const hasAccess = userMetadata.access as boolean;

            console.log(
              'Login validation - Role:',
              userRole,
              'Access:',
              hasAccess,
              'Tab:',
              activeTab
            );

            // For vendor tab, check if user has vendor role and access
            if (activeTab === 'vendor') {
              if (userRole !== 'vendor') {
                setError(
                  'This account is not registered as a vendor. Please register as a vendor first.'
                );
                setIsLoading(false);
                return;
              }

              if (!hasAccess) {
                setError(
                  'Your vendor account is pending approval or has been denied access. Please contact support.'
                );
                setIsLoading(false);
                return;
              }

              // Vendor with access - redirect to vendor dashboard
              router.push('/vendor/dashboard');
            } else if (activeTab === 'admin') {
              // For admin tab, check if user has admin role
              if (userRole !== 'admin') {
                setError('This account does not have admin privileges.');
                setIsLoading(false);
                return;
              }

              // Admin - redirect to admin dashboard
              router.push('/admin/dashboard');
            } else {
              router.push('/');
            }
          } catch (validationError) {
            console.error('Error during login validation:', validationError);
            setError('Failed to validate user permissions. Please try again.');
            setIsLoading(false);
          }
        }, 1000);
      }
    } catch (err: any) {
      setError(err?.errors?.[0]?.message || 'An error occurred during sign in');
      setIsLoading(false);
    }
  };

  const handleTabError = (tabValue: string) => {
    if (!user) return; // No error if user is not logged in

    const userRole = user.publicMetadata?.role as string;

    if (tabValue === 'vendor' && userRole !== 'vendor') {
      setError('You do not have vendor access. Please register as a vendor.');
    } else {
      setError('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-white p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Image
              src="/assets/images/couponly_logo.png"
              alt="Couponly Logo"
              width={52}
              height={52}
              className="rounded-lg object-contain flex-shrink-0"
            />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome Back
          </h1>
          <p className="text-gray-600">Sign in to access your dashboard</p>
        </div>

        <Card className="shadow-xl border-0">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-2xl text-center">Sign In</CardTitle>
            <CardDescription className="text-center">
              Choose your account type to continue
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="vendor" className="text-sm">
                  Vendor
                </TabsTrigger>
                <TabsTrigger value="admin" className="text-sm">
                  Admin
                </TabsTrigger>
              </TabsList>

              {error && (
                <Alert className="mb-4 border-red-200 bg-red-50">
                  <AlertDescription className="text-red-700 text-sm">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              <TabsContent value="vendor" className="space-y-4">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="vendor-email">Email</Label>
                    <Input
                      id="vendor-email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vendor-password">Password</Label>
                    <Input
                      id="vendor-password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-11"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full h-11 bg-[#FF6825] hover:bg-[#E55A1F] text-white"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      'Sign In as Vendor'
                    )}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="admin" className="space-y-4">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="admin-email">Email</Label>
                    <Input
                      id="admin-email"
                      type="email"
                      placeholder="Enter your admin email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admin-password">Password</Label>
                    <Input
                      id="admin-password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-11"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full h-11 bg-[#FF6825] hover:bg-[#E55A1F] text-white"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      'Sign In as Admin'
                    )}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600">
                Don&apos;t have a vendor account?{' '}
                <Link
                  href="/register"
                  className="text-[#FF6825] hover:underline font-medium"
                >
                  Register as vendor
                </Link>
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Admin accounts are created by system administrators
              </p>
            </div>

            <div className="mt-4 text-center">
              <Link
                href="/"
                className="text-sm text-gray-500 hover:text-[#FF6825] transition-colors"
              >
                ← Back to home
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-white">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-[#FF6825] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600">Loading...</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <LoginForm />
    </Suspense>
  );
}
