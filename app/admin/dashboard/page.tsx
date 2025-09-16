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
import { Skeleton } from '@/components/ui/skeleton';
import { ProgressBar } from 'primereact/progressbar';
import {
  Users,
  UserCheck,
  Package,
  Flag,
  TrendingUp,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  UserX,
} from 'lucide-react';
import Link from 'next/link';
import {
  getAdminMetrics,
  getPendingVendors,
  type AdminMetrics,
} from '@/lib/supabase/admin-queries-client';
import type { User } from '@/lib/mockData';
import { toast } from 'sonner';

function AdminDashboardContent() {
  const { user: clerkUser } = useUser();
  const [metrics, setMetrics] = useState<AdminMetrics>({
    pendingVendors: 0,
    activeVendors: 0,
    deactivatedVendors: 0,
    activeCoupons: 0,
    flaggedCoupons: 0,
  });
  const [pendingVendors, setPendingVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (clerkUser) {
      loadDashboardData();
    }
  }, [clerkUser]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch all dashboard data in parallel
      const [metricsData, pendingVendorsData] = await Promise.all([
        getAdminMetrics(),
        getPendingVendors(),
      ]);

      setMetrics(metricsData);
      setPendingVendors(pendingVendorsData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const user: User = {
    id: clerkUser?.id || '',
    name: clerkUser?.fullName || clerkUser?.firstName || 'Admin User',
    email: clerkUser?.emailAddresses?.[0]?.emailAddress || '',
    role: 'admin',
  };

  if (loading) {
    return (
      <MainLayout user={user}>
        <div className="space-y-8">
          {/* Header Skeleton */}
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
            <div className="text-right space-y-1">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-32" />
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

          {/* Action Items Skeleton */}
          <div className="space-y-8">
            {/* Pending Approvals Skeleton */}
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <Skeleton className="h-5 w-5 mr-2" />
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-6 w-8 ml-2" />
                </div>
                <Skeleton className="h-4 w-40" />
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                        <Skeleton className="h-3 w-28" />
                      </div>
                      <Skeleton className="h-6 w-16" />
                    </div>
                  ))}
                  <Skeleton className="h-10 w-full" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions Skeleton */}
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-4 w-48" />
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="w-full h-20 border rounded-lg flex flex-col items-center justify-center space-y-2">
                    <Skeleton className="w-6 h-6" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout user={user}>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Admin Dashboard
            </h1>
            <p className="text-gray-600">
              Platform overview and management tools
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Last updated</p>
            <p className="text-sm font-medium">{new Date().toLocaleString()}</p>
          </div>
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Pending Vendors
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">
                {metrics.pendingVendors}
              </div>
              <p className="text-xs text-muted-foreground">Awaiting approval</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Active Vendors
              </CardTitle>
              <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {metrics.activeVendors}
              </div>
              <p className="text-xs text-muted-foreground">
                Approved and active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Deactivated Vendors
              </CardTitle>
              <UserX className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {metrics.deactivatedVendors}
              </div>
              <p className="text-xs text-muted-foreground">
                Rejected or suspended
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Active Coupons
              </CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {metrics.activeCoupons}
              </div>
              <p className="text-xs text-muted-foreground">
                Currently live offers
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Action Items */}
        <div className="space-y-8">
          {/* Pending Approvals */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="w-5 h-5 mr-2 text-amber-600" />
                Pending Vendor Approvals
                {pendingVendors.length > 0 && (
                  <Badge className="ml-2 bg-amber-100 text-amber-800">
                    {pendingVendors.length}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>Vendors waiting for approval</CardDescription>
            </CardHeader>
            <CardContent>
              {pendingVendors.length === 0 ? (
                <div className="text-center py-6 text-gray-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-500" />
                  <p>No pending approvals</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingVendors.slice(0, 3).map((vendor) => (
                    <div
                      key={vendor.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div>
                        <h4 className="font-medium">{vendor.business_name}</h4>
                        <p className="text-sm text-gray-600">
                          {vendor.contact_person_name}
                        </p>
                        <p className="text-xs text-gray-500">
                          Registered:{' '}
                          {new Date(vendor.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className="text-amber-600 border-amber-600"
                      >
                        Pending
                      </Badge>
                    </div>
                  ))}
                  <Link href="/admin/pending-vendors">
                    <Button variant="outline" className="w-full">
                      Review All Pending ({pendingVendors.length})
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common administrative tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link href="/admin/pending-vendors">
                <Button
                  variant="outline"
                  className="w-full h-20 flex flex-col space-y-2"
                >
                  <Users className="w-6 h-6" />
                  <span>Review Vendors</span>
                </Button>
              </Link>

              <Link href="/admin/active-vendors">
                <Button
                  variant="outline"
                  className="w-full h-20 flex flex-col space-y-2"
                >
                  <UserCheck className="w-6 h-6" />
                  <span>Active Vendors</span>
                </Button>
              </Link>

              <Link href="/admin/deactivated-vendors">
                <Button
                  variant="outline"
                  className="w-full h-20 flex flex-col space-y-2"
                >
                  <UserX className="w-6 h-6" />
                  <span>Deactivated Vendors</span>
                </Button>
              </Link>

              <Link href="/admin/coupon-moderation">
                <Button
                  variant="outline"
                  className="w-full h-20 flex flex-col space-y-2"
                >
                  <Flag className="w-6 h-6" />
                  <span>Moderate Content</span>
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}

export default function AdminDashboard() {
  return (
    <ProtectedRoute requiredRole="admin">
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}
