'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { format } from 'date-fns';
import {
  Calendar as CalendarIcon,
  ArrowLeft,
  Eye,
  Heart,
  Image as ImageIcon,
  Building,
  AlertTriangle,
  Clock,
  Upload,
  X,
  Copy,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';

const categories = [
  'Food & Drink',
  'Fashion',
  'Tech',
  'Beauty',
  'Home & Living',
  'Travel',
  'E-commerce',
  'Health & Wellness',
  'Entertainment',
  'Sports & Fitness',
];

interface ShopProfile {
  id: string;
  name: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

function CreateCouponContent() {
  const router = useRouter();
  const { user: clerkUser } = useUser();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingShop, setIsLoadingShop] = useState(true);
  const [shopProfile, setShopProfile] = useState<ShopProfile | null>(null);
  const [error, setError] = useState('');
  const [expiryDate, setExpiryDate] = useState<Date>();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    code: '',
    description: '',
    termsConditions: '',
    category: '',
  });

  // Check for shop profile on load
  useEffect(() => {
    const checkShopProfile = async () => {
      if (!clerkUser?.id) return;

      setIsLoadingShop(true);
      try {
        const response = await fetch(
          `/api/vendor/shop?vendorId=${clerkUser.id}`
        );
        if (response.ok) {
          const shopData = await response.json();
          setShopProfile(shopData);
        }
      } catch (error) {
        console.error('Error loading shop profile:', error);
      } finally {
        setIsLoadingShop(false);
      }
    };

    checkShopProfile();
  }, [clerkUser?.id]);

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload an image file (PNG, JPG, etc.)',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Please upload an image smaller than 10MB',
        variant: 'destructive',
      });
      return;
    }

    setImageFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const uploadImageToSupabase = async (file: File): Promise<string | null> => {
    try {
      setIsUploadingImage(true);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('bucket', 'shop-assets');
      formData.append('folder', 'coupons');

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload image');
      }

      const data = await response.json();
      return data.url;
    } catch (error) {
      console.error('Error uploading image:', error);
      toast({
        title: 'Upload failed',
        description: 'Failed to upload image. Please try again.',
        variant: 'destructive',
      });
      return null;
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Validate required fields
      if (!formData.title || !formData.code || !formData.category) {
        setError('Please fill in all required fields');
        setIsLoading(false);
        return;
      }

      if (!expiryDate) {
        setError('Please select an expiry date');
        setIsLoading(false);
        return;
      }

      if (expiryDate <= new Date()) {
        setError('Expiry date must be in the future');
        setIsLoading(false);
        return;
      }

      // Upload image if provided
      let imageUrl = null;
      if (imageFile) {
        imageUrl = await uploadImageToSupabase(imageFile);
        if (!imageUrl) {
          setIsLoading(false);
          return; // Error already shown in uploadImageToSupabase
        }
      }

      // Create coupon
      const couponData = {
        title: formData.title,
        code: formData.code.toUpperCase(),
        description: formData.description || null,
        terms_and_conditions: formData.termsConditions || null,
        expiry_date: expiryDate.toISOString().split('T')[0], // Format as YYYY-MM-DD
        category: formData.category,
        coupon_image_url: imageUrl,
      };

      const response = await fetch('/api/vendor/coupons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(couponData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create coupon');
      }

      toast({
        title: 'Coupon Created Successfully!',
        description:
          result.message || 'Your coupon has been submitted for approval.',
      });

      router.push('/vendor/manage-coupons');
    } catch (error) {
      console.error('Error creating coupon:', error);
      setError(
        error instanceof Error ? error.message : 'Failed to create coupon'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const calculateDaysLeft = () => {
    if (!expiryDate) return null;
    const now = new Date();
    const diffTime = expiryDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const copyCode = () => {
    if (formData.code) {
      navigator.clipboard.writeText(formData.code);
      toast({
        title: 'Code copied!',
        description: 'Coupon code has been copied to clipboard.',
      });
    }
  };

  if (!clerkUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex items-center space-x-4">
            <Skeleton className="h-10 w-10 rounded" />
            <div>
              <Skeleton className="h-8 w-56 mb-2" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-40" />
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-24 w-full" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-28" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-28" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                </div>
                <Skeleton className="h-10 w-32 ml-auto" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isLoadingShop) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex items-center space-x-4">
            <Skeleton className="h-10 w-10 rounded" />
            <div>
              <Skeleton className="h-8 w-56 mb-2" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2">
              <Card>
                <CardHeader>
                  <Skeleton className="h-6 w-40" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="space-y-2">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="xl:col-span-1">
              <Card className="sticky top-6">
                <CardHeader>
                  <Skeleton className="h-6 w-24" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Skeleton className="h-40 w-full" />
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Create user object for MainLayout compatibility
  const user = {
    id: clerkUser.id,
    name:
      (clerkUser.unsafeMetadata?.businessName as string) ||
      clerkUser.firstName ||
      'Vendor',
    email: clerkUser.emailAddresses[0]?.emailAddress || '',
    role: 'vendor' as const,
    avatar: clerkUser.imageUrl || '',
  };

  // If no shop profile exists
  if (!shopProfile) {
    return (
      <MainLayout user={user}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center max-w-md mx-auto p-8">
            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building className="w-8 h-8 text-orange-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Shop Profile Required
            </h2>
            <p className="text-gray-600 mb-6">
              You need to set up your shop profile before creating coupons. This
              helps customers find and trust your business.
            </p>
            <div className="space-y-3">
              <Link href="/vendor/shop-profile">
                <Button className="w-full bg-[#FF6825] hover:bg-[#E55A1F]">
                  <Building className="w-4 h-4 mr-2" />
                  Set Up Shop Profile
                </Button>
              </Link>
              <Link href="/vendor/dashboard">
                <Button variant="outline" className="w-full">
                  Back to Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  // If shop profile is pending approval
  if (shopProfile.status === 'pending') {
    return (
      <MainLayout user={user}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center max-w-md mx-auto p-8">
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Shop Profile Pending
            </h2>
            <p className="text-gray-600 mb-6">
              Your shop profile is currently being reviewed by our admin team.
              You&apos;ll be able to create coupons once your shop is approved.
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-700">
                <strong>Shop Name:</strong> {shopProfile.name}
                <br />
                <strong>Status:</strong> Under Review
                <br />
                <strong>Submitted:</strong>{' '}
                {new Date(shopProfile.created_at).toLocaleDateString()}
              </p>
            </div>
            <div className="space-y-3">
              <Link href="/vendor/shop-profile">
                <Button variant="outline" className="w-full">
                  <Building className="w-4 h-4 mr-2" />
                  View Shop Profile
                </Button>
              </Link>
              <Link href="/vendor/dashboard">
                <Button variant="outline" className="w-full">
                  Back to Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  // If shop profile is rejected
  if (shopProfile.status === 'rejected') {
    return (
      <MainLayout user={user}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center max-w-md mx-auto p-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Shop Profile Rejected
            </h2>
            <p className="text-gray-600 mb-6">
              Your shop profile was rejected during review. Please update your
              information and resubmit for approval before creating coupons.
            </p>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-red-700">
                <strong>Shop Name:</strong> {shopProfile.name}
                <br />
                <strong>Status:</strong> Rejected
                <br />
                <strong>Action Required:</strong> Update and resubmit
              </p>
            </div>
            <div className="space-y-3">
              <Link href="/vendor/shop-profile">
                <Button className="w-full bg-[#FF6825] hover:bg-[#E55A1F]">
                  <Building className="w-4 h-4 mr-2" />
                  Update Shop Profile
                </Button>
              </Link>
              <Link href="/vendor/dashboard">
                <Button variant="outline" className="w-full">
                  Back to Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout user={user}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Link href="/vendor/dashboard">
            <Button variant="outline" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900">
              Create New Coupon
            </h1>
            <p className="text-gray-600">
              Fill in the details to create your coupon offer
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Shop: {shopProfile.name}</p>
            <p className="text-xs text-green-600">✓ Approved</p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Form - Takes 2/3 of the space */}
          <div className="xl:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Coupon Details</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  {/* Title and Code Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="title">Coupon Title *</Label>
                      <Input
                        id="title"
                        placeholder="e.g., Get 25% Off"
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="code">Coupon Code *</Label>
                      <Input
                        id="code"
                        placeholder="e.g., 200FF"
                        value={formData.code}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            code: e.target.value.toUpperCase(),
                          })
                        }
                        className="font-mono"
                        required
                      />
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="e.g., Get ur fav chick rice here"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                      rows={3}
                    />
                  </div>

                  {/* Terms & Conditions */}
                  <div className="space-y-2">
                    <Label htmlFor="terms">Terms & Conditions</Label>
                    <Textarea
                      id="terms"
                      placeholder="e.g., 18 and above&#10;Min spend 25 Ringgit"
                      value={formData.termsConditions}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          termsConditions: e.target.value,
                        })
                      }
                      rows={4}
                    />
                    <p className="text-sm text-gray-500">
                      Enter each condition on a new line. Example: &quot;18 and
                      above&quot; on one line, &quot;Min spend 25 Ringgit&quot;
                      on the next.
                    </p>
                  </div>

                  {/* Category & Expiry Date */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label>Category *</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) =>
                          setFormData({ ...formData, category: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Expiry Date *</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              'w-full justify-start text-left font-normal',
                              !expiryDate && 'text-muted-foreground'
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {expiryDate ? (
                              format(expiryDate, 'PPP')
                            ) : (
                              <span>Pick a date</span>
                            )}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={expiryDate}
                            onSelect={setExpiryDate}
                            disabled={(date) => date < new Date()}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>

                  {/* Image Upload */}
                  <div className="space-y-2">
                    <Label>Coupon Image (Optional)</Label>
                    {imagePreview ? (
                      <div className="relative">
                        <img
                          src={imagePreview}
                          alt="Coupon preview"
                          className="w-full h-48 object-cover rounded-lg border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={removeImage}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                        <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
                        <div className="mt-4">
                          <Label
                            htmlFor="image-upload"
                            className="cursor-pointer"
                          >
                            <span className="mt-2 block text-sm font-medium text-gray-900">
                              Upload coupon image
                            </span>
                            <span className="mt-1 block text-sm text-gray-500">
                              PNG, JPG up to 10MB
                            </span>
                          </Label>
                          <Input
                            id="image-upload"
                            type="file"
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageUpload}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Submit Buttons */}
                  <div className="flex justify-end space-x-4 pt-6 border-t">
                    <Link href="/vendor/dashboard">
                      <Button variant="outline" disabled={isLoading}>
                        Cancel
                      </Button>
                    </Link>
                    <Button
                      type="submit"
                      className="bg-[#FF6825] hover:bg-[#E55A1F]"
                      disabled={isLoading || isUploadingImage}
                    >
                      {isLoading
                        ? 'Creating...'
                        : isUploadingImage
                        ? 'Uploading...'
                        : 'Create Coupon'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Enhanced Preview - Takes 1/3 of the space */}
          <div className="xl:col-span-1">
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle>Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Coupon Preview Styled Like Attachment */}
                  <div className="relative rounded-lg bg-white shadow-lg overflow-hidden">
                    {/* Coupon Image */}
                    {imagePreview ? (
                      <Image
                        src={imagePreview}
                        alt="Coupon"
                        width={400}
                        height={160}
                        className="w-full h-40 object-cover"
                      />
                    ) : (
                      <div className="w-full h-40 bg-gray-200 flex items-center justify-center">
                        <span className="text-gray-400">No image</span>
                      </div>
                    )}
                    <div className="p-4">
                      <h3 className="font-bold text-xl text-gray-900 mb-1">
                        {formData.title || 'Get 100% off'}
                      </h3>
                      <p className="text-gray-600 mb-2">
                        {formData.description || 'No more for u'}
                      </p>
                      {/* Coupon Code Section Styled Like Attachment */}
                      <div className="mb-4">
                        <label className="block text-gray-700 text-sm font-medium mb-1">
                          Coupon Code
                        </label>
                        <div className="flex items-center">
                          <div className="flex-1">
                            <div className="bg-gray-100 border border-gray-300 rounded-lg px-4 py-2 flex items-center">
                              <span className="font-mono text-lg tracking-widest">
                                {formData.code || 'NO0FFLOL'}
                              </span>
                              <span className="ml-2 text-gray-400">
                                <svg
                                  width="20"
                                  height="20"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    d="M8 7V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-2"
                                  />
                                  <rect
                                    width="13"
                                    height="13"
                                    x="3"
                                    y="8"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    rx="2"
                                  />
                                </svg>
                              </span>
                            </div>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            className="ml-2 bg-[#FF6825] hover:bg-[#E55A1F] text-white px-4 py-2 rounded font-medium"
                            onClick={copyCode}
                          >
                            Copy
                          </Button>
                        </div>
                      </div>
                      {/* Expiry Date & Days Left */}
                      <div className="flex items-center text-sm text-gray-500 mb-2">
                        <span>
                          <span className="inline-flex items-center mr-1">
                            <svg
                              width="18"
                              height="18"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="#888"
                                strokeWidth="2"
                              />
                              <path
                                stroke="#888"
                                strokeWidth="2"
                                strokeLinecap="round"
                                d="M12 6v6l4 2"
                              />
                            </svg>
                          </span>
                          Expires{' '}
                          {expiryDate
                            ? format(expiryDate, 'PPP')
                            : 'August 6, 2025'}
                        </span>
                        <span className="ml-auto text-red-500 font-semibold">
                          {expiryDate
                            ? `${calculateDaysLeft()} days left`
                            : '1 days left'}
                        </span>
                      </div>
                      {/* Progress Bar based on date */}
                      {expiryDate &&
                        (() => {
                          const now = new Date();
                          const total = expiryDate.getTime() - now.getTime();
                          const start = new Date(
                            now.getFullYear(),
                            now.getMonth(),
                            now.getDate()
                          );
                          const created = start.getTime();
                          const duration = expiryDate.getTime() - created;
                          const elapsed = Math.max(
                            0,
                            Math.min(duration, total)
                          );
                          const percent =
                            duration > 0
                              ? Math.round((elapsed / duration) * 100)
                              : 100;
                          return (
                            <div className="w-full h-2 bg-gray-200 rounded-full mb-2 flex items-center">
                              <div
                                className="h-2 rounded-full bg-[#FF6825]"
                                style={{
                                  width: `${percent}%`,
                                  transition: 'width 0.3s',
                                }}
                              ></div>
                            </div>
                          );
                        })()}
                      {/* Terms & Conditions Collapsible */}
                      <Accordion type="single" collapsible className="mb-2">
                        <AccordionItem value="terms">
                          <AccordionTrigger className="text-gray-900 font-medium">
                            Terms & Conditions
                          </AccordionTrigger>
                          <AccordionContent>
                            <ul className="list-disc pl-5 text-sm text-gray-700">
                              {(formData.termsConditions
                                ? formData.termsConditions.split(/\r?\n/)
                                : ['Min 18 ringgit spend']
                              ).map((term, idx) => (
                                <li key={idx}>{term}</li>
                              ))}
                            </ul>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="space-y-3 text-sm border-t pt-4">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Category:</span>
                      <span className="font-medium">
                        {formData.category || 'Not selected'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Shop:</span>
                      <span className="font-medium">{shopProfile.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Status:</span>
                      <span className="text-yellow-600 font-medium">
                        Pending Approval
                      </span>
                    </div>
                  </div>

                  {/* Estimated Stats */}
                  <div className="border-t pt-4 space-y-2">
                    <h4 className="font-medium text-gray-700">
                      
                    </h4>
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <div className="flex items-center">
                        {/* <Eye className="w-4 h-4 mr-1" /> */}
                        <span></span>
                      </div>
                      <div className="flex items-center">
                        {/* <Heart className="w-4 h-4 mr-1" /> */}
                        <span></span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

export default function CreateCouponPage() {
  return (
    <ProtectedRoute requiredRole="vendor">
      <CreateCouponContent />
    </ProtectedRoute>
  );
}
