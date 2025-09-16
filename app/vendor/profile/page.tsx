'use client';

import { useEffect, useState, useRef } from 'react';
import { useUser } from '@clerk/nextjs';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  User,
  Mail,
  Phone,
  FileText,
  Lock,
  Save,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  getVendorProfile,
  updateVendorProfile,
  type VendorProfile,
} from '@/lib/supabase/vendor-queries';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

function VendorProfileContent() {
  const { user: clerkUser } = useUser();
  const { toast } = useToast();
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [error, setError] = useState('');
  const [vendorProfile, setVendorProfile] = useState<VendorProfile | null>(
    null
  );

  const [profileData, setProfileData] = useState({
    businessName: '',
    contactPerson: '',
    email: '',
    phone: '',
    registrationNumber: '',
  });

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [pendingPasswordUpdate, setPendingPasswordUpdate] = useState<{
    current: string;
    new: string;
  } | null>(null);
  const verificationInputRef = useRef<HTMLInputElement>(null);

  const fetchVendorProfile = async () => {
    if (!clerkUser) return;

    setIsProfileLoading(true);
    try {
      const profile = await getVendorProfile(clerkUser.id);
      if (profile) {
        setVendorProfile(profile);
        setProfileData({
          businessName: profile.business_name || '',
          contactPerson: profile.contact_person_name || '',
          email:
            profile.email || clerkUser.emailAddresses[0]?.emailAddress || '',
          phone: profile.phone_number || '',
          registrationNumber: profile.business_registration_number || '',
        });
      } else {
        // If no profile exists, use Clerk's email as default
        setProfileData({
          businessName: '',
          contactPerson: '',
          email: clerkUser.emailAddresses[0]?.emailAddress || '',
          phone: '',
          registrationNumber: '',
        });
      }
    } catch (error) {
      console.error('Error fetching vendor profile:', error);
      toast({
        title: 'Error',
        description: 'Failed to load profile data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsProfileLoading(false);
    }
  };

  useEffect(() => {
    fetchVendorProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clerkUser]);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clerkUser) return;

    setIsLoading(true);
    setError('');

    try {
      const updatedProfile = await updateVendorProfile(clerkUser.id, {
        business_name: profileData.businessName,
        contact_person_name: profileData.contactPerson,
        phone_number: profileData.phone,
        business_registration_number: profileData.registrationNumber,
        email:
          profileData.email || clerkUser.emailAddresses[0]?.emailAddress || '',
      });

      if (updatedProfile) {
        setVendorProfile(updatedProfile);
        toast({
          title: 'Profile Updated',
          description:
            'Your business information has been successfully updated.',
        });
      } else {
        setError('Failed to update profile. Please try again.');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      setError('Failed to update profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clerkUser) {
      toast({
        title: 'Error',
        description: 'User not authenticated',
        variant: 'destructive',
      });
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast({
        title: 'Error',
        description: 'New passwords do not match',
        variant: 'destructive',
      });
      return;
    }
    if (passwords.newPassword.length < 8) {
      toast({
        title: 'Error',
        description: 'Password must be at least 8 characters long',
        variant: 'destructive',
      });
      return;
    }
    setIsUpdatingPassword(true);
    try {
      await clerkUser.updatePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
        signOutOfOtherSessions: true,
      });
      toast({ title: 'Success', description: 'Password updated successfully' });
      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (error: any) {
      console.error('Password update error:', error);
      // Handle Clerk error codes
      if (error.errors && error.errors.length > 0) {
        const clerkError = error.errors[0];
        switch (clerkError.code) {
          case 'form_password_incorrect':
            toast({
              title: 'Error',
              description: 'Current password is incorrect',
              variant: 'destructive',
            });
            break;
          case 'form_password_pwned':
            toast({
              title: 'Error',
              description:
                'This password has been found in a data breach. Please choose a different password.',
              variant: 'destructive',
            });
            break;
          case 'form_password_validation_failed':
            toast({
              title: 'Error',
              description:
                "Password doesn't meet requirements. Must be at least 8 characters long.",
              variant: 'destructive',
            });
            break;
          case 'verification_required':
            // Start email verification flow
            try {
              if (!clerkUser.primaryEmailAddress) {
                toast({
                  title: 'Error',
                  description:
                    'No primary email address found for verification.',
                  variant: 'destructive',
                });
                break;
              }
              await clerkUser.primaryEmailAddress?.prepareVerification({
                strategy: 'email_code',
              });
              setPendingPasswordUpdate({
                current: passwords.currentPassword,
                new: passwords.newPassword,
              });
              setShowVerificationModal(true);
              setTimeout(() => verificationInputRef.current?.focus(), 100);
              toast({
                title: 'Verification Required',
                description: 'Enter the code sent to your email to continue.',
              });
            } catch (prepErr) {
              toast({
                title: 'Error',
                description:
                  'Failed to start email verification. Please try again.',
                variant: 'destructive',
              });
            }
            break;
          default:
            toast({
              title: 'Error',
              description: clerkError.message || 'Failed to update password',
              variant: 'destructive',
            });
        }
      } else if (error.message?.includes('verification')) {
        // Fallback for generic verification error
        try {
          if (!clerkUser.primaryEmailAddress) {
            toast({
              title: 'Error',
              description: 'No primary email address found for verification.',
              variant: 'destructive',
            });
            return;
          }
          await clerkUser.primaryEmailAddress?.prepareVerification({
            strategy: 'email_code',
          });
          setPendingPasswordUpdate({
            current: passwords.currentPassword,
            new: passwords.newPassword,
          });
          setShowVerificationModal(true);
          setTimeout(() => verificationInputRef.current?.focus(), 100);
          toast({
            title: 'Verification Required',
            description: 'Enter the code sent to your email to continue.',
          });
        } catch (prepErr) {
          toast({
            title: 'Error',
            description:
              'Failed to start email verification. Please try again.',
            variant: 'destructive',
          });
        }
      } else {
        toast({
          title: 'Error',
          description: 'Failed to update password. Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!clerkUser || !pendingPasswordUpdate) return;
    if (!clerkUser.primaryEmailAddress) {
      toast({
        title: 'Error',
        description: 'No primary email address found for verification.',
        variant: 'destructive',
      });
      return;
    }
    setVerifying(true);
    try {
      await clerkUser.primaryEmailAddress?.attemptVerification({
        code: verificationCode,
      });
      // Retry password update
      await clerkUser.updatePassword({
        currentPassword: pendingPasswordUpdate.current,
        newPassword: pendingPasswordUpdate.new,
        signOutOfOtherSessions: true,
      });
      toast({
        title: 'Success',
        description: 'Password updated successfully after verification.',
      });
      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setShowVerificationModal(false);
      setVerificationCode('');
      setPendingPasswordUpdate(null);
    } catch (err: any) {
      toast({
        title: 'Error',
        description:
          err.errors?.[0]?.message || err.message || 'Verification failed',
        variant: 'destructive',
      });
    } finally {
      setVerifying(false);
    }
  };

  if (!clerkUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex items-center space-x-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div>
              <Skeleton className="h-8 w-56 mb-2" />
              <Skeleton className="h-4 w-72" />
            </div>
          </div>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-4 w-72" />
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  </div>
                ))}
                <div className="flex justify-end pt-6 border-t">
                  <Skeleton className="h-10 w-36" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Create user object for MainLayout compatibility
  const user = {
    id: clerkUser.id,
    name: profileData.businessName || clerkUser.firstName || 'Vendor',
    email: clerkUser.emailAddresses[0]?.emailAddress || '',
    role: 'vendor' as const,
    avatar: clerkUser.imageUrl || '',
  };

  return (
    <MainLayout user={user}>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Avatar className="w-16 h-16">
            <AvatarImage src={user.avatar} alt={user.name} />
            <AvatarFallback className="bg-[#FF6825] text-white text-xl">
              {user.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{user.name}</h1>
            <p className="text-gray-600">
              Manage your account settings and preferences
            </p>
            {vendorProfile && (
              <div className="mt-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    vendorProfile.approved
                      ? 'bg-green-100 text-green-800'
                      : vendorProfile.status === 'rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {vendorProfile.approved ? 'Approved' : vendorProfile.status}
                </span>
              </div>
            )}
          </div>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="profile">Business Profile</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="w-5 h-5 mr-2" />
                  Business Information
                </CardTitle>
                <CardDescription>
                  Update your business details and contact information
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isProfileLoading ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                      <div className="space-y-2">
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                      <div className="space-y-2">
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-60" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="flex justify-end pt-6 border-t">
                      <Skeleton className="h-10 w-36" />
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleProfileUpdate} className="space-y-6">
                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="businessName">Business Name</Label>
                        <Input
                          id="businessName"
                          value={profileData.businessName}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              businessName: e.target.value,
                            })
                          }
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="contactPerson">Contact Person</Label>
                        <Input
                          id="contactPerson"
                          value={profileData.contactPerson}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              contactPerson: e.target.value,
                            })
                          }
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="email">
                          <Mail className="w-4 h-4 inline mr-2" />
                          Email Address
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          value={profileData.email}
                          disabled
                          className="bg-gray-50 text-gray-500"
                          title="Email cannot be changed here. Please update it in your account settings."
                        />
                        <p className="text-xs text-gray-500">
                          Email is managed by your account settings and cannot
                          be changed here.
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="phone">
                          <Phone className="w-4 h-4 inline mr-2" />
                          Phone Number
                        </Label>
                        <Input
                          id="phone"
                          type="tel"
                          value={profileData.phone}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              phone: e.target.value,
                            })
                          }
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="registrationNumber">
                        <FileText className="w-4 h-4 inline mr-2" />
                        Business Registration Number
                      </Label>
                      <Input
                        id="registrationNumber"
                        value={profileData.registrationNumber}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            registrationNumber: e.target.value,
                          })
                        }
                        placeholder="e.g., 202301234567 (1234567-A)"
                      />
                    </div>

                    <div className="flex justify-end pt-6 border-t">
                      <Button
                        type="submit"
                        className="bg-[#FF6825] hover:bg-[#E55A1F]"
                        disabled={isLoading}
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {isLoading ? 'Saving...' : 'Save Changes'}
                      </Button>
                    </div>
                  </form>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Lock className="w-5 h-5 mr-2" />
                  Password & Security
                </CardTitle>
                <CardDescription>
                  Change your password and manage security settings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordUpdate} className="space-y-6">
                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={passwords.currentPassword}
                        onChange={(e) =>
                          setPasswords({
                            ...passwords,
                            currentPassword: e.target.value,
                          })
                        }
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() =>
                          setShowCurrentPassword(!showCurrentPassword)
                        }
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="newPassword">New Password</Label>
                      <div className="relative">
                        <Input
                          id="newPassword"
                          type={showNewPassword ? 'text' : 'password'}
                          value={passwords.newPassword}
                          onChange={(e) =>
                            setPasswords({
                              ...passwords,
                              newPassword: e.target.value,
                            })
                          }
                          required
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                        >
                          {showNewPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">
                        Confirm New Password
                      </Label>
                      <div className="relative">
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={passwords.confirmPassword}
                          onChange={(e) =>
                            setPasswords({
                              ...passwords,
                              confirmPassword: e.target.value,
                            })
                          }
                          required
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 mb-2">
                      Password Requirements
                    </h4>
                    <ul className="text-sm text-blue-700 space-y-1">
                      <li>• At least 8 characters long</li>
                      <li>• Include uppercase and lowercase letters</li>
                      <li>• Include at least one number</li>
                      <li>• Include at least one special character</li>
                    </ul>
                  </div>

                  <div className="flex justify-end pt-6 border-t">
                    <Button
                      type="submit"
                      className="bg-[#FF6825] hover:bg-[#E55A1F]"
                      disabled={isUpdatingPassword}
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog
        open={showVerificationModal}
        onOpenChange={setShowVerificationModal}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Email Verification Required</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-gray-700">
              Enter the 6-digit code sent to your email address to continue.
            </p>
            <Input
              ref={verificationInputRef}
              type="text"
              maxLength={6}
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              placeholder="Enter code"
              autoFocus
              disabled={verifying}
            />
          </div>
          <DialogFooter>
            <Button
              onClick={handleVerifyCode}
              disabled={verifying || verificationCode.length !== 6}
            >
              {verifying ? 'Verifying...' : 'Verify'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setShowVerificationModal(false)}
              disabled={verifying}
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute requiredRole="vendor">
      <VendorProfileContent />
    </ProtectedRoute>
  );
}
