'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { MainLayout } from '@/components/layout/main-layout';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { ProgressBar } from 'primereact/progressbar';
import {
  Package,
  Plus,
  TrendingUp,
  Eye,
  Heart,
  Clock,
  AlertTriangle,
  CheckCircle,
  Building,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import Link from 'next/link';
import {
  getVendorProfile,
  getVendorMetrics,
  getRecentCoupons,
  isVendorApproved,
  type VendorProfile,
  type VendorMetrics,
  type VendorCoupon,
} from '@/lib/supabase/vendor-queries';

interface ShopProfile {
  id: string;
  name: string;
  created_at: string;
}

function VendorDashboardContent() {
  const { user: clerkUser } = useUser();
  const [vendorProfile, setVendorProfile] = useState<VendorProfile | null>(
    null
  );
  const [shopProfile, setShopProfile] = useState<ShopProfile | null>(null);
  const [metrics, setMetrics] = useState<VendorMetrics>({
    activeCoupons: 0,
    expiringCoupons: 0,
    totalViews: 0,
    totalSaves: 0,
    pendingCoupons: 0,
    totalShops: 0,
  });
  const [recentCoupons, setRecentCoupons] = useState<VendorCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [isApproved, setIsApproved] = useState(false);

  useEffect(() => {
    async function loadVendorData() {
      if (!clerkUser?.id) return;

      try {
        setLoading(true);

        // Check if vendor is approved
        const approved = await isVendorApproved(clerkUser.id);
        setIsApproved(approved);

        if (!approved) {
          setLoading(false);
          return;
        }

        // Load vendor profile and data
        const [profile, vendorMetrics, coupons] = await Promise.all([
          getVendorProfile(clerkUser.id),
          getVendorMetrics(clerkUser.id),
          getRecentCoupons(clerkUser.id, 3),
        ]);

        setVendorProfile(profile);
        setMetrics(vendorMetrics);

        // Get actual save counts for recent coupons
        if (coupons.length > 0) {
          const couponIds = coupons.map((coupon) => coupon.id);
          const { getVendorCouponStats } = await import(
            '@/lib/supabase/vendor-queries'
          );
          const saveStats = await getVendorCouponStats(couponIds);

          // Add save counts to coupons
          const couponsWithStats = coupons.map((coupon) => ({
            ...coupon,
            save_count: saveStats[coupon.id] || 0,
          }));

          setRecentCoupons(couponsWithStats);
        } else {
          setRecentCoupons(coupons);
        }

        // Load shop profile
        try {
          const shopResponse = await fetch(
            `/api/vendor/shop?vendorId=${clerkUser.id}`
          );
          if (shopResponse.ok) {
            const shopData = await shopResponse.json();
            if (shopData) {
              setShopProfile(shopData);
            }
          }
        } catch (error) {
          console.error('Error loading shop profile:', error);
        }
      } catch (error) {
        console.error('Error loading vendor data:', error);
      } finally {
        setLoading(false);
      }
    }

    loadVendorData();
  }, [clerkUser?.id]);

  const getStatusBadge = (coupon: VendorCoupon) => {
    if (!coupon.is_approved) {
      return (
        <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
          Pending Approval
        </Badge>
      );
    }
    if (!coupon.is_active) {
      return <Badge variant="secondary">Inactive</Badge>;
    }
    if (coupon.expiry_date && new Date(coupon.expiry_date) < new Date()) {
      return (
        <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
          Expired
        </Badge>
      );
    }
    return (
      <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
        Active
      </Badge>
    );
  };

  const getShopStatusBadge = (shopExists: boolean) => {
    if (shopExists) {
      return <Badge className="bg-green-100 text-green-800">Active</Badge>;
    }
    return <Badge variant="secondary">Not Set Up</Badge>;
  };

  if (loading) {
    return (
      <MainLayout
        user={{
          id: clerkUser?.id || '',
          name: clerkUser?.fullName || 'Loading...',
          email: clerkUser?.emailAddresses?.[0]?.emailAddress || '',
          role: 'vendor',
        }}
      >
        <div className="space-y-8">
          {/* Header Skeleton */}
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-3 w-32" />
            </div>
            <div className="flex space-x-3">
              <Skeleton className="h-10 w-32" />
              <Skeleton className="h-10 w-36" />
            </div>
          </div>

          {/* Alert Skeleton */}
          <Skeleton className="h-16 w-full" />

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

          {/* Recent Activity Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Coupons Skeleton */}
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

            {/* Account & Shop Status Skeleton */}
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
      </MainLayout>
    );
  }

  if (!clerkUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Access Denied
          </h2>
          <p className="text-gray-600">
            Please sign in to access your vendor dashboard.
          </p>
        </div>
      </div>
    );
  }

  if (!vendorProfile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Profile Not Found
          </h2>
          <p className="text-gray-600">
            Unable to load your vendor profile. Please contact support.
          </p>
        </div>
      </div>
    );
  }

  return (
    <MainLayout
      user={{
        id: vendorProfile.id,
        name: vendorProfile.contact_person_name,
        email: vendorProfile.email,
        role: 'vendor',
      }}
    >
      <div className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600">
              Welcome back, {vendorProfile.contact_person_name}!
            </p>
            <p className="text-sm text-gray-500">
              {vendorProfile.business_name}
            </p>
          </div>
          <div className="flex space-x-3">
            {!shopProfile && (
              <Link href="/vendor/shop-profile">
                <Button variant="outline">
                  <Building className="w-4 h-4 mr-2" />
                  Set Up Shop
                </Button>
              </Link>
            )}
            <Link href="/vendor/create-coupon">
              <Button
                className="bg-[#FF6825] hover:bg-[#E55A1F]"
                disabled={!shopProfile}
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Coupon
              </Button>
            </Link>
          </div>
        </div>

        {/* Shop Setup Alert */}
        {!shopProfile && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Action Required:</strong> You need to set up your shop
              profile before creating coupons.{' '}
              <Link
                href="/vendor/shop-profile"
                className="underline font-medium"
              >
                Set up your shop now
              </Link>
            </AlertDescription>
          </Alert>
        )}

        {/* Shop Status Information */}
        {shopProfile && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Shop Active:</strong> Your shop profile is set up and
              active. You can now create and manage coupons.{' '}
              <Link
                href="/vendor/shop-profile"
                className="underline font-medium"
              >
                Edit shop profile
              </Link>
            </AlertDescription>
          </Alert>
        )}

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Active Coupons
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#FF6825]">
                {metrics.activeCoupons}
              </div>
              <p className="text-xs text-muted-foreground">
                Currently live offers
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Expiring Soon
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">
                {metrics.expiringCoupons}
              </div>
              <p className="text-xs text-muted-foreground">
                Expiring in 7 days
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Pending Approval
              </CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {metrics.pendingCoupons}
              </div>
              <p className="text-xs text-muted-foreground">
                Awaiting admin review
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Shop Status</CardTitle>
              <Building className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                {shopProfile ? (
                  <>{getShopStatusBadge(true)}</>
                ) : (
                  <Badge variant="secondary">Not Set Up</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {shopProfile ? 'Shop profile created' : 'Setup required'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Coupons */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Coupons</CardTitle>
              <CardDescription>Your latest coupon offers</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentCoupons.length > 0 ? (
                <>
                  {recentCoupons.map((coupon) => (
                    <div
                      key={coupon.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center space-x-4 flex-1">
                        {/* Coupon Image */}
                        <div className="flex-shrink-0">
                          {coupon.coupon_image_url ? (
                            <img
                              src={coupon.coupon_image_url}
                              alt={coupon.title}
                              className="w-16 h-16 object-cover rounded-lg border"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                target.nextElementSibling?.classList.remove('hidden');
                              }}
                            />
                          ) : null}
                          <div className={`w-16 h-16 bg-gray-100 rounded-lg border flex items-center justify-center ${coupon.coupon_image_url ? 'hidden' : ''}`}>
                            <Package className="w-6 h-6 text-gray-400" />
                          </div>
                        </div>
                        
                        {/* Coupon Details */}
                        <div className="flex-1">
                          <h4 className="font-medium">{coupon.title}</h4>
                          <p className="text-sm text-gray-600">
                            Code: {coupon.code}
                          </p>
                          <div className="flex items-center space-x-4 mt-2">
                            <span className="text-xs text-gray-500 flex items-center">
                              <Eye className="w-3 h-3 mr-1" />
                              {Math.floor(Math.random() * 30) + 1}
                            </span>
                            <span className="text-xs text-gray-500 flex items-center">
                              <Heart className="w-3 h-3 mr-1" />
                              {(coupon as any).save_count || 0}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Status and Expiry */}
                      <div className="flex flex-col items-end space-y-2">
                        {getStatusBadge(coupon)}
                        <span className="text-xs text-gray-500">
                          {coupon.expiry_date
                            ? `Expires: ${new Date(
                                coupon.expiry_date
                              ).toLocaleDateString()}`
                            : 'No expiry'}
                        </span>
                      </div>
                    </div>
                  ))}
                  <Link href="/vendor/manage-coupons">
                    <Button variant="outline" className="w-full">
                      View All Coupons
                    </Button>
                  </Link>
                </>
              ) : (
                <div className="text-center py-8">
                  <Package className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No Coupons Yet
                  </h3>
                  <p className="text-gray-600 mb-4">
                    {!shopProfile
                      ? 'Set up your shop profile first, then create your first coupon.'
                      : 'Start by creating your first coupon offer.'}
                  </p>
                  {shopProfile ? (
                    <Link href="/vendor/create-coupon">
                      <Button className="bg-[#FF6825] hover:bg-[#E55A1F]">
                        <Plus className="w-4 h-4 mr-2" />
                        Create Your First Coupon
                      </Button>
                    </Link>
                  ) : (
                    <Link href="/vendor/shop-profile">
                      <Button className="bg-[#FF6825] hover:bg-[#E55A1F]">
                        <Building className="w-4 h-4 mr-2" />
                        Set Up Shop Profile
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Account & Shop Status */}
          <Card>
            <CardHeader>
              <CardTitle>Account & Shop Status</CardTitle>
              <CardDescription>
                Your vendor account and shop information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Account Status</span>
                  <Badge className="bg-green-100 text-green-800">
                    {vendorProfile.status.charAt(0).toUpperCase() +
                      vendorProfile.status.slice(1)}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Shop Profile</span>
                  <div className="flex items-center space-x-2">
                    {shopProfile ? (
                      <>{getShopStatusBadge(true)}</>
                    ) : (
                      <Badge variant="secondary">Not Set Up</Badge>
                    )}
                  </div>
                </div>

                {shopProfile && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Shop Name</span>
                    <span className="text-sm text-gray-600">
                      {shopProfile.name}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    Business Registration
                  </span>
                  <span className="text-sm text-gray-600 font-mono">
                    {vendorProfile.business_registration_number ||
                      'Not provided'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Member Since</span>
                  <span className="text-sm text-gray-600">
                    {vendorProfile.created_at
                      ? new Date(vendorProfile.created_at).toLocaleDateString()
                      : 'Not provided'}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t">
                <div className="flex items-center space-x-2 text-sm text-green-600">
                  <CheckCircle className="w-4 h-4" />
                  <span>Account verified and active</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-700">
                  Quick Actions
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  {shopProfile ? (
                    <Link href="/vendor/shop-profile">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                      >
                        <Building className="w-4 h-4 mr-2" />
                        Edit Shop Profile
                      </Button>
                    </Link>
                  ) : (
                    <Link href="/vendor/shop-profile">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                      >
                        <Building className="w-4 h-4 mr-2" />
                        Set Up Shop Profile
                      </Button>
                    </Link>
                  )}
                  <Link href="/vendor/create-coupon">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      disabled={!shopProfile}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create Coupon
                    </Button>
                  </Link>
                  <Link href="/vendor/manage-coupons">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                    >
                      <Package className="w-4 h-4 mr-2" />
                      Manage Coupons
                    </Button>
                  </Link>
                  <Link href="/vendor/profile">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                    >
                      <TrendingUp className="w-4 h-4 mr-2" />
                      View Profile
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}

export default function VendorDashboard() {
  return (
    <ProtectedRoute requiredRole="vendor">
      <VendorDashboardContent />
    </ProtectedRoute>
  );
}
