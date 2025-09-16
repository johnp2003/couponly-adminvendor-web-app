'use client';

import { useEffect, useState, useCallback } from 'react';
import { useUser } from '@clerk/nextjs';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Search,
  Eye,
  UserCheck,
  Mail,
  Phone,
  MapPin,
  Calendar,
  UserX,
  TrendingUp,
  ArrowLeft,
  AlertTriangle,
} from 'lucide-react';
import {
  getDeactivatedVendors,
  getVendorStats,
  activateVendor,
  type DeactivatedVendor,
  type VendorStats,
} from '@/lib/supabase/admin-queries-client';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';

function DeactivatedVendorsContent() {
  const { toast } = useToast();
  const { user: clerkUser } = useUser();
  const [deactivatedVendors, setDeactivatedVendors] = useState<
    DeactivatedVendor[]
  >([]);
  const [filteredVendors, setFilteredVendors] = useState<DeactivatedVendor[]>(
    []
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVendor, setSelectedVendor] =
    useState<DeactivatedVendor | null>(null);
  const [selectedVendorStats, setSelectedVendorStats] =
    useState<VendorStats | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activatingVendor, setActivatingVendor] = useState<string | null>(null);
  const [activationReason, setActivationReason] = useState('');

  // Create user object for MainLayout compatibility
  const user = {
    id: clerkUser?.id || '',
    name: clerkUser?.firstName
      ? `${clerkUser.firstName} ${clerkUser.lastName || ''}`.trim()
      : clerkUser?.emailAddresses?.[0]?.emailAddress.split('@')[0] || 'Admin',
    email: clerkUser?.emailAddresses?.[0]?.emailAddress || '',
    role: 'admin' as const,
    avatar: clerkUser?.imageUrl,
  };

  const loadDeactivatedVendors = useCallback(async () => {
    try {
      setIsLoading(true);
      const vendors = await getDeactivatedVendors();
      setDeactivatedVendors(vendors);
      setFilteredVendors(vendors);
    } catch (error) {
      console.error('Error loading deactivated vendors:', error);
      toast({
        title: 'Error',
        description: 'Failed to load deactivated vendors. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (clerkUser) {
      loadDeactivatedVendors();
    }
  }, [clerkUser, loadDeactivatedVendors]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = deactivatedVendors.filter(
        (vendor) =>
          vendor.businessName
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          vendor.contactPerson
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          vendor.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredVendors(filtered);
    } else {
      setFilteredVendors(deactivatedVendors);
    }
  }, [searchTerm, deactivatedVendors]);

  const handleActivate = async (vendorId: string) => {
    const vendor = deactivatedVendors.find((v) => v.id === vendorId);
    if (!vendor) return;

    try {
      setActivatingVendor(vendorId);

      // First activate the vendor in the database
      await activateVendor(vendorId, activationReason);

      // Then send activation email
      try {
        const emailResponse = await fetch('/api/admin/send-vendor-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            vendorId: vendorId,
            emailType: 'activation',
            businessName: vendor.businessName,
            activationReason:
              activationReason ||
              'Your account has been reviewed and reactivated.',
          }),
        });

        if (!emailResponse.ok) {
          console.error('Failed to send activation email');
          // Don't fail the entire operation if email fails
        }
      } catch (emailError) {
        console.error('Error sending activation email:', emailError);
        // Continue with success even if email fails
      }

      // Remove vendor from the list
      const updatedVendors = deactivatedVendors.filter(
        (v) => v.id !== vendorId
      );
      setDeactivatedVendors(updatedVendors);
      setActivationReason('');

      toast({
        title: '✅ Vendor Activated',
        description: `${vendor.businessName} has been reactivated and notified via email.`,
      });
    } catch (error) {
      console.error('Error activating vendor:', error);
      toast({
        title: 'Error',
        description: 'Failed to activate vendor. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setActivatingVendor(null);
    }
  };

  const handleViewDetails = async (vendor: DeactivatedVendor) => {
    try {
      setSelectedVendor(vendor);
      setIsViewModalOpen(true);

      // Load vendor statistics
      const stats = await getVendorStats(vendor.id);
      setSelectedVendorStats(stats);
    } catch (error) {
      console.error('Error loading vendor stats:', error);
      setSelectedVendorStats({
        totalCoupons: 0,
        activeCoupons: 0,
        totalViews: 0,
        totalSaves: 0,
      });
    }
  };

  if (!clerkUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex items-center space-x-4">
            <Skeleton className="h-10 w-10 rounded" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-4 w-72" />
            </div>
          </div>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <MainLayout user={user}>
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <Skeleton className="h-10 w-10 rounded" />
            <div>
              <Skeleton className="h-8 w-56 mb-2" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>

          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-60" />
              <Skeleton className="h-4 w-60" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="rounded-md border">
                <div className="p-4 space-y-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="grid grid-cols-12 gap-4">
                      <div className="col-span-4">
                        <Skeleton className="h-5 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                      <div className="col-span-3">
                        <Skeleton className="h-4 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                      <div className="col-span-3">
                        <Skeleton className="h-6 w-24" />
                      </div>
                      <div className="col-span-1">
                        <Skeleton className="h-4 w-24" />
                      </div>
                      <div className="col-span-1 flex justify-end">
                        <Skeleton className="h-8 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout user={user}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Link href="/admin/dashboard">
            <Button variant="outline" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Deactivated Vendors
            </h1>
            <p className="text-gray-600">
              Manage and reactivate vendor accounts
            </p>
          </div>
        </div>

        {/* Summary Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <UserX className="w-5 h-5 mr-2" />
              Deactivated Vendor Overview
            </CardTitle>
            <CardDescription>
              {deactivatedVendors.length} deactivated vendors on the platform
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search vendors by name, contact, or email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Deactivated Vendors Table */}
        <Card>
          <CardContent className="pt-6">
            {filteredVendors.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {searchTerm
                  ? 'No vendors match your search criteria.'
                  : 'No deactivated vendors found.'}
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Business Information</TableHead>
                      <TableHead>Contact Details</TableHead>
                      <TableHead>Deactivation Details</TableHead>
                      <TableHead>Deactivated Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredVendors.map((vendor) => (
                      <TableRow key={vendor.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900">
                              {vendor.businessName}
                            </p>
                            <p className="text-sm text-gray-600">
                              {vendor.contactPerson}
                            </p>
                            <p className="text-xs text-gray-500 font-mono">
                              Reg #: {vendor.registrationNumber || 'N/A'}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <p className="text-sm flex items-center">
                              <Mail className="w-3 h-3 mr-1" />
                              {vendor.email}
                            </p>
                            <p className="text-sm flex items-center">
                              <Phone className="w-3 h-3 mr-1" />
                              {vendor.phone}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
                              Deactivated
                            </Badge>
                            {vendor.rejectionReason && (
                              <p
                                className="text-xs text-gray-600 max-w-[200px] truncate"
                                title={vendor.rejectionReason}
                              >
                                {vendor.rejectionReason}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm">
                            {vendor.deactivatedDate
                              ? new Date(
                                  vendor.deactivatedDate
                                ).toLocaleDateString()
                              : 'N/A'}
                          </p>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewDetails(vendor)}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              View
                            </Button>

                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                  disabled={activatingVendor === vendor.id}
                                >
                                  <UserCheck className="w-4 h-4 mr-2" />
                                  {activatingVendor === vendor.id
                                    ? 'Activating...'
                                    : 'Reactivate'}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Reactivate Vendor Account
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to reactivate &quot;
                                    {vendor.businessName}&quot;? This will
                                    restore their account and make their
                                    approved coupons available to customers.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <div className="space-y-2">
                                  <Label htmlFor="activation-reason">
                                    Reason for reactivation (required)
                                  </Label>
                                  <Textarea
                                    id="activation-reason"
                                    placeholder="Enter reason for reactivation..."
                                    value={activationReason}
                                    onChange={(e) =>
                                      setActivationReason(e.target.value)
                                    }
                                  />
                                </div>
                                <AlertDialogFooter>
                                  <AlertDialogCancel
                                    onClick={() => setActivationReason('')}
                                  >
                                    Cancel
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleActivate(vendor.id)}
                                    className="bg-green-600 hover:bg-green-700"
                                    disabled={
                                      activatingVendor === vendor.id ||
                                      !activationReason.trim()
                                    }
                                  >
                                    {activatingVendor === vendor.id
                                      ? 'Activating...'
                                      : 'Reactivate Account'}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Vendor Details Modal */}
        <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Deactivated Vendor Details</DialogTitle>
            </DialogHeader>

            {selectedVendor && (
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">
                        Business Information
                      </h3>
                      <div className="mt-2 space-y-2">
                        <p className="text-lg font-medium">
                          {selectedVendor.businessName}
                        </p>
                        <p className="text-gray-600">
                          {selectedVendor.contactPerson}
                        </p>
                        <p className="text-sm text-gray-500 font-mono">
                          Reg #: {selectedVendor.registrationNumber || 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">
                        Contact Details
                      </h3>
                      <div className="mt-2 space-y-2">
                        <p className="flex items-center text-sm">
                          <Mail className="w-4 h-4 mr-2" />
                          {selectedVendor.email}
                        </p>
                        <p className="flex items-center text-sm">
                          <Phone className="w-4 h-4 mr-2" />
                          {selectedVendor.phone}
                        </p>
                        <p className="flex items-center text-sm">
                          <Calendar className="w-4 h-4 mr-2" />
                          Deactivated:{' '}
                          {selectedVendor.deactivatedDate
                            ? new Date(
                                selectedVendor.deactivatedDate
                              ).toLocaleDateString()
                            : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Deactivation Reason */}
                {selectedVendor.rejectionReason && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 flex items-center">
                      <AlertTriangle className="w-4 h-4 mr-1 text-red-500" />
                      Deactivation Reason
                    </h3>
                    <p className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800">
                      {selectedVendor.rejectionReason}
                    </p>
                  </div>
                )}

                {/* Address */}
                {selectedVendor.address && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 flex items-center">
                      <MapPin className="w-4 h-4 mr-1" />
                      Business Address
                    </h3>
                    <p className="mt-2 p-3 bg-gray-50 rounded-lg">
                      {selectedVendor.address}
                    </p>
                  </div>
                )}

                {/* Performance Stats */}
                <div>
                  <h3 className="text-sm font-medium text-gray-500 flex items-center mb-3">
                    <TrendingUp className="w-4 h-4 mr-1" />
                    Performance Overview (Before Deactivation)
                  </h3>
                  {selectedVendorStats ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-blue-50 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-blue-600">
                          {selectedVendorStats.totalCoupons}
                        </p>
                        <p className="text-xs text-blue-700">Total Coupons</p>
                      </div>
                      <div className="bg-green-50 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-green-600">
                          {selectedVendorStats.activeCoupons}
                        </p>
                        <p className="text-xs text-green-700">
                          Previously Active
                        </p>
                      </div>
                      <div className="bg-purple-50 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-purple-600">
                          {selectedVendorStats.totalViews.toLocaleString()}
                        </p>
                        <p className="text-xs text-purple-700">Total Views</p>
                      </div>
                      <div className="bg-red-50 p-3 rounded-lg text-center">
                        <p className="text-2xl font-bold text-red-600">
                          {selectedVendorStats.totalSaves}
                        </p>
                        <p className="text-xs text-red-700">Total Saves</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-20">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                      <span className="ml-2 text-gray-600">
                        Loading statistics...
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-2 pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={() => setIsViewModalOpen(false)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}

export default function DeactivatedVendorsPage() {
  return (
    <ProtectedRoute requiredRole="admin">
      <DeactivatedVendorsContent />
    </ProtectedRoute>
  );
}
