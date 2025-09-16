// Mock data for Couponly platform
export interface User {
  id: string;
  email: string;
  role: 'vendor' | 'admin';
  name: string;
  avatar?: string;
}

export interface Vendor {
  id: string;
  businessName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  registrationNumber: string;
  status: 'pending' | 'approved' | 'rejected';
  registrationDate: string;
  approvedDate?: string;
  rejectionReason?: string;
  documents?: {
    ssmCertificate?: string;
  };
}

export interface Coupon {
  id: string;
  vendorId: string;
  vendorName: string;
  title: string;
  code: string;
  description: string;
  termsConditions: string;
  category: string;
  expiryDate: string;
  status: 'active' | 'inactive' | 'pending' | 'flagged';
  views: number;
  saves: number;
  createdDate: string;
  image?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
  type: 'vendor' | 'coupon' | 'admin';
}

// Mock Users
export const mockUsers: User[] = [
  {
    id: '1',
    email: 'vendor@example.com',
    role: 'vendor',
    name: 'John Smith',
    avatar: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=100&h=100&fit=crop'
  },
  {
    id: '2',
    email: 'admin@example.com',
    role: 'admin',
    name: 'Admin User',
    avatar: 'https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=100&h=100&fit=crop'
  }
];

// Mock Vendors
export const mockVendors: Vendor[] = [
  {
    id: '1',
    businessName: 'TechWorld Electronics',
    contactPerson: 'John Smith',
    email: 'vendor@example.com',
    phone: '+60123456789',
    address: 'Jalan Bukit Bintang, Kuala Lumpur, Malaysia',
    registrationNumber: '202301234567 (1234567-A)',
    status: 'approved',
    registrationDate: '2024-01-15',
    approvedDate: '2024-01-16',
    documents: {
      ssmCertificate: 'https://images.pexels.com/photos/6801648/pexels-photo-6801648.jpeg?auto=compress&cs=tinysrgb&w=800'
    }
  },
  {
    id: '2',
    businessName: 'Fashion Hub Sdn Bhd',
    contactPerson: 'Sarah Johnson',
    email: 'sarah@fashionhub.com',
    phone: '+60123456791',
    address: 'Petaling Jaya, Selangor, Malaysia',
    registrationNumber: '202301234568 (1234568-B)',
    status: 'pending',
    registrationDate: '2024-01-20',
    documents: {
      ssmCertificate: 'https://images.pexels.com/photos/6801648/pexels-photo-6801648.jpeg?auto=compress&cs=tinysrgb&w=800'
    }
  },
  {
    id: '3',
    businessName: 'Food Paradise Restaurant',
    contactPerson: 'Mike Chen',
    email: 'mike@foodparadise.com',
    phone: '+60123456792',
    address: 'George Town, Penang, Malaysia',
    registrationNumber: '202301234569 (1234569-C)',
    status: 'approved',
    registrationDate: '2024-01-10',
    approvedDate: '2024-01-11',
    documents: {
      ssmCertificate: 'https://images.pexels.com/photos/6801648/pexels-photo-6801648.jpeg?auto=compress&cs=tinysrgb&w=800'
    }
  },
  {
    id: '4',
    businessName: 'Sports Gear Pro',
    contactPerson: 'Lisa Wong',
    email: 'lisa@sportsgear.com',
    phone: '+60123456793',
    address: 'Johor Bahru, Johor, Malaysia',
    registrationNumber: '202301234570 (1234570-D)',
    status: 'rejected',
    registrationDate: '2024-01-18',
    rejectionReason: 'SSM certificate is not clear and readable. Please upload a clearer document.',
    documents: {
      ssmCertificate: 'https://images.pexels.com/photos/6801648/pexels-photo-6801648.jpeg?auto=compress&cs=tinysrgb&w=800'
    }
  }
];

