'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

const pathMappings: Record<string, BreadcrumbItem[]> = {
  // Vendor paths
  '/vendor/dashboard': [
    { label: 'Dashboard' }
  ],
  '/vendor/create-coupon': [
    { label: 'Dashboard', href: '/vendor/dashboard' },
    { label: 'Create Coupon' }
  ],
  '/vendor/manage-coupons': [
    { label: 'Dashboard', href: '/vendor/dashboard' },
    { label: 'Manage Coupons' }
  ],
  '/vendor/profile': [
    { label: 'Dashboard', href: '/vendor/dashboard' },
    { label: 'Profile' }
  ],
  
  // Admin paths
  '/admin/dashboard': [
    { label: 'Dashboard' }
  ],
  '/admin/pending-vendors': [
    { label: 'Dashboard', href: '/admin/dashboard' },
    { label: 'Pending Vendors' }
  ],
  '/admin/active-vendors': [
    { label: 'Dashboard', href: '/admin/dashboard' },
    { label: 'Active Vendors' }
  ],
  '/admin/coupon-moderation': [
    { label: 'Dashboard', href: '/admin/dashboard' },
    { label: 'Coupon Moderation' }
  ],
  '/admin/audit-logs': [
    { label: 'Dashboard', href: '/admin/dashboard' },
    { label: 'Audit Logs' }
  ]
};

export function Breadcrumbs() {
  const pathname = usePathname();
  
  // Don't show breadcrumbs on login/register pages or home page
  if (pathname === '/' || pathname === '/login' || pathname === '/register') {
    return null;
  }

  const breadcrumbItems = pathMappings[pathname] || [];
  
  if (breadcrumbItems.length === 0) {
    return null;
  }

  const isVendor = pathname.startsWith('/vendor');
  const homeHref = isVendor ? '/vendor/dashboard' : '/admin/dashboard';

  return (
    <nav className="flex items-center space-x-1 text-sm text-gray-500 mb-6">
      <Link 
        href={homeHref}
        className="flex items-center hover:text-[#FF6825] transition-colors"
      >
        <Home className="w-4 h-4" />
      </Link>
      
      {breadcrumbItems.map((item, index) => (
        <div key={index} className="flex items-center space-x-1">
          <ChevronRight className="w-4 h-4 text-gray-400" />
          {item.href ? (
            <Link 
              href={item.href}
              className="hover:text-[#FF6825] transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-gray-900 font-medium">{item.label}</span>
          )}
        </div>
      ))}
    </nav>
  );
}