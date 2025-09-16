'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useClerk, useUser } from '@clerk/nextjs';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  LayoutDashboard,
  Package,
  Plus,
  Users,
  Settings,
  FileText,
  Shield,
  Flag,
  Activity,
  LogOut,
  Menu,
  X,
  Tag,
  ChevronLeft,
  ChevronRight,
  UserX,
} from 'lucide-react';
import Image from 'next/image';

interface SidebarProps {
  userRole: 'vendor' | 'admin';
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

const vendorNavigation = [
  {
    name: 'Dashboard',
    href: '/vendor/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: 'Shop Profile',
    href: '/vendor/shop-profile',
    icon: Settings,
  },
  {
    name: 'Create Coupon',
    href: '/vendor/create-coupon',
    icon: Plus,
  },
  {
    name: 'Manage Coupons',
    href: '/vendor/manage-coupons',
    icon: Package,
  },
  {
    name: 'Profile',
    href: '/vendor/profile',
    icon: Users,
  },
];

const adminNavigation = [
  {
    name: 'Dashboard',
    href: '/admin/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: 'Pending Vendors',
    href: '/admin/pending-vendors',
    icon: Users,
  },
  {
    name: 'Active Vendors',
    href: '/admin/active-vendors',
    icon: Shield,
  },
  {
    name: 'Deactivated Vendors',
    href: '/admin/deactivated-vendors',
    icon: UserX,
  },
  {
    name: 'Coupon Moderation',
    href: '/admin/coupon-moderation',
    icon: Flag,
  },
  // {
  //   name: 'Audit Logs',
  //   href: '/admin/audit-logs',
  //   icon: Activity,
  // },
];

export function Sidebar({
  userRole,
  isCollapsed,
  setIsCollapsed,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useClerk();
  const { user } = useUser();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const navigation = userRole === 'vendor' ? vendorNavigation : adminNavigation;

  // Get user display name from various sources
  const getUserDisplayName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user?.firstName) {
      return user.firstName;
    }
    if (user?.lastName) {
      return user.lastName;
    }
    if (user?.emailAddresses?.[0]?.emailAddress) {
      return user.emailAddresses[0].emailAddress.split('@')[0];
    }
    if (user?.unsafeMetadata?.name) {
      return user.unsafeMetadata.name as string;
    }
    if (user?.unsafeMetadata?.contactPerson) {
      return user.unsafeMetadata.contactPerson as string;
    }
    return 'User';
  };

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await signOut();
      // Redirect to login page after successful logout
      router.push('/');
    } catch (error) {
      console.error('Logout error:', error);
      setIsLoggingOut(false);
    }
  };

  const userName = getUserDisplayName();
  const userAvatar = user?.imageUrl;

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="bg-white shadow-md"
        >
          {isMobileOpen ? (
            <X className="h-4 w-4" />
          ) : (
            <Menu className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Desktop toggle button - shows when sidebar is collapsed */}
      {isCollapsed && (
        <div className="hidden lg:block fixed top-4 left-4 z-50">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsCollapsed(false)}
            className="bg-white shadow-md hover:bg-gray-50"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Sidebar */}
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col bg-white border-r border-gray-200 transition-all duration-300',
          isCollapsed ? 'w-16' : 'w-64',
          'lg:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Header with Logo and Close Button */}
        <div
          className={cn(
            'flex h-16 items-center border-b border-gray-200',
            isCollapsed ? 'justify-center px-0' : 'justify-between px-4'
          )}
        >
          <div
            className={cn(
              'flex items-center',
              isCollapsed ? 'justify-center w-full' : 'space-x-2'
            )}
          >
            <Image
              src="/assets/images/couponly_logo.png"
              alt="Couponly Logo"
              width={32}
              height={32}
              className="rounded-lg object-contain flex-shrink-0"
            />
            {!isCollapsed && (
              <span className="text-xl font-bold">
                <span style={{ color: '#FF6825' }}>Coupon</span>
                <span className="text-gray-900">ly</span>
              </span>
            )}
          </div>

          {/* Close button - only show on desktop when expanded */}
          {!isCollapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsCollapsed(true)}
              className="hidden lg:flex h-8 w-8 text-gray-500 hover:text-gray-700 hover:bg-gray-100 flex-shrink-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 py-4">
          <nav className={cn('space-y-2', isCollapsed ? 'px-2' : 'px-3')}>
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link key={item.name} href={item.href}>
                  <Button
                    variant={isActive ? 'default' : 'ghost'}
                    className={cn(
                      'w-full transition-colors flex items-center',
                      isActive
                        ? 'bg-[#FF6825] hover:bg-[#E55A1F] text-white'
                        : 'hover:bg-gray-100',
                      isCollapsed
                        ? 'h-12 w-12 p-0 justify-center'
                        : 'justify-start px-3 h-10'
                    )}
                    onClick={() => setIsMobileOpen(false)}
                  >
                    <item.icon
                      className={cn(
                        'h-4 w-4 flex-shrink-0',
                        isCollapsed ? '' : 'mr-3'
                      )}
                    />
                    {!isCollapsed && (
                      <span className="truncate">{item.name}</span>
                    )}
                  </Button>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        {/* User menu */}
        <div
          className={cn(
            'border-t border-gray-200',
            isCollapsed ? 'p-2' : 'p-3'
          )}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className={cn(
                  'w-full h-auto transition-colors hover:bg-gray-100 flex items-center',
                  isCollapsed
                    ? 'p-2 justify-center h-12 w-12'
                    : 'justify-start p-2'
                )}
              >
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src={userAvatar} alt={userName} />
                  <AvatarFallback className="bg-[#FF6825] text-white">
                    {userName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                {!isCollapsed && (
                  <div className="ml-3 text-left min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {userName}
                    </p>
                    <p className="text-xs text-gray-500 capitalize">
                      {userRole}
                    </p>
                  </div>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <Settings className="mr-2 h-4 w-4" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600 focus:text-red-600 focus:bg-red-50"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>{isLoggingOut ? 'Signing out...' : 'Log out'}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Overlay for mobile */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
    </>
  );
}