// Mock Coupons
export const mockCoupons: Coupon[] = [
  {
    id: '1',
    vendorId: '1',
    vendorName: 'TechWorld Electronics',
    title: '25% Off All Smartphones',
    code: 'TECH25',
    description: 'Get 25% off on all smartphone purchases. Latest models included!',
    termsConditions: 'Valid until expiry date. Cannot be combined with other offers. Minimum purchase RM200.',
    category: 'Electronics',
    expiryDate: '2024-03-31',
    status: 'active',
    views: 1250,
    saves: 89,
    createdDate: '2024-01-16',
    image: 'https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?auto=compress&cs=tinysrgb&w=400'
  },
  {
    id: '2',
    vendorId: '1',
    vendorName: 'TechWorld Electronics',
    title: 'Free Shipping on Laptops',
    code: 'FREESHIP',
    description: 'Free shipping on all laptop orders above RM500',
    termsConditions: 'Valid for orders above RM500. Standard shipping only.',
    category: 'Electronics',
    expiryDate: '2024-02-29',
    status: 'active',
    views: 890,
    saves: 45,
    createdDate: '2024-01-18',
    image: 'https://images.pexels.com/photos/205421/pexels-photo-205421.jpeg?auto=compress&cs=tinysrgb&w=400'
  },
  {
    id: '3',
    vendorId: '3',
    vendorName: 'Food Paradise Restaurant',
    title: 'Buy 1 Get 1 Free Pizza',
    code: 'PIZZA2FOR1',
    description: 'Buy any large pizza and get another one absolutely free!',
    termsConditions: 'Valid for dine-in and takeaway. Not valid with delivery.',
    category: 'Food & Dining',
    expiryDate: '2024-02-15',
    status: 'flagged',
    views: 2100,
    saves: 156,
    createdDate: '2024-01-12',
    image: 'https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg?auto=compress&cs=tinysrgb&w=400'
  },
  {
    id: '4',
    vendorId: '1',
    vendorName: 'TechWorld Electronics',
    title: '15% Off Headphones',
    code: 'AUDIO15',
    description: '15% discount on all headphones and audio accessories',
    termsConditions: 'Valid on selected items only. While stocks last.',
    category: 'Electronics',
    expiryDate: '2024-01-25',
    status: 'inactive',
    views: 567,
    saves: 23,
    createdDate: '2024-01-05',
    image: 'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=400'
  }
];

// Mock Audit Logs
export const mockAuditLogs: AuditLog[] = [
  {
    id: '1',
    userId: '2',
    userName: 'Admin User',
    action: 'Approved Vendor Registration',
    details: 'Approved registration for TechWorld Electronics',
    timestamp: '2024-01-16T10:30:00Z',
    type: 'vendor'
  },
  {
    id: '2',
    userId: '1',
    userName: 'John Smith',
    action: 'Created Coupon',
    details: 'Created coupon: 25% Off All Smartphones',
    timestamp: '2024-01-16T14:15:00Z',
    type: 'coupon'
  },
  {
    id: '3',
    userId: '2',
    userName: 'Admin User',
    action: 'Flagged Coupon',
    details: 'Flagged coupon: Buy 1 Get 1 Free Pizza for review',
    timestamp: '2024-01-20T09:45:00Z',
    type: 'coupon'
  },
  {
    id: '4',
    userId: '2',
    userName: 'Admin User',
    action: 'Rejected Vendor Registration',
    details: 'Rejected registration for Sports Gear Pro - SSM certificate not clear',
    timestamp: '2024-01-18T16:20:00Z',
    type: 'vendor'
  }
];

// Helper functions
export const getVendorById = (id: string) => mockVendors.find(v => v.id === id);
export const getCouponsByVendorId = (vendorId: string) => mockCoupons.filter(c => c.vendorId === vendorId);
export const getPendingVendors = () => mockVendors.filter(v => v.status === 'pending');
export const getActiveVendors = () => mockVendors.filter(v => v.status === 'approved');
export const getFlaggedCoupons = () => mockCoupons.filter(c => c.status === 'flagged');
export const getActiveCoupons = () => mockCoupons.filter(c => c.status === 'active');

// Dashboard metrics
export const getVendorMetrics = (vendorId: string) => {
  const vendorCoupons = getCouponsByVendorId(vendorId);
  const activeCoupons = vendorCoupons.filter(c => c.status === 'active').length;
  const expiringCoupons = vendorCoupons.filter(c => {
    const expiryDate = new Date(c.expiryDate);
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    return expiryDate <= sevenDaysFromNow && c.status === 'active';
  }).length;
  const totalViews = vendorCoupons.reduce((sum, c) => sum + c.views, 0);
  const totalSaves = vendorCoupons.reduce((sum, c) => sum + c.saves, 0);
  
  return { activeCoupons, expiringCoupons, totalViews, totalSaves };
};

export const getAdminMetrics = () => {
  const pendingVendors = getPendingVendors().length;
  const activeVendors = getActiveVendors().length;
  const activeCoupons = getActiveCoupons().length;
  const flaggedCoupons = getFlaggedCoupons().length;
  
  return { pendingVendors, activeVendors, activeCoupons, flaggedCoupons };
};