'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CheckCircle,
  XCircle,
  Eye,
  Mail,
  Phone,
  MapPin,
  FileText,
  Calendar,
  ArrowLeft,
  Download,
  ExternalLink,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  getPendingVendors,
  approveVendor,
  rejectVendor,
  getVendorDocumentInfo,
  batchApproveVendors,
  type VendorRecord,
} from '@/lib/supabase/admin-queries-client';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';

export default function PendingVendorsPage() {
  const { toast } = useToast();
  const { user: clerkUser, isLoaded } = useUser();

  return (
    <ProtectedRoute requiredRole="admin">
      <PendingVendorsContent />
    </ProtectedRoute>
  );
}

function PendingVendorsContent() {
  const { toast } = useToast();
  const { user: clerkUser, isLoaded } = useUser();
  const [pendingVendors, setPendingVendors] = useState<VendorRecord[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<VendorRecord | null>(
    null
  );
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processingActions, setProcessingActions] = useState<string[]>([]);
  const [selectedVendors, setSelectedVendors] = useState<string[]>([]);
  const [isBatchApproving, setIsBatchApproving] = useState(false);
  const [showBatchConfirmDialog, setShowBatchConfirmDialog] = useState(false);

  useEffect(() => {
    async function loadPendingVendors() {
      if (!clerkUser) return;

      try {
        setLoading(true);
        const vendors = await getPendingVendors();
        setPendingVendors(vendors);
      } catch (error) {
        console.error('Error loading pending vendors:', error);
        toast({
          title: 'Error',
          description: 'Failed to load pending vendors. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    }

    if (isLoaded) {
      loadPendingVendors();
    }
  }, [clerkUser, isLoaded, toast]);

  const handleApprove = async (vendorId: string) => {
    if (!clerkUser) return;

    const vendor = pendingVendors.find((v) => v.id === vendorId);
    if (!vendor) return;

    setProcessingActions((prev) => [...prev, vendorId]);

    try {
      // First approve the vendor in the database
      await approveVendor(vendorId);

      // Then send approval email
      try {
        const emailResponse = await fetch('/api/admin/send-vendor-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            vendorId: vendorId,
            emailType: 'approval',
            businessName: vendor.business_name,
          }),
        });

        if (!emailResponse.ok) {
          console.error('Failed to send approval email');
          // Don't fail the entire operation if email fails
        }
      } catch (emailError) {
        console.error('Error sending approval email:', emailError);
        // Continue with success even if email fails
      }

      const updatedVendors = pendingVendors.filter((v) => v.id !== vendorId);
      setPendingVendors(updatedVendors);

      toast({
        title: '✅ Vendor Approved',
        description: `${vendor.business_name} has been approved and notified via email.`,
      });
    } catch (error) {
      console.error('Error approving vendor:', error);
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Failed to approve vendor.',
        variant: 'destructive',
      });
    } finally {
      setProcessingActions((prev) => prev.filter((id) => id !== vendorId));
    }
  };

  const handleReject = async (vendorId: string) => {
    if (!clerkUser || !rejectionReason.trim()) {
      toast({
        title: 'Rejection Reason Required',
        description: 'Please provide a reason for rejection.',
        variant: 'destructive',
      });
      return;
    }

    const vendor = pendingVendors.find((v) => v.id === vendorId);
    if (!vendor) return;

    setProcessingActions((prev) => [...prev, vendorId]);

    try {
      // First reject the vendor in the database
      await rejectVendor(vendorId, rejectionReason, clerkUser.id);

      // Then send rejection email
      try {
        const emailResponse = await fetch('/api/admin/send-vendor-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            vendorId: vendorId,
            emailType: 'rejection',
            rejectionReason: rejectionReason,
            businessName: vendor.business_name,
          }),
        });

        if (!emailResponse.ok) {
          console.error('Failed to send rejection email');
          // Don't fail the entire operation if email fails
        }
      } catch (emailError) {
        console.error('Error sending rejection email:', emailError);
        // Continue with success even if email fails
      }

      const updatedVendors = pendingVendors.filter((v) => v.id !== vendorId);
      setPendingVendors(updatedVendors);
      setRejectionReason('');
      setIsRejecting(false);

      toast({
        title: '❌ Vendor Rejected',
        description: `${vendor.business_name} has been rejected and notified via email.`,
      });
    } catch (error) {
      console.error('Error rejecting vendor:', error);
      toast({
        title: 'Error',
        description:
          error instanceof Error ? error.message : 'Failed to reject vendor.',
        variant: 'destructive',
      });
    } finally {
      setProcessingActions((prev) => prev.filter((id) => id !== vendorId));
    }
  };

  const handleViewDetails = (vendor: VendorRecord) => {
    setSelectedVendor(vendor);
    setIsViewModalOpen(true);
  };

  const handleDocumentView = async (vendorId: string) => {
    try {
      const documentInfo = await getVendorDocumentInfo(vendorId);
      if (documentInfo && documentInfo.documentUrl) {
        window.open(documentInfo.documentUrl, '_blank');
      } else {
        toast({
          title: 'No Document',
          description: 'No document found for this vendor.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error viewing document:', error);
      toast({
        title: 'Error',
        description: 'Failed to load document.',
        variant: 'destructive',
      });
    }
  };

  const handleSelectVendor = (vendorId: string, checked: boolean) => {
    if (checked) {
      setSelectedVendors(prev => [...prev, vendorId]);
    } else {
      setSelectedVendors(prev => prev.filter(id => id !== vendorId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedVendors(pendingVendors.map(vendor => vendor.id));
    } else {
      setSelectedVendors([]);
    }
  };

  const handleBatchApprove = () => {
    if (selectedVendors.length === 0) {
      toast({
        title: 'No Vendors Selected',
        description: 'Please select at least one vendor to approve.',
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
      const results = await batchApproveVendors(selectedVendors);
      
      // Remove successfully approved vendors from the list
      const updatedVendors = pendingVendors.filter(
        vendor => !results.successfulVendorIds.includes(vendor.id)
      );
      setPendingVendors(updatedVendors);
      
      // Clear selection
      setSelectedVendors([]);

      // Show success message
      if (results.failed > 0) {
        toast({
          title: 'Batch Approval Completed with Issues',
          description: `${results.successful} vendors approved successfully, ${results.failed} failed. Check console for details.`,
          variant: 'destructive',
        });
        
        // Log failed vendors for debugging
        console.error('Failed vendor approvals:', results.failedVendors);
      } else {
        toast({
          title: '✅ Batch Approval Successful',
          description: `All ${results.successful} vendors have been approved and notified via email.`,
        });
      }
    } catch (error) {
      console.error('Error in batch approval:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to batch approve vendors.',
        variant: 'destructive',
      });
    } finally {
      setIsBatchApproving(false);
    }
  };

  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex items-center space-x-4">
            <Skeleton className="h-10 w-10 rounded" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-80" />
            </div>
          </div>

          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-4 w-48" />
            </CardHeader>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="rounded-md border">
                <div className="p-4 space-y-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="grid grid-cols-12 gap-4">
                      <div className="col-span-4">
                        <Skeleton className="h-5 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-2/3" />
                      </div>
                      <div className="col-span-3">
                        <Skeleton className="h-4 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                      <div className="col-span-3">
                        <Skeleton className="h-4 w-2/3" />
                      </div>
                      <div className="col-span-2 flex justify-end">
                        <Skeleton className="h-8 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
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

  return (
    <MainLayout
      user={{
        id: clerkUser.id,
        name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim(),
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        role: 'admin' as const,
      }}
    >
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
              Pending Vendor Approvals
            </h1>
            <p className="text-gray-600">
              Review and approve vendor registrations
            </p>
          </div>
        </div>

        {/* Summary Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Approval Queue
            </CardTitle>
            <CardDescription>
              {pendingVendors.length} vendors awaiting approval
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Batch Actions */}
        {pendingVendors.length > 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="select-all"
                      checked={selectedVendors.length === pendingVendors.length}
                      onCheckedChange={handleSelectAll}
                    />
                    <Label htmlFor="select-all" className="text-sm font-medium">
                      Select All ({selectedVendors.length}/{pendingVendors.length})
                    </Label>
                  </div>
                  {selectedVendors.length > 0 && (
                    <Badge variant="outline" className="text-blue-600 border-blue-600">
                      {selectedVendors.length} selected
                    </Badge>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  {selectedVendors.length > 0 && (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => setSelectedVendors([])}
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
                            Batch Approve ({selectedVendors.length})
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

        {/* Pending Vendors Table */}
        <Card>
          <CardContent className="pt-6">
            {pendingVendors.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  All Caught Up!
                </h3>
                <p className="text-gray-600">
                  No pending vendor approvals at the moment.
                </p>
                <Link href="/admin/dashboard" className="mt-4 inline-block">
                  <Button variant="outline">Back to Dashboard</Button>
                </Link>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedVendors.length === pendingVendors.length && pendingVendors.length > 0}
                          onCheckedChange={handleSelectAll}
                        />
                      </TableHead>
                      <TableHead>Business Information</TableHead>
                      <TableHead>Contact Details</TableHead>
                      <TableHead>Registration Info</TableHead>
                      <TableHead>Registration Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingVendors.map((vendor) => (
                      <TableRow key={vendor.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedVendors.includes(vendor.id)}
                            onCheckedChange={(checked) => handleSelectVendor(vendor.id, checked as boolean)}
                          />
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-gray-900">
                              {vendor.business_name}
                            </p>
                            <p className="text-sm text-gray-600">
                              {vendor.contact_person_name}
                            </p>
                            {vendor.business_registration_number && (
                              <p className="text-xs text-gray-500 mt-1">
                                SSM #: {vendor.business_registration_number}
                              </p>
                            )}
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
                              {vendor.phone_number}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {vendor.business_registration_number ? (
                              <div className="flex items-center text-xs text-green-600">
                                <FileText className="w-3 h-3 mr-1" />
                                SSM Number Provided
                                <Badge className="ml-2 bg-green-100 text-green-800 text-xs">
                                  Available
                                </Badge>
                              </div>
                            ) : (
                              <div className="flex items-center text-xs text-amber-600">
                                <FileText className="w-3 h-3 mr-1" />
                                No SSM Number
                                <Badge
                                  variant="outline"
                                  className="ml-2 text-xs text-amber-600 border-amber-600"
                                >
                                  Optional
                                </Badge>
                              </div>
                            )}
                            {vendor.ssm_document_url && (
                              <div className="flex items-center text-xs text-blue-600 mt-1">
                                <FileText className="w-3 h-3 mr-1" />
                                Document Uploaded
                                <Button
                                  variant="link"
                                  size="sm"
                                  className="p-0 h-auto ml-2 text-xs text-blue-600 hover:text-blue-800"
                                  onClick={() => handleDocumentView(vendor.id)}
                                >
                                  <ExternalLink className="w-3 h-3 mr-1" />
                                  View
                                </Button>
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="text-sm">
                              {new Date(vendor.created_at).toLocaleDateString()}
                            </p>
                            <Badge
                              variant="outline"
                              className="text-amber-600 border-amber-600 mt-1"
                            >
                              Pending
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewDetails(vendor)}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Review
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              onClick={() => handleApprove(vendor.id)}
                              disabled={processingActions.includes(vendor.id)}
                            >
                              {processingActions.includes(vendor.id) ? (
                                <div className="w-4 h-4 mr-2 animate-spin border-2 border-green-600 border-t-transparent rounded-full" />
                              ) : (
                                <CheckCircle className="w-4 h-4 mr-2" />
                              )}
                              Approve
                            </Button>

                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => setIsRejecting(true)}
                                  disabled={processingActions.includes(
                                    vendor.id
                                  )}
                                >
                                  <XCircle className="w-4 h-4 mr-2" />
                                  Reject
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>
                                    Reject Vendor Application
                                  </DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div>
                                    <p className="text-sm text-gray-600 mb-2">
                                      You are about to reject the application
                                      for{' '}
                                      <strong>{vendor.business_name}</strong>.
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
                                      onClick={() => handleReject(vendor.id)}
                                      disabled={
                                        processingActions.includes(vendor.id) ||
                                        !rejectionReason.trim()
                                      }
                                    >
                                      {processingActions.includes(vendor.id) ? (
                                        <div className="w-4 h-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full" />
                                      ) : null}
                                      Reject Application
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
              </div>
            )}
          </CardContent>
        </Card>

        {/* Vendor Details Modal */}
        <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Vendor Application Review</DialogTitle>
            </DialogHeader>

            {selectedVendor && (
              <Tabs defaultValue="details" className="space-y-6">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="details">Business Details</TabsTrigger>
                  <TabsTrigger value="documents">Documents</TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <Label className="text-sm font-medium text-gray-500">
                          Business Name
                        </Label>
                        <p className="text-lg font-medium">
                          {selectedVendor.business_name}
                        </p>
                      </div>

                      <div>
                        <Label className="text-sm font-medium text-gray-500">
                          Contact Person
                        </Label>
                        <p>{selectedVendor.contact_person_name}</p>
                      </div>

                      <div>
                        <Label className="text-sm font-medium text-gray-500">
                          SSM Registration Number
                        </Label>
                        <p className="font-mono">
                          {selectedVendor.business_registration_number ||
                            'Not provided'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <Label className="text-sm font-medium text-gray-500 flex items-center">
                          <Mail className="w-4 h-4 mr-1" />
                          Email Address
                        </Label>
                        <p>{selectedVendor.email}</p>
                      </div>

                      <div>
                        <Label className="text-sm font-medium text-gray-500 flex items-center">
                          <Phone className="w-4 h-4 mr-1" />
                          Phone Number
                        </Label>
                        <p>{selectedVendor.phone_number}</p>
                      </div>

                      <div>
                        <Label className="text-sm font-medium text-gray-500 flex items-center">
                          <Calendar className="w-4 h-4 mr-1" />
                          Registration Date
                        </Label>
                        <p>
                          {new Date(
                            selectedVendor.created_at
                          ).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>

                  {selectedVendor.business_address && (
                    <div>
                      <Label className="text-sm font-medium text-gray-500 flex items-center">
                        <MapPin className="w-4 h-4 mr-1" />
                        Business Address
                      </Label>
                      <p className="mt-1 p-3 bg-gray-50 rounded-lg">
                        {selectedVendor.business_address}
                      </p>
                    </div>
                  )}

                  <div className="pt-4 border-t">
                    <div className="flex justify-end space-x-2">
                      <Button
                        variant="outline"
                        className="text-green-600 hover:text-green-700 hover:bg-green-50"
                        onClick={() => {
                          handleApprove(selectedVendor.id);
                          setIsViewModalOpen(false);
                        }}
                        disabled={processingActions.includes(selectedVendor.id)}
                      >
                        {processingActions.includes(selectedVendor.id) ? (
                          <div className="w-4 h-4 mr-2 animate-spin border-2 border-green-600 border-t-transparent rounded-full" />
                        ) : (
                          <CheckCircle className="w-4 h-4 mr-2" />
                        )}
                        Approve Vendor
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
                        Reject Application
                      </Button>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="documents" className="space-y-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-medium mb-4">
                        Required Documents
                      </h3>

                      {/* SSM Certificate */}
                      <div className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <FileText className="w-6 h-6 text-blue-600" />
                            <div>
                              <h4 className="font-medium">SSM Certificate</h4>
                              <p className="text-sm text-gray-600">
                                Business registration document
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {selectedVendor.ssm_document_url ? (
                              <>
                                <Badge className="bg-green-100 text-green-800">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Uploaded
                                </Badge>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    handleDocumentView(selectedVendor.id)
                                  }
                                >
                                  <Eye className="w-4 h-4 mr-2" />
                                  View Document
                                </Button>
                              </>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-amber-600 border-amber-600"
                              >
                                <AlertTriangle className="w-3 h-3 mr-1" />
                                Not Uploaded
                              </Badge>
                            )}
                          </div>
                        </div>

                        {selectedVendor.document_uploaded_at && (
                          <div className="text-xs text-gray-500 flex items-center">
                            <Calendar className="w-3 h-3 mr-1" />
                            Uploaded on{' '}
                            {new Date(
                              selectedVendor.document_uploaded_at
                            ).toLocaleDateString()}
                          </div>
                        )}
                      </div>

                      {/* Document Requirements */}
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                        <h4 className="text-sm font-medium text-blue-900 mb-2">
                          Document Verification Checklist:
                        </h4>
                        <ul className="text-xs text-blue-700 space-y-1">
                          <li>
                            • Verify SSM registration number matches the
                            uploaded document
                          </li>
                          <li>
                            • Check business name matches exactly with the
                            application
                          </li>
                          <li>• Ensure document is clear and readable</li>
                          <li>• Confirm document is not expired</li>
                          <li>• Validate business registration is active</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            )}
          </DialogContent>
        </Dialog>

        {/* Batch Approval Confirmation Dialog */}
        <AlertDialog open={showBatchConfirmDialog} onOpenChange={setShowBatchConfirmDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Batch Approval</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to approve <strong>{selectedVendors.length}</strong> vendor(s)? 
                This action cannot be undone and will send approval emails to all selected vendors.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmBatchApprove}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Approve {selectedVendors.length} Vendor{selectedVendors.length > 1 ? 's' : ''}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}
