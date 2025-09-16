'use client';

import { useEffect, useState } from 'react';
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
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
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
import {
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Flag,
  Calendar,
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  FileText,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  getPendingCoupons,
  approveCoupon,
  rejectCoupon,
  batchApproveCoupons,
  type VendorCouponRecord,
} from '@/lib/supabase/admin-queries-client';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';

export default function CouponModerationPage() {
  const { toast } = useToast();
  const { user: clerkUser, isLoaded } = useUser();

  return (
    <ProtectedRoute requiredRole="admin">
      <CouponModerationContent />
    </ProtectedRoute>
  );
}

function CouponModerationContent() {
  const { toast } = useToast();
  const { user: clerkUser, isLoaded } = useUser();
  const [pendingCoupons, setPendingCoupons] = useState<VendorCouponRecord[]>(
    []
  );
  const [filteredCoupons, setFilteredCoupons] = useState<VendorCouponRecord[]>(
    []
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCoupon, setSelectedCoupon] =
    useState<VendorCouponRecord | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processingActions, setProcessingActions] = useState<string[]>([]);
  const [selectedCoupons, setSelectedCoupons] = useState<string[]>([]);
  const [isBatchApproving, setIsBatchApproving] = useState(false);
  const [showBatchConfirmDialog, setShowBatchConfirmDialog] = useState(false);

  // Create user object compatible with MainLayout
  const user = clerkUser
    ? {
        id: clerkUser.id,
        name: clerkUser.fullName || clerkUser.firstName || 'Admin',
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        role: 'admin' as const,
      }
    : null;

  useEffect(() => {
    async function loadPendingCoupons() {
      if (!clerkUser) return;

      try {
        setLoading(true);
        const coupons = await getPendingCoupons();
        setPendingCoupons(coupons);
        setFilteredCoupons(coupons);
      } catch (error) {
        console.error('Error loading pending coupons:', error);
        toast({
          title: 'Error',
          description: 'Failed to load pending coupons. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    }

    if (isLoaded) {
      loadPendingCoupons();
    }
  }, [clerkUser, isLoaded, toast]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = pendingCoupons.filter(
        (coupon) =>
          coupon.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          coupon.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
          coupon.vendor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          coupon.vendor_shop_name
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
      );
      setFilteredCoupons(filtered);
    } else {
      setFilteredCoupons(pendingCoupons);
    }
  }, [searchTerm, pendingCoupons]);

  const handleApprove = async (couponId: string) => {
    if (!clerkUser) return;

    setProcessingActions((prev) => [...prev, couponId]);

    try {
      await approveCoupon(couponId);

      const updatedCoupons = pendingCoupons.filter((c) => c.id !== couponId);
      setPendingCoupons(updatedCoupons);

      toast({
        title: 'Coupon Approved',
        description: 'The coupon has been approved and is now active.',
      });
    } catch (error) {
      console.error('Error approving coupon:', error);
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Failed to approve coupon.',
        variant: 'destructive',
      });
    } finally {
      setProcessingActions((prev) => prev.filter((id) => id !== couponId));
    }
  };

  const handleReject = async (couponId: string) => {
    if (!clerkUser || !rejectionReason.trim()) {
      toast({
        title: 'Rejection Reason Required',
        description: 'Please provide a reason for rejection.',
        variant: 'destructive',
      });
      return;
    }

    setProcessingActions((prev) => [...prev, couponId]);

    try {
      await rejectCoupon(couponId, rejectionReason);

      const updatedCoupons = pendingCoupons.filter((c) => c.id !== couponId);
      setPendingCoupons(updatedCoupons);
      setRejectionReason('');
      setIsRejecting(false);

      toast({
        title: 'Coupon Rejected',
        description:
          'The coupon has been rejected and the vendor has been notified.',
      });
    } catch (error) {
      console.error('Error rejecting coupon:', error);
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Failed to reject coupon.',
        variant: 'destructive',
      });
    } finally {
      setProcessingActions((prev) => prev.filter((id) => id !== couponId));
    }
  };

  const handleViewDetails = (coupon: VendorCouponRecord) => {
    setSelectedCoupon(coupon);
    setIsViewModalOpen(true);
  };

  const handleSelectCoupon = (couponId: string, checked: boolean) => {
    if (checked) {
      setSelectedCoupons(prev => [...prev, couponId]);
    } else {
      setSelectedCoupons(prev => prev.filter(id => id !== couponId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCoupons(filteredCoupons.map(coupon => coupon.id));
    } else {
      setSelectedCoupons([]);
    }
  };

  const handleBatchApprove = () => {
    if (selectedCoupons.length === 0) {
      toast({
        title: 'No Coupons Selected',
        description: 'Please select at least one coupon to approve.',
        variant: 'destructive',
      });
      return;
    }

    setShowBatchConfirmDialog(true);
  };

  const confirmBatchApprove = async () => {
    setShowBatchConfirmDialog(false);
    setIsBatchApproving(true);

    try {
      const results = await batchApproveCoupons(selectedCoupons);
      
      // Remove successfully approved coupons from the list
      const updatedCoupons = pendingCoupons.filter(
        coupon => !results.successfulCouponIds.includes(coupon.id)
      );
      setPendingCoupons(updatedCoupons);
      
      // Clear selection
      setSelectedCoupons([]);

      // Show success message
      if (results.failed > 0) {
        toast({
          title: 'Batch Approval Completed with Issues',
          description: `${results.successful} coupons approved successfully, ${results.failed} failed. Check console for details.`,
          variant: 'destructive',
        });
        
        // Log failed coupons for debugging
        console.error('Failed coupon approvals:', results.failedCoupons);
      } else {
        toast({
          title: '✅ Batch Approval Successful',
          description: `All ${results.successful} coupons have been approved and are now active.`,
        });
      }
    } catch (error) {
      console.error('Error in batch approval:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to batch approve coupons.',
        variant: 'destructive',
      });
    } finally {
      setIsBatchApproving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
            Pending
          </Badge>
        );
      case 'approved':
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            Approved
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
            Rejected
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (!isLoaded || loading) {
    return (
      <MainLayout user={user!}>
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <Skeleton className="h-10 w-10 rounded" />
            <div>
              <Skeleton className="h-8 w-64 mb-2" />
              <Skeleton className="h-4 w-72" />
            </div>
          </div>

          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-4 w-48" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="rounded-md border overflow-x-auto">
                <div className="p-4 space-y-4 min-w-[800px]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="grid grid-cols-12 gap-4">
                      <div className="col-span-1 flex items-center"><Skeleton className="h-5 w-5" /></div>
                      <div className="col-span-4">
                        <div className="flex items-center space-x-3">
                          <Skeleton className="h-12 w-12 rounded" />
                          <div className="w-full">
                            <Skeleton className="h-5 w-3/4 mb-2" />
                            <Skeleton className="h-4 w-2/3" />
                          </div>
                        </div>
                      </div>
                      <div className="col-span-3">
                        <Skeleton className="h-4 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-2/3" />
                      </div>
                      <div className="col-span-2"><Skeleton className="h-4 w-24" /></div>
                      <div className="col-span-1"><Skeleton className="h-6 w-16" /></div>
                      <div className="col-span-1 flex justify-center space-x-2">
                        <Skeleton className="h-8 w-20" />
                        <Skeleton className="h-8 w-20" />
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

  if (!clerkUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Access Denied
          </h2>
          <p className="text-gray-600">
            Please sign in to access the admin panel.
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <div>Loading...</div>;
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
              Coupon Moderation
            </h1>
            <p className="text-gray-600">
              Review and moderate vendor-submitted coupons
            </p>
          </div>
        </div>

        {/* Summary Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Flag className="w-5 h-5 mr-2 text-amber-600" />
              Moderation Queue
            </CardTitle>
            <CardDescription>
              {pendingCoupons.length} coupons awaiting approval
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search coupons by title, code, vendor, or shop..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Batch Actions */}
        {filteredCoupons.length > 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="select-all-coupons"
                      checked={selectedCoupons.length === filteredCoupons.length && filteredCoupons.length > 0}
                      onCheckedChange={handleSelectAll}
                    />
                    <Label htmlFor="select-all-coupons" className="text-sm font-medium">
                      Select All ({selectedCoupons.length}/{filteredCoupons.length})
                    </Label>
                  </div>
                  {selectedCoupons.length > 0 && (
                    <Badge variant="outline" className="text-blue-600 border-blue-600">
                      {selectedCoupons.length} selected
                    </Badge>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  {selectedCoupons.length > 0 && (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => setSelectedCoupons([])}
                        disabled={isBatchApproving}
                      >
                        Clear Selection
                      </Button>
                      <Button
                        onClick={handleBatchApprove}
                        disabled={isBatchApproving}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        {isBatchApproving ? (
                          <>
                            <div className="w-4 h-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full" />
                            Approving...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Batch Approve ({selectedCoupons.length})
                          </>
                        )}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Pending Coupons Table */}
        <Card>
          <CardContent className="pt-6">
            {filteredCoupons.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  All Clear!
                </h3>
                <p className="text-gray-600">
                  {searchTerm
                    ? 'No coupons match your search criteria.'
                    : 'No pending coupons require moderation at the moment.'}
                </p>
                {!searchTerm && (
                  <Link href="/admin/dashboard" className="mt-4 inline-block">
                    <Button variant="outline">Back to Dashboard</Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="rounded-md border overflow-x-auto">
                <TooltipProvider>
                  <Table className="min-w-full">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedCoupons.length === filteredCoupons.length && filteredCoupons.length > 0}
                          onCheckedChange={handleSelectAll}
                        />
                      </TableHead>
                      <TableHead className="w-64">Coupon Details</TableHead>
                      <TableHead className="w-48">Vendor Information</TableHead>
                      <TableHead className="w-32">Shop & Category</TableHead>
                      <TableHead className="w-20">Status</TableHead>
                      <TableHead className="w-28">Expiry Date</TableHead>
                      <TableHead className="text-center w-40">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCoupons.map((coupon) => (
                      <TableRow key={coupon.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedCoupons.includes(coupon.id)}
                            onCheckedChange={(checked) => handleSelectCoupon(coupon.id, checked as boolean)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            {coupon.coupon_image_url && (
                              <Image
                                src={coupon.coupon_image_url}
                                alt={coupon.title}
                                width={48}
                                height={48}
                                className="w-12 h-12 rounded object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <p className="font-medium text-gray-900 truncate cursor-help" title={coupon.title}>
                                    {coupon.title}
                                  </p>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">{coupon.title}</p>
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <p className="text-sm text-gray-600 truncate cursor-help" title={coupon.description || 'No description'}>
                                    {coupon.description || 'No description'}
                                  </p>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">{coupon.description || 'No description'}</p>
                                </TooltipContent>
                              </Tooltip>
                              <code className="bg-gray-100 px-2 py-1 rounded text-xs mt-1 inline-block">
                                {coupon.code}
                              </code>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1 min-w-0">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <p className="font-medium truncate cursor-help" title={coupon.vendor_name}>
                                  {coupon.vendor_name}
                                </p>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">{coupon.vendor_name}</p>
                              </TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <p className="text-sm text-gray-600 truncate cursor-help" title={coupon.vendor_contact_person}>
                                  {coupon.vendor_contact_person}
                                </p>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">{coupon.vendor_contact_person}</p>
                              </TooltipContent>
                            </Tooltip>
                            <div className="space-y-1">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <p className="text-xs flex items-center text-gray-500 min-w-0">
                                    <Mail className="w-3 h-3 mr-1 flex-shrink-0" />
                                    <span className="truncate cursor-help" title={coupon.vendor_email}>
                                      {coupon.vendor_email}
                                    </span>
                                  </p>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">{coupon.vendor_email}</p>
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <p className="text-xs flex items-center text-gray-500 min-w-0">
                                    <Phone className="w-3 h-3 mr-1 flex-shrink-0" />
                                    <span className="truncate cursor-help" title={coupon.vendor_phone}>
                                      {coupon.vendor_phone}
                                    </span>
                                  </p>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">{coupon.vendor_phone}</p>
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="min-w-0">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <p className="font-medium text-sm truncate cursor-help" title={coupon.vendor_shop_name}>
                                  {coupon.vendor_shop_name}
                                </p>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">{coupon.vendor_shop_name}</p>
                              </TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <p className="text-sm text-gray-600 truncate cursor-help" title={coupon.category}>
                                  {coupon.category}
                                </p>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">{coupon.category}</p>
                              </TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge variant="outline" className="mt-1 text-xs truncate cursor-help" title={coupon.vendor_shop_category}>
                                  {coupon.vendor_shop_category}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">{coupon.vendor_shop_category}</p>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(coupon.status)}</TableCell>
                        <TableCell>
                          <div>
                            <span className="text-sm">
                              {coupon.expiry_date
                                ? new Date(
                                    coupon.expiry_date
                                  ).toLocaleDateString()
                                : 'No expiry'}
                            </span>
                            <p className="text-xs text-gray-500 mt-1">
                              Created:{' '}
                              {new Date(coupon.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center space-x-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewDetails(coupon)}
                              className="text-xs px-2 py-1 h-7"
                            >
                              <Eye className="w-3 h-3 mr-1" />
                              Review
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              className="text-green-600 hover:text-green-700 hover:bg-green-50 text-xs px-2 py-1 h-7"
                              onClick={() => handleApprove(coupon.id)}
                              disabled={processingActions.includes(coupon.id)}
                            >
                              {processingActions.includes(coupon.id) ? (
                                <div className="w-3 h-3 mr-1 animate-spin border-2 border-green-600 border-t-transparent rounded-full" />
                              ) : (
                                <CheckCircle className="w-3 h-3 mr-1" />
                              )}
                              Approve
                            </Button>

                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs px-2 py-1 h-7"
                                  onClick={() => setIsRejecting(true)}
                                  disabled={processingActions.includes(
                                    coupon.id
                                  )}
                                >
                                  <XCircle className="w-3 h-3 mr-1" />
                                  Reject
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Reject Coupon</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div>
                                    <p className="text-sm text-gray-600 mb-2">
                                      You are about to reject the coupon{' '}
                                      <strong>
                                        &quot;{coupon.title}&quot;
                                      </strong>{' '}
                                      from <strong>{coupon.vendor_name}</strong>
                                      .
                                    </p>
                                  </div>
                                  <div className="space-y-2">
                                    <Label htmlFor="rejection-reason">
                                      Reason for Rejection
                                    </Label>
                                    <Textarea
                                      id="rejection-reason"
                                      placeholder="Please provide a clear reason for rejection..."
                                      value={rejectionReason}
                                      onChange={(e) =>
                                        setRejectionReason(e.target.value)
                                      }
                                      rows={4}
                                    />
                                  </div>
                                  <div className="flex justify-end space-x-2">
                                    <Button
                                      variant="outline"
                                      onClick={() => setRejectionReason('')}
                                    >
                                      Cancel
                                    </Button>
                                    <Button
                                      variant="destructive"
                                      onClick={() => handleReject(coupon.id)}
                                      disabled={
                                        processingActions.includes(coupon.id) ||
                                        !rejectionReason.trim()
                                      }
                                    >
                                      {processingActions.includes(coupon.id) ? (
                                        <div className="w-4 h-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full" />
                                      ) : null}
                                      Reject Coupon
                                    </Button>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  </Table>
                </TooltipProvider>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Coupon Details Modal */}
        <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Coupon Review</DialogTitle>
            </DialogHeader>

            {selectedCoupon && (
              <div className="space-y-6">
                {/* Coupon Preview */}
                <div className="border rounded-lg p-4 bg-gray-50">
                  <h3 className="text-sm font-medium text-gray-500 mb-3">
                    Coupon Preview
                  </h3>
                  <div className="bg-white rounded-lg p-4 border">
                    {selectedCoupon.coupon_image_url && (
                      <Image
                        src={selectedCoupon.coupon_image_url}
                        alt={selectedCoupon.title}
                        width={600}
                        height={192}
                        className="w-full h-48 object-cover rounded-lg mb-4"
                      />
                    )}
                    <h4 className="text-xl font-bold text-gray-900 mb-2">
                      {selectedCoupon.title}
                    </h4>
                    <p className="text-gray-600 mb-3">
                      {selectedCoupon.description || 'No description provided'}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="bg-[#FF6825] text-white px-4 py-2 rounded font-mono text-lg">
                        {selectedCoupon.code}
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500">Expires</p>
                        <p className="font-medium">
                          {selectedCoupon.expiry_date
                            ? new Date(
                                selectedCoupon.expiry_date
                              ).toLocaleDateString()
                            : 'No expiry date'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">
                        Vendor Information
                      </h3>
                      <div className="mt-2 space-y-2">
                        <p className="font-medium">
                          {selectedCoupon.vendor_name}
                        </p>
                        <p className="text-sm text-gray-600">
                          {selectedCoupon.vendor_contact_person}
                        </p>
                        <div className="space-y-1">
                          <p className="text-sm flex items-center text-gray-600">
                            <Mail className="w-4 h-4 mr-2" />
                            {selectedCoupon.vendor_email}
                          </p>
                          <p className="text-sm flex items-center text-gray-600">
                            <Phone className="w-4 h-4 mr-2" />
                            {selectedCoupon.vendor_phone}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-medium text-gray-500">
                        Shop Information
                      </h3>
                      <div className="mt-2">
                        <p className="font-medium">
                          {selectedCoupon.vendor_shop_name}
                        </p>
                        <p className="text-sm text-gray-600">
                          {selectedCoupon.vendor_shop_category}
                        </p>
                        <Badge variant="outline" className="mt-2">
                          {selectedCoupon.category}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-gray-500">
                        Status & Dates
                      </h3>
                      <div className="mt-2 space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Status:</span>
                          {getStatusBadge(selectedCoupon.status)}
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Created:</span>
                          <span className="text-sm">
                            {new Date(
                              selectedCoupon.created_at
                            ).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Updated:</span>
                          <span className="text-sm">
                            {new Date(
                              selectedCoupon.updated_at
                            ).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Expires:</span>
                          <span className="text-sm">
                            {selectedCoupon.expiry_date
                              ? new Date(
                                  selectedCoupon.expiry_date
                                ).toLocaleDateString()
                              : 'No expiry date'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Terms & Conditions */}
                {selectedCoupon.terms_and_conditions && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 mb-2">
                      Terms & Conditions
                    </h3>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-sm whitespace-pre-wrap">
                        {selectedCoupon.terms_and_conditions}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex justify-end space-x-2 pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={() => setIsViewModalOpen(false)}
                  >
                    Close
                  </Button>
                  <Button
                    variant="outline"
                    className="text-green-600 hover:text-green-700 hover:bg-green-50"
                    onClick={() => {
                      handleApprove(selectedCoupon.id);
                      setIsViewModalOpen(false);
                    }}
                    disabled={processingActions.includes(selectedCoupon.id)}
                  >
                    {processingActions.includes(selectedCoupon.id) ? (
                      <div className="w-4 h-4 mr-2 animate-spin border-2 border-green-600 border-t-transparent rounded-full" />
                    ) : (
                      <CheckCircle className="w-4 h-4 mr-2" />
                    )}
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => {
                      setIsViewModalOpen(false);
                      setIsRejecting(true);
                    }}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Batch Approval Confirmation Dialog */}
        <AlertDialog open={showBatchConfirmDialog} onOpenChange={setShowBatchConfirmDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Batch Approval</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to approve <strong>{selectedCoupons.length}</strong> coupon(s)? 
                This action will make all selected coupons active and visible to customers.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmBatchApprove}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Approve {selectedCoupons.length} Coupon{selectedCoupons.length > 1 ? 's' : ''}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}
