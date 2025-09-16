import React from 'react';
import Image from 'next/image';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import { Eye, Heart } from 'lucide-react';
import { format } from 'date-fns';

interface CouponPreviewProps {
  title: string;
  code: string;
  description?: string;
  termsConditions?: string;
  category: string;
  expiryDate?: Date | string;
  imagePreview?: string | null;
  shopProfileName: string;
  calculateDaysLeft?: () => number | null;
  copyCode?: () => void;
  views?: number;
  saves?: number;
}

export const CouponPreview: React.FC<CouponPreviewProps> = ({
  title,
  code,
  description,
  termsConditions,
  category,
  expiryDate,
  imagePreview,
  shopProfileName,
  calculateDaysLeft,
  copyCode,
  views,
  saves,
}) => {
  // Format expiry date
  let expiryDateObj: Date | null = null;
  if (expiryDate) {
    expiryDateObj =
      typeof expiryDate === 'string' ? new Date(expiryDate) : expiryDate;
  }
  const daysLeft = calculateDaysLeft ? calculateDaysLeft() : null;

  // Progress bar calculation (from today to expiry)
  let percent = 100;
  if (expiryDateObj) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const created = start.getTime();
    const duration = expiryDateObj.getTime() - created;
    const total = expiryDateObj.getTime() - now.getTime();
    const elapsed = Math.max(0, Math.min(duration, total));
    percent = duration > 0 ? Math.round((elapsed / duration) * 100) : 100;
  }

  return (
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
          {title || 'Get 100% off'}
        </h3>
        <p className="text-gray-600 mb-2">{description || 'No more for u'}</p>
        {/* Coupon Code Section Styled Like Attachment */}
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-medium mb-1">
            Coupon Code
          </label>
          <div className="flex items-center">
            <div className="flex-1">
              <div className="bg-gray-100 border border-gray-300 rounded-lg px-4 py-2 flex items-center">
                <span className="font-mono text-lg tracking-widest">
                  {code || 'NO0FFLOL'}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="ml-2 bg-[#FF6825] hover:bg-[#E55A1F] text-white px-4 py-2 rounded font-medium text-sm"
              onClick={copyCode}
            >
              Copy
            </button>
          </div>
        </div>
        {/* Expiry Date & Days Left */}
        <div className="flex items-center text-sm text-gray-500 mb-2">
          <span>
            Expires{' '}
            {expiryDateObj ? format(expiryDateObj, 'PPP') : 'August 6, 2025'}
          </span>
          <span className="ml-auto text-red-500 font-semibold">
            {daysLeft !== null ? `${daysLeft} days left` : '1 days left'}
          </span>
        </div>
        {/* Progress Bar based on date */}
        {expiryDateObj && (
          <div className="w-full h-2 bg-gray-200 rounded-full mb-2 flex items-center">
            <div
              className="h-2 rounded-full bg-[#FF6825]"
              style={{ width: `${percent}%`, transition: 'width 0.3s' }}
            ></div>
          </div>
        )}
        {/* Terms & Conditions Collapsible */}
        <Accordion type="single" collapsible className="mb-2">
          <AccordionItem value="terms">
            <AccordionTrigger className="text-gray-900 font-medium">
              Terms & Conditions
            </AccordionTrigger>
            <AccordionContent>
              <ul className="list-disc pl-5 text-sm text-gray-700">
                {(termsConditions
                  ? termsConditions.split(/\r?\n/)
                  : ['Min 18 ringgit spend']
                ).map((term, idx) => (
                  <li key={idx}>{term}</li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        {/* Details */}
        <div className="space-y-3 text-sm border-t pt-4">
          <div className="flex justify-between">
            <span className="text-gray-500">Category:</span>
            <span className="font-medium">{category || 'Not selected'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Shop:</span>
            <span className="font-medium">{shopProfileName}</span>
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
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <div className="flex items-center">
              <Eye className="w-3 h-3 mr-1" />
              {views ?? 0}
            </div>
            <div className="flex items-center">
              <Heart className="w-3 h-3 mr-1" />
              {saves ?? 0}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
