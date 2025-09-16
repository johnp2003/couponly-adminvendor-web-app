'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tag,
  Users,
  Shield,
  TrendingUp,
  Star,
  CheckCircle,
  ArrowRight,
} from 'lucide-react';
import Image from 'next/image';

function HomePageContent() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  useEffect(() => {
    if (isLoaded && user) {
      const userRole = (user.publicMetadata?.role ||
        user.unsafeMetadata?.role) as string;
      if (userRole === 'admin') {
        router.push('/admin/dashboard');
      } else if (userRole === 'vendor') {
        router.push('/vendor/dashboard');
      }
    }
  }, [isLoaded, user, router]);

  // Show success toast for registration completion
  useEffect(() => {
    const registrationStatus = searchParams.get('registration');
    if (registrationStatus === 'success') {
      toast({
        title: '🎉 Registration Successful!',
        description:
          "Your vendor registration has been submitted for admin approval. You'll receive an email notification once approved.",
        duration: 6000,
      });

      // Clean up the URL parameter
      const url = new URL(window.location.href);
      url.searchParams.delete('registration');
      window.history.replaceState({}, '', url.toString());
    }
  }, [searchParams, toast]);

  const handleGoToDashboard = () => {
    if (user) {
      console.log('Complete user object:', user);
      console.log('user.publicMetadata:', user.publicMetadata);
      console.log('user.unsafeMetadata:', user.unsafeMetadata);

      const userRole = (user.publicMetadata?.role ||
        user.unsafeMetadata?.role) as string;
      console.log('User role:', userRole);

      if (userRole === 'admin') {
        console.log('Redirecting to admin dashboard');
        router.push('/admin/dashboard');
      } else if (userRole === 'vendor') {
        router.push('/vendor/dashboard');
      }
    }
  };

  // Show loading state while checking authentication
  if (!isLoaded) {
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

  // Show landing page for unauthenticated users
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white">
      {/* Navigation */}
      <nav className="border-b border-orange-100 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-3">
              <Image
                src="/assets/images/couponly_logo.png"
                alt="Couponly Logo"
                width={32}
                height={32}
                className="rounded-lg object-contain flex-shrink-0"
              />
              <span className="text-xl font-bold">
                <span style={{ color: '#FF6825' }}>Coupon</span>
                <span className="text-gray-900">ly</span>
              </span>
            </div>
            <div className="flex items-center space-x-4">
              {user ? (
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-600">
                    Welcome back, {user.firstName || 'User'}!
                  </span>
                  <Button
                    onClick={handleGoToDashboard}
                    className="bg-[#FF6825] hover:bg-[#E55A1F] text-white"
                  >
                    Go to Dashboard
                  </Button>
                </div>
              ) : (
                <>
                  <Link href="/login">
                    <Button
                      variant="ghost"
                      className="text-gray-600 hover:text-[#FF6825]"
                    >
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/register">
                    <Button className="bg-[#FF6825] hover:bg-[#E55A1F] text-white">
                      Get Started
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-20 pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <Badge className="mb-4 bg-[#FF6825]/10 text-[#FF6825] border-[#FF6825]/20">
              🎉 Launch Special - Join Today!
            </Badge>
            <h1 className="text-4xl sm:text-6xl font-bold text-gray-900 mb-6">
              Your Gateway to
              <span className="text-[#FF6825] block">Amazing Deals</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Connect with customers through powerful coupon campaigns. Create,
              manage, and track your promotional offers with ease.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <Button
                  onClick={handleGoToDashboard}
                  size="lg"
                  className="bg-[#FF6825] hover:bg-[#E55A1F] text-white px-8"
                >
                  Access Your Dashboard
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              ) : (
                <>
                  <Link href="/register?type=vendor">
                    <Button
                      size="lg"
                      className="bg-[#FF6825] hover:bg-[#E55A1F] text-white px-8"
                    >
                      Join as Vendor
                    </Button>
                  </Link>
                  <Link href="/login?type=admin">
                    <Button
                      size="lg"
                      variant="outline"
                      className="border-[#FF6825] text-[#FF6825] hover:bg-[#FF6825] hover:text-white px-8"
                    >
                      Admin Access
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Why Choose Couponly?
            </h2>
            <p className="text-lg text-gray-600">
              Everything you need to create successful coupon campaigns
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-[#FF6825]/10 rounded-lg flex items-center justify-center mb-4">
                  <Tag className="w-6 h-6 text-[#FF6825]" />
                </div>
                <CardTitle>Easy Coupon Creation</CardTitle>
                <CardDescription>
                  Create professional coupons in minutes with our intuitive form
                  builder
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-[#FF6825]/10 rounded-lg flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6 text-[#FF6825]" />
                </div>
                <CardTitle>Performance Analytics</CardTitle>
                <CardDescription>
                  Track views, saves, and engagement metrics to optimize your
                  campaigns
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-[#FF6825]/10 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-[#FF6825]" />
                </div>
                <CardTitle>Admin Oversight</CardTitle>
                <CardDescription>
                  Comprehensive moderation tools to ensure quality and
                  compliance
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      {/* <section className="py-16 bg-[#FF6825]/5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-[#FF6825] mb-2">
                1000+
              </div>
              <div className="text-gray-600">Active Vendors</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-[#FF6825] mb-2">50K+</div>
              <div className="text-gray-600">Coupons Created</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-[#FF6825] mb-2">2M+</div>
              <div className="text-gray-600">Customer Views</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-[#FF6825] mb-2">99%</div>
              <div className="text-gray-600">Uptime</div>
            </div>
          </div>
        </div>
      </section> */}

      {/* CTA Section */}
      {/* <section className="py-16 bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-lg text-gray-300 mb-8">
            Join thousands of businesses already using Couponly
          </p>
          {user ? (
            <Button
              onClick={handleGoToDashboard}
              size="lg"
              className="bg-[#FF6825] hover:bg-[#E55A1F] text-white px-8"
            >
              Access Your Dashboard
            </Button>
          ) : (
            <Link href="/register">
              <Button
                size="lg"
                className="bg-[#FF6825] hover:bg-[#E55A1F] text-white px-8"
              >
                Start Your Free Trial
              </Button>
            </Link>
          )}
        </div>
      </section> */}

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <Image
                src="/assets/images/couponly_logo.png"
                alt="Couponly Logo"
                width={32}
                height={32}
                className="rounded-lg object-contain flex-shrink-0"
              />
              <span className="text-xl font-bold">
                <span style={{ color: '#FF6825' }}>Coupon</span>
                <span className="text-gray-900">ly</span>
              </span>
            </div>
            <p className="text-gray-500">
              © 2024 Couponly. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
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
      }
    >
      <HomePageContent />
    </Suspense>
  );
}
