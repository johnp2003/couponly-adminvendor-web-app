import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import Image from 'next/image';
import { Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CouponFormProps {
  mode: 'create' | 'edit';
  initialValues?: {
    title: string;
    code: string;
    description: string;
    termsConditions: string;
    category: string;
    expiryDate?: Date;
    imageFile?: File | null;
    imagePreview?: string | null;
  };
  categories: string[];
  isLoading: boolean;
  isUploadingImage: boolean;
  error: string;
  onSubmit: (e: React.FormEvent) => void;
  onImageUpload: (file: File) => void;
  onRemoveImage: () => void;
  setFormData: (data: any) => void;
  formData: any;
  expiryDate: Date | undefined;
  setExpiryDate: (date: Date | undefined) => void;
  imagePreview: string | null;
  imageFile: File | null;
  removeImage: () => void;
  shopProfileName?: string;
  datePickerProps?: {
    disabled?: (date: Date) => boolean;
  };
  calculateDaysLeft?: () => number | null;
  copyCode?: () => void;
}

export const CouponForm: React.FC<CouponFormProps> = ({
  mode,
  initialValues,
  categories,
  isLoading,
  isUploadingImage,
  error,
  onSubmit,
  onImageUpload,
  onRemoveImage,
  setFormData,
  formData,
  expiryDate,
  setExpiryDate,
  imagePreview,
  imageFile,
  removeImage,
  shopProfileName,
  datePickerProps,
  calculateDaysLeft,
  copyCode,
}) => {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Form - Takes 2/3 of the space */}
      <div className="xl:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Coupon Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-6">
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
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={3}
                />
              </div>
              {/* Terms & Conditions */}
              <div className="space-y-2">
                <Label htmlFor="terms">Terms & Conditions</Label>
                <Textarea
                  id="terms"
                  placeholder="e.g., 18 and above\nMin spend 25 Ringgit"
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
                  above&quot; on one line, &quot;Min spend 25 Ringgit&quot; on
                  the next.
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
                        <span className="mr-2">📅</span>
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
                        disabled={
                          datePickerProps?.disabled ||
                          ((date) => date < new Date())
                        }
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
                      variant="outline"
                      className="absolute top-2 right-2"
                      onClick={removeImage}
                    >
                      Remove
                    </Button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0])
                          onImageUpload(e.target.files[0]);
                      }}
                      className="mt-2"
                    />
                  </div>
                )}
              </div>
              {/* Submit Buttons */}
              <div className="flex justify-end space-x-4 pt-6 border-t">
                <Button
                  type="submit"
                  className="bg-[#FF6825] hover:bg-[#E55A1F]"
                  disabled={isLoading || isUploadingImage}
                >
                  {isLoading
                    ? mode === 'edit'
                      ? 'Saving...'
                      : 'Creating...'
                    : isUploadingImage
                    ? 'Uploading...'
                    : mode === 'edit'
                    ? 'Save Changes'
                    : 'Create Coupon'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
      {/* Preview - Takes 1/3 of the space */}
      <div className="xl:col-span-1">
        <Card className="sticky top-6">
          <CardHeader>
            <CardTitle>Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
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
                    <ImageIcon className="w-8 h-8 text-gray-400" />
                  </div>
                )}
                <div className="p-4">
                  <h3 className="font-bold text-xl text-gray-900 mb-1">
                    {formData.title || 'Coupon Title'}
                  </h3>
                  <p className="text-gray-600 mb-2">
                    {formData.description || 'Description...'}
                  </p>
                  <div className="mb-4 flex items-center gap-2">
                    <span className="bg-[#FF6825] text-white px-2 py-1 rounded text-sm font-mono font-bold">
                      {formData.code || 'CODE'}
                    </span>
                    {copyCode && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={copyCode}
                        className="ml-1"
                      >
                        <svg
                          width="16"
                          height="16"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <path
                            d="M8 16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <rect
                            width="12"
                            height="12"
                            x="10"
                            y="10"
                            rx="2"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </Button>
                    )}
                    {calculateDaysLeft && (
                      <span className="text-xs text-gray-500 ml-2">
                        {calculateDaysLeft()} days left
                      </span>
                    )}
                  </div>
                  {/* Expiry Progress Bar */}
                  {expiryDate &&
                    (() => {
                      const now = new Date();
                      const start = new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        now.getDate()
                      );
                      const created = start.getTime();
                      const duration = expiryDate.getTime() - created;
                      const total = duration;
                      const elapsed = Math.max(0, Math.min(duration, total));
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
                  <div className="mb-2">
                    <details className="bg-gray-50 rounded p-2">
                      <summary className="cursor-pointer font-medium text-gray-900">
                        Terms & Conditions
                      </summary>
                      <ul className="list-disc pl-5 text-sm text-gray-700 mt-2">
                        {(formData.termsConditions
                          ? formData.termsConditions.split(/\r?\n/)
                          : ['Min 18 ringgit spend']
                        ).map((term: string, idx: number) => (
                          <li key={idx}>{term}</li>
                        ))}
                      </ul>
                    </details>
                  </div>
                  <div className="space-y-3 text-sm border-t pt-4">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Category:</span>
                      <span className="font-medium">
                        {formData.category || 'Not selected'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Shop:</span>
                      <span className="font-medium">
                        {shopProfileName || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Status:</span>
                      <span className="text-yellow-600 font-medium">
                        Pending Approval
                      </span>
                    </div>
                  </div>
                  {/* Estimated Stats (empty, for layout match) */}
                  <div className="border-t pt-4 space-y-2">
                    <h4 className="font-medium text-gray-700"></h4>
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
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
