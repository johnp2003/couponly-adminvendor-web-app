'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSignUp, useClerk } from '@clerk/nextjs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Tag,
  Eye,
  EyeOff,
  CheckCircle,
  Upload,
  X,
  FileCheck,
  Building2,
  User,
  Mail,
  Phone,
  Shield,
  FileImage,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import Image from 'next/image';

// Custom Document Upload Component
function DocumentUpload({
  onFileSelect,
  onFileRemove,
  onUploadError,
}: {
  onFileSelect: (file: File) => void;
  onFileRemove: () => void;
  onUploadError: (error: string) => void;
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const validateFile = (file: File): string | null => {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if (!allowedTypes.includes(file.type)) {
      return 'Invalid file type. Please upload PDF, Word document, or image files only.';
    }

    if (file.size > 10 * 1024 * 1024) {
      return 'File size too large. Maximum size is 10MB.';
    }

    return null;
  };

  const handleFileSelect = (file: File) => {
    const validation = validateFile(file);
    if (validation) {
      onUploadError(validation);
      return;
    }

    setSelectedFile(file);
    onFileSelect(file);
    onUploadError(''); // Clear any previous errors
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    onFileRemove();
  };

  return (
    <div className="space-y-4">
      {!selectedFile ? (
        <div
          className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
            isDragOver
              ? 'border-[#FF6825] bg-gradient-to-br from-orange-50 to-orange-100 scale-[1.02]'
              : 'border-gray-300 hover:border-[#FF6825] hover:bg-orange-50/50'
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
        >
          <input
            type="file"
            id="document-upload"
            className="hidden"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={handleFileInputChange}
          />

          <label htmlFor="document-upload" className="cursor-pointer">
            <div className="flex flex-col items-center space-y-4">
              <div className="relative">
                <div className="w-16 h-16 bg-gradient-to-br from-[#FF6825] to-[#E55A1F] rounded-2xl flex items-center justify-center shadow-lg">
                  <Upload className="w-8 h-8 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                  <FileImage className="w-3 h-3 text-white" />
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-lg font-semibold text-gray-900">
                  Select your SSM certificate
                </p>
                <p className="text-sm text-gray-600">
                  Drag and drop your file here, or{' '}
                  <span className="text-[#FF6825] font-medium">browse</span>
                </p>
                <p className="text-xs text-gray-500">
                  PDF, DOC, DOCX, JPG, PNG • Max 10MB
                </p>
              </div>
            </div>
          </label>
        </div>
      ) : (
        <div className="border border-blue-300 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <FileCheck className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-base font-semibold text-blue-900">
                  {selectedFile.name}
                </p>
                <p className="text-sm text-blue-700">
                  ✓ Document selected (will upload on form submission)
                </p>
              </div>
            </div>
            <button
              onClick={removeFile}
              className="w-8 h-8 rounded-full bg-red-100 hover:bg-red-200 flex items-center justify-center text-red-500 hover:text-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Extract the component that uses useSearchParams into a separate component
function RegisterForm() {
  const router = useRouter();
  const { signUp, isLoaded } = useSignUp();
  const { signOut } = useClerk();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [documentUploaded, setDocumentUploaded] = useState(false);
  const [verificationStep, setVerificationStep] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');

  // Initialize Clerk CAPTCHA when component mounts
  useEffect(() => {
    // Add script to initialize Clerk CAPTCHA
    if (isLoaded && signUp) {
      const script = document.createElement('script');
      script.innerHTML = `
        window.onCaptchaLoad = function() {
          if (window.Clerk && document.getElementById('clerk-captcha')) {
            window.Clerk.load();
          }
        }
      `;
      document.body.appendChild(script);
    }
  }, [isLoaded, signUp]);

  const [vendorData, setVendorData] = useState({
    businessName: '',
    contactPerson: '',
    email: '',
    phone: '',
    registrationNumber: '',
    password: '',
    confirmPassword: '',
  });

  const [selectedDocument, setSelectedDocument] = useState<File | null>(null);

  const handleFileSelect = (file: File) => {
    setSelectedDocument(file);
    setDocumentUploaded(true);
    setError(''); // Clear any upload errors
  };

  const handleFileRemove = () => {
    setSelectedDocument(null);
    setDocumentUploaded(false);
  };

  const handleDocumentUploadError = (uploadError: string) => {
    setError(uploadError);
    setDocumentUploaded(false);
  };

  const handleVendorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;

    setIsLoading(true);
    setError('');

    if (vendorData.password !== vendorData.confirmPassword) {
      setError('Passwords do not match');
      setIsLoading(false);
      return;
    }

    if (!selectedDocument) {
      setError('Please select your SSM certificate before submitting');
      setIsLoading(false);
      return;
    }

    try {
      // First, upload the document
      const formData = new FormData();
      formData.append('file', selectedDocument);

      const uploadResponse = await fetch('/api/upload/vendor-document', {
        method: 'POST',
        body: formData,
      });

      const uploadResult = await uploadResponse.json();

      if (!uploadResponse.ok) {
        throw new Error(uploadResult.error || 'Failed to upload document');
      }

      // Then commit the document upload
      const commitResponse = await fetch(
        '/api/upload/vendor-document?action=commit',
        {
          method: 'POST',
          headers: {
            'x-session-id': uploadResult.sessionId,
          },
        }
      );

      const commitResult = await commitResponse.json();

      if (!commitResponse.ok) {
        throw new Error(commitResult.error || 'Failed to save document');
      }

      // Create user in Clerk with access: false by default
      await signUp.create({
        emailAddress: vendorData.email,
        password: vendorData.password,
        unsafeMetadata: {
          role: 'vendor',
          access: false, // Default access denied until approval
          businessName: vendorData.businessName,
          contactPerson: vendorData.contactPerson,
          phone: vendorData.phone,
          registrationNumber: vendorData.registrationNumber,
          status: 'pending',
          documentPath: commitResult.filePath, // Store the actual uploaded file path
        },
      });

      // Prepare sign-up for verification - this is important for Clerk to complete the signup
      await signUp.prepareVerification({
        strategy: 'email_code',
      });

      // Show verification step
      setVerificationStep(true);
      setIsLoading(false);
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(
        err.errors?.[0]?.message ||
          err.message ||
          'Registration failed. Please try again.'
      );
      setIsLoading(false);
    }
  };

  const handleVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;

    setIsLoading(true);
    setError('');

    try {
      // Attempt to complete verification
      const completeSignUp = await signUp.attemptVerification({
        strategy: 'email_code',
        code: verificationCode,
      });

      if (completeSignUp.status === 'complete') {
        // Get the document path from Clerk metadata (it's stored in the signUp metadata, not createdUser)
        const documentPath = signUp.unsafeMetadata?.documentPath as string;

        // Insert vendor data into Supabase (business_address field completely removed)
        const { error: supabaseError } = await supabase.from('vendors').insert({
          id: completeSignUp.createdUserId!,
          business_name: vendorData.businessName,
          contact_person_name: vendorData.contactPerson,
          email: vendorData.email,
          phone_number: vendorData.phone,
          business_registration_number: vendorData.registrationNumber,
          status: 'pending',
          approved: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ssm_document_url: documentPath,
          document_uploaded_at: documentPath ? new Date().toISOString() : null,
        });

        if (supabaseError) {
          console.error('Error inserting vendor data:', supabaseError);
          setError('Registration partially completed. Please contact support.');
        } else {
          // IMPORTANT: Clear the session immediately after successful registration
          // This prevents the user from being automatically logged in
          try {
            // Sign out immediately to clear any session/cookies
            await signOut();
          } catch (signOutError) {
            console.log('Session cleared');
          }

          // Show success message and redirect to landing page after a brief delay
          setSuccess(true);

          setTimeout(() => {
            // Smooth client-side navigation to homepage with success parameter
            router.push('/?registration=success');
          }, 3000);
        }
      }
    } catch (err: any) {
      console.error('Verification error:', err);
      setError(
        err.errors?.[0]?.message || 'Verification failed. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-blue-50 to-white flex items-center justify-center p-4">
        <Card className="w-full max-w-lg shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
          <CardContent className="pt-8 pb-8">
            <div className="text-center space-y-6">
              <div className="relative mx-auto w-20 h-20">
                <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg">
                  <CheckCircle className="w-10 h-10 text-white" />
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center animate-bounce">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
              </div>
              <div className="space-y-3">
                <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  Registration Submitted!
                </h2>
                <p className="text-gray-600 text-lg leading-relaxed">
                  Your vendor registration has been submitted for admin
                  approval. You&apos;ll receive an email notification once
                  approved.
                </p>
              </div>
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                <p className="text-sm text-blue-800 font-medium">
                  ⏱️ Typical approval time: 1-2 business days
                </p>
              </div>
              <div className="space-y-3">
                <p className="text-sm text-gray-500">
                  Redirecting to homepage in a moment...
                </p>
                <div className="flex justify-center">
                  <div className="w-6 h-6 border-2 border-[#FF6825] border-t-transparent rounded-full animate-spin"></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (verificationStep) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-white flex items-center justify-center p-4">
        <Card className="w-full max-w-lg shadow-2xl border-0 bg-white/90 backdrop-blur-sm">
          <CardHeader className="text-center pb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <Mail className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              Verify Your Email
            </CardTitle>
            <CardDescription className="text-base text-gray-600 mt-3">
              We&apos;ve sent a verification code to{' '}
              <span className="font-semibold text-blue-600">
                {vendorData.email}
              </span>
              <br />
              Please enter it below to complete your registration.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVerification} className="space-y-6">
              {error && (
                <Alert
                  variant="destructive"
                  className="border-red-200 bg-red-50"
                >
                  <AlertDescription className="text-red-800">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-3">
                <Label
                  htmlFor="verificationCode"
                  className="text-base font-semibold text-gray-700"
                >
                  Verification Code
                </Label>
                <Input
                  id="verificationCode"
                  placeholder="Enter 6-digit code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  className="text-center text-lg font-mono tracking-widest h-12 border-2 focus:border-blue-500 rounded-xl"
                  maxLength={6}
                  required
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-[#FF6825] to-[#E55A1F] hover:from-[#E55A1F] hover:to-[#D14D19] text-white font-semibold py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verifying...</span>
                  </div>
                ) : (
                  'Verify Email'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-white">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Enhanced Logo */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center space-x-4 mb-4">
              <div className="relative">
                <Image
                  src="/assets/images/couponly_logo.png"
                  alt="Couponly Logo"
                  width={52}
                  height={52}
                  className="rounded-lg object-contain flex-shrink-0"
                />
              </div>
              <div>
                <h1 className="text-4xl font-bold">
                  <span style={{ color: '#FF6825' }}>Coupon</span>
                  <span className="text-gray-900">ly</span>
                </h1>
                <p className="text-sm text-gray-600 font-medium">
                  Vendor Portal
                </p>
              </div>
            </div>
            <div className="max-w-2xl mx-auto">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                Join Our Vendor Network
              </h2>
              <p className="text-gray-600">
                Create your vendor account and start reaching thousands of
                customers with exclusive deals and coupons.
              </p>
            </div>
          </div>

          <Card className="shadow-2xl border-0 bg-white/90 backdrop-blur-sm">
            <CardHeader className="text-center pb-8 bg-gradient-to-r from-gray-50 to-blue-50 rounded-t-lg">
              <CardTitle className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                Vendor Registration
              </CardTitle>
              <CardDescription className="text-base text-gray-600 mt-2">
                Fill out the form below to create your vendor account
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8">
              <form onSubmit={handleVendorSubmit} className="space-y-8">
                {error && (
                  <Alert
                    variant="destructive"
                    className="border-red-200 bg-red-50"
                  >
                    <AlertDescription className="text-red-800">
                      {error}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Clerk CAPTCHA element */}
                <div id="clerk-captcha" className="mt-2"></div>

                {/* Business Information */}
                <div className="space-y-6">
                  <div className="flex items-center space-x-3 pb-3 border-b border-gray-200">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">
                      Business Information
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label
                        htmlFor="businessName"
                        className="text-base font-semibold text-gray-700 flex items-center space-x-2"
                      >
                        <Building2 className="w-4 h-4 text-blue-600" />
                        <span>Business Name</span>
                      </Label>
                      <Input
                        id="businessName"
                        placeholder="Enter your business name"
                        value={vendorData.businessName}
                        onChange={(e) =>
                          setVendorData({
                            ...vendorData,
                            businessName: e.target.value,
                          })
                        }
                        className="h-12 border-2 focus:border-blue-500 rounded-xl"
                        required
                      />
                    </div>
                    <div className="space-y-3">
                      <Label
                        htmlFor="contactPerson"
                        className="text-base font-semibold text-gray-700 flex items-center space-x-2"
                      >
                        <User className="w-4 h-4 text-green-600" />
                        <span>Contact Person</span>
                      </Label>
                      <Input
                        id="contactPerson"
                        placeholder="Enter contact person name"
                        value={vendorData.contactPerson}
                        onChange={(e) =>
                          setVendorData({
                            ...vendorData,
                            contactPerson: e.target.value,
                          })
                        }
                        className="h-12 border-2 focus:border-green-500 rounded-xl"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label
                        htmlFor="email"
                        className="text-base font-semibold text-gray-700 flex items-center space-x-2"
                      >
                        <Mail className="w-4 h-4 text-purple-600" />
                        <span>Business Email</span>
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="business@example.com"
                        value={vendorData.email}
                        onChange={(e) =>
                          setVendorData({
                            ...vendorData,
                            email: e.target.value,
                          })
                        }
                        className="h-12 border-2 focus:border-purple-500 rounded-xl"
                        required
                      />
                    </div>
                    <div className="space-y-3">
                      <Label
                        htmlFor="phone"
                        className="text-base font-semibold text-gray-700 flex items-center space-x-2"
                      >
                        <Phone className="w-4 h-4 text-orange-600" />
                        <span>Phone Number</span>
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+60123456789"
                        value={vendorData.phone}
                        onChange={(e) =>
                          setVendorData({
                            ...vendorData,
                            phone: e.target.value,
                          })
                        }
                        className="h-12 border-2 focus:border-orange-500 rounded-xl"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label
                      htmlFor="registrationNumber"
                      className="text-base font-semibold text-gray-700 flex items-center space-x-2"
                    >
                      <FileImage className="w-4 h-4 text-indigo-600" />
                      <span>SSM Registration Number</span>
                    </Label>
                    <Input
                      id="registrationNumber"
                      placeholder="e.g., 202301234567 (1234567-A)"
                      value={vendorData.registrationNumber}
                      onChange={(e) =>
                        setVendorData({
                          ...vendorData,
                          registrationNumber: e.target.value,
                        })
                      }
                      className="h-12 border-2 focus:border-indigo-500 rounded-xl"
                      required
                    />
                    <p className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg border border-blue-200">
                      💡 Enter your Suruhanjaya Syarikat Malaysia (SSM)
                      registration number
                    </p>
                  </div>
                </div>

                {/* SSM Document Upload */}
                <div className="space-y-6">
                  <div className="flex items-center space-x-3 pb-3 border-b border-gray-200">
                    <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
                      <FileImage className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">
                      Required Document
                    </h3>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-base font-semibold text-gray-700 flex items-center space-x-2 mb-3">
                        <Upload className="w-4 h-4 text-green-600" />
                        <span>SSM Certificate *</span>
                      </Label>
                      <p className="text-sm text-gray-600 mb-4 bg-green-50 p-3 rounded-lg border border-green-200">
                        📄 Upload your Suruhanjaya Syarikat Malaysia (SSM)
                        certificate or business registration document
                      </p>
                    </div>

                    <DocumentUpload
                      onFileSelect={handleFileSelect}
                      onFileRemove={handleFileRemove}
                      onUploadError={handleDocumentUploadError}
                    />

                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
                      <h4 className="text-base font-semibold text-blue-900 mb-3 flex items-center space-x-2">
                        <Shield className="w-4 h-4" />
                        <span>Document Requirements</span>
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-blue-800">
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          <span>Valid SSM certificate required</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          <span>Document must be clear & readable</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          <span>PDF, JPG, PNG, DOC, DOCX</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          <span>Maximum file size: 10MB</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-6">
                  <div className="flex items-center space-x-3 pb-3 border-b border-gray-200">
                    <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-pink-600 rounded-lg flex items-center justify-center">
                      <Shield className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">
                      Account Security
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label
                        htmlFor="password"
                        className="text-base font-semibold text-gray-700 flex items-center space-x-2"
                      >
                        <Shield className="w-4 h-4 text-red-600" />
                        <span>Password</span>
                      </Label>
                      <div className="relative">
                        <Input
                          id="password"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Create a strong password"
                          value={vendorData.password}
                          onChange={(e) =>
                            setVendorData({
                              ...vendorData,
                              password: e.target.value,
                            })
                          }
                          className="h-12 border-2 focus:border-red-500 rounded-xl pr-12"
                          required
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-gray-500" />
                          ) : (
                            <Eye className="h-4 w-4 text-gray-500" />
                          )}
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <Label
                        htmlFor="confirmPassword"
                        className="text-base font-semibold text-gray-700 flex items-center space-x-2"
                      >
                        <Shield className="w-4 h-4 text-pink-600" />
                        <span>Confirm Password</span>
                      </Label>
                      <div className="relative">
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? 'text' : 'password'}
                          placeholder="Confirm your password"
                          value={vendorData.confirmPassword}
                          onChange={(e) =>
                            setVendorData({
                              ...vendorData,
                              confirmPassword: e.target.value,
                            })
                          }
                          className="h-12 border-2 focus:border-pink-500 rounded-xl pr-12"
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
                            <EyeOff className="h-4 w-4 text-gray-500" />
                          ) : (
                            <Eye className="h-4 w-4 text-gray-500" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-6">
                  <h4 className="text-lg font-bold text-amber-900 mb-4 flex items-center space-x-2">
                    <Sparkles className="w-5 h-5" />
                    <span>Registration Process</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        1
                      </div>
                      <div>
                        <p className="font-semibold text-amber-900">
                          Admin Review
                        </p>
                        <p className="text-sm text-amber-800">
                          Your registration will be reviewed by our team
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        2
                      </div>
                      <div>
                        <p className="font-semibold text-amber-900">
                          Email Notification
                        </p>
                        <p className="text-sm text-amber-800">
                          You&apos;ll receive approval notification via email
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        3
                      </div>
                      <div>
                        <p className="font-semibold text-amber-900">
                          Dashboard Access
                        </p>
                        <p className="text-sm text-amber-800">
                          Access your vendor dashboard once approved
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        ⏱️
                      </div>
                      <div>
                        <p className="font-semibold text-amber-900">Timeline</p>
                        <p className="text-sm text-amber-800">
                          Typically takes 1-2 business days
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#FF6825] to-[#E55A1F] hover:from-[#E55A1F] hover:to-[#D14D19] text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 text-lg"
                  disabled={isLoading || !isLoaded || !selectedDocument}
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center space-x-3">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Submitting Registration...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-2">
                      <Sparkles className="w-5 h-5" />
                      <span>Register as Vendor</span>
                    </div>
                  )}
                </Button>
              </form>

              <div className="mt-8 text-center">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-4 bg-white text-gray-500">
                      Already have an account?
                    </span>
                  </div>
                </div>
                <div className="mt-4">
                  <Link
                    href="/login"
                    className="inline-flex items-center space-x-2 text-[#FF6825] hover:text-[#E55A1F] font-semibold transition-colors duration-200"
                  >
                    <span>Sign in to your account</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RegisterForm />
    </Suspense>
  );
}
