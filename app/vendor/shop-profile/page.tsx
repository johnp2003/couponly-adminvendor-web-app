'use client';

import { useEffect, useState, useRef } from 'react';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { GoogleMap, LoadScript, Marker, Autocomplete } from '@react-google-maps/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Building,
  MapPin,
  Clock,
  Camera,
  ArrowLeft,
  Save,
  CheckCircle,
  AlertCircle,
  Image as ImageIcon,
  Upload,
  Phone,
  Mail,
  Globe,
  Plus,
  Trash2,
  Info,
  Settings,
  CalendarClock,
  Images,
  Star
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { MainLayout } from '@/components/layout/main-layout';
import { Skeleton } from '@/components/ui/skeleton';

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAP_API_KEY! || '';

const mapContainerStyle = {
  width: '100%',
  height: '300px'
};

const defaultCenter = {
  lat: 3.139,
  lng: 101.687
}; // Kuala Lumpur, Malaysia

const businessCategories = [
  'Food & Drink',
  'Fashion',
  'Tech',
  'Beauty',
  'Home & Living',
  'Travel',
  'E-commerce',
];

const daysOfWeek = [
  'Monday',
  'Tuesday', 
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
];

interface BusinessHour {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

interface ShopLocation {
  lat: number;
  lng: number;
  placeId?: string;
  streetNumber?: string;
  route?: string;
  sublocality?: string;
  locality?: string;
  administrativeAreaLevel1?: string;
  administrativeAreaLevel2?: string;
  country?: string;
  countryCode?: string;
  postalCode?: string;
  formattedAddress: string;
  addressComponents?: google.maps.GeocoderAddressComponent[];
  locationTypes?: string[];
  geometry?: {
    bounds?: google.maps.LatLngBounds;
    locationType?: string;
    viewport?: google.maps.LatLngBounds;
  };
}

interface User {
  id: string;
  name?: string;
  email?: string;
  role?: string;
  avatar?: string;
}

function ShopProfileContent({ user }: { user: any }) {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingShop, setIsLoadingShop] = useState(true);
  const [error, setError] = useState('');
  const [hasExistingShop, setHasExistingShop] = useState(false);
  const [existingShopId, setExistingShopId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('basic');
  
  // Map related states
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<ShopLocation | null>(null);
  const autocompleteRef = useRef<HTMLInputElement>(null);

  // Form data
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    phoneNumber: '',
    email: '',
    websiteUrl: ''
  });

  // Business hours
  const [businessHours, setBusinessHours] = useState<Record<string, BusinessHour>>(() => {
    const hours: Record<string, BusinessHour> = {};
    daysOfWeek.forEach(day => {
      hours[day] = {
        isOpen: true,
        openTime: '09:00',
        closeTime: '18:00'
      };
    });
    return hours;
  });

  // Image states
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>('');
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);

  // Create user object for MainLayout compatibility
  const mainLayoutUser = {
    id: user.id,
    name: user.firstName && user.lastName 
      ? `${user.firstName} ${user.lastName}` 
      : user.firstName || user.lastName || user.emailAddresses[0]?.emailAddress.split('@')[0] || 'Vendor',
    email: user.emailAddresses[0]?.emailAddress || '',
    role: 'vendor' as const,
    avatar: user.imageUrl || ''
  };

  // Check for existing shop data
  useEffect(() => {
    const fetchShopData = async () => {
      if (!user) return;
      
      setIsLoadingShop(true);
      try {
        // Check if vendor has existing shop
        const response = await fetch(`/api/vendor/shop?vendorId=${user.id}`);
        if (response.ok) {
          const shopData = await response.json();
          if (shopData) {
            setHasExistingShop(true);
            setExistingShopId(shopData.id);
            // Populate form with existing data
            setFormData({
              name: shopData.name || '',
              description: shopData.description || '',
              category: shopData.category || '',
              phoneNumber: shopData.phone_number || '',
              email: shopData.email || '',
              websiteUrl: shopData.website_url || ''
            });
            
            if (shopData.latitude && shopData.longitude) {
              setSelectedLocation({
                lat: parseFloat(shopData.latitude),
                lng: parseFloat(shopData.longitude),
                formattedAddress: shopData.formatted_address || '',
                streetNumber: shopData.street_number,
                route: shopData.route,
                locality: shopData.locality,
                administrativeAreaLevel1: shopData.administrative_area_level_1,
                administrativeAreaLevel2: shopData.administrative_area_level_2,
                country: shopData.country,
                postalCode: shopData.postal_code,
                addressComponents: [],
                locationTypes: []
              });
            }

            if (shopData.business_hours) {
              setBusinessHours(shopData.business_hours);
            }

            // Set image previews
            if (shopData.logo_url) setLogoPreview(shopData.logo_url);
            if (shopData.cover_image_url) setCoverPreview(shopData.cover_image_url);
            if (shopData.gallery_images) {
              setGalleryPreviews(Array.isArray(shopData.gallery_images) ? shopData.gallery_images : []);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching shop data:', error);
      } finally {
        setIsLoadingShop(false);
      }
    };

    fetchShopData();
  }, [user]);

  // Enhanced place selection with better geocoding
  const onPlaceChanged = () => {
    if (autocomplete) {
      const place = autocomplete.getPlace();
      if (place.geometry?.location) {
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        
        const location: ShopLocation = {
          lat,
          lng,
          placeId: place.place_id,
          formattedAddress: place.formatted_address || '',
          addressComponents: place.address_components || [],
          locationTypes: place.types || [],
          geometry: {
            bounds: (place.geometry as any).bounds || undefined,
            locationType: (place.geometry as any).location_type || undefined,
            viewport: (place.geometry as any).viewport || undefined
          }
        };

        // Enhanced address component parsing
        place.address_components?.forEach(component => {
          const types = component.types;
          const longName = component.long_name;
          const shortName = component.short_name;

          if (types.includes('street_number')) {
            location.streetNumber = longName;
          } else if (types.includes('route')) {
            location.route = longName;
          } else if (types.includes('sublocality') || types.includes('sublocality_level_1')) {
            location.sublocality = longName;
          } else if (types.includes('locality')) {
            location.locality = longName;
          } else if (types.includes('administrative_area_level_1')) {
            location.administrativeAreaLevel1 = longName;
          } else if (types.includes('administrative_area_level_2')) {
            location.administrativeAreaLevel2 = longName;
          } else if (types.includes('country')) {
            location.country = longName;
            location.countryCode = shortName;
          } else if (types.includes('postal_code')) {
            location.postalCode = longName;
          }
        });

        setSelectedLocation(location);
        
        if (map) {
          map.setCenter({ lat, lng });
          map.setZoom(16);
        }

        // Show success toast with location details
        toast({
          title: "Location Selected",
          description: `${location.formattedAddress}`,
        });
      }
    }
  };

  // Enhanced map click with reverse geocoding
  const onMapClick = async (event: google.maps.MapMouseEvent) => {
    if (event.latLng) {
      const lat = event.latLng.lat();
      const lng = event.latLng.lng();
      
      try {
        // Show loading state
        toast({
          title: "Getting address...",
          description: "Please wait while we fetch the address details.",
        });

        // Enhanced reverse geocoding with more options
        const geocoder = new google.maps.Geocoder();
        const response = await new Promise<google.maps.GeocoderResponse>((resolve, reject) => {
          geocoder.geocode(
            { 
              location: { lat, lng },
              language: 'en',
              region: 'MY' // Malaysia region bias
            }, 
            (results, status) => {
              if (status === 'OK' && results) {
                resolve({ results } as google.maps.GeocoderResponse);
              } else {
                reject(new Error(`Geocoding failed: ${status}`));
              }
            }
          );
        });

        if (response.results && response.results[0]) {
          const result = response.results[0];
          const location: ShopLocation = {
            lat,
            lng,
            placeId: result.place_id,
            formattedAddress: result.formatted_address,
            addressComponents: result.address_components || [],
            locationTypes: result.types || [],
            geometry: {
              bounds: result.geometry.bounds || undefined,
              locationType: result.geometry.location_type || undefined,
              viewport: result.geometry.viewport || undefined
            }
          };

          // Enhanced address component parsing
          result.address_components?.forEach(component => {
            const types = component.types;
            const longName = component.long_name;
            const shortName = component.short_name;

            if (types.includes('street_number')) {
              location.streetNumber = longName;
            } else if (types.includes('route')) {
              location.route = longName;
            } else if (types.includes('sublocality') || types.includes('sublocality_level_1')) {
              location.sublocality = longName;
            } else if (types.includes('locality')) {
              location.locality = longName;
            } else if (types.includes('administrative_area_level_1')) {
              location.administrativeAreaLevel1 = longName;
            } else if (types.includes('administrative_area_level_2')) {
              location.administrativeAreaLevel2 = longName;
            } else if (types.includes('country')) {
              location.country = longName;
              location.countryCode = shortName;
            } else if (types.includes('postal_code')) {
              location.postalCode = longName;
            }
          });

          setSelectedLocation(location);
          
          if (autocompleteRef.current) {
            autocompleteRef.current.value = location.formattedAddress;
          }

          toast({
            title: "Address Found",
            description: location.formattedAddress,
          });
        }
      } catch (error) {
        console.error('Reverse geocoding error:', error);
        toast({
          title: "Address Error",
          description: "Could not get address for this location. Please try again.",
          variant: "destructive"
        });
      }
    }
  };

  // New function to manually search for an address
  const searchAddress = async (query: string) => {
    if (!query.trim()) return;

    try {
      const geocoder = new google.maps.Geocoder();
      const response = await new Promise<google.maps.GeocoderResponse>((resolve, reject) => {
        geocoder.geocode(
          {
            address: query,
            region: 'MY', // Malaysia bias
            language: 'en'
          },
          (results, status) => {
            if (status === 'OK' && results) {
              resolve({ results } as google.maps.GeocoderResponse);
            } else {
              reject(new Error(`Geocoding failed: ${status}`));
            }
          }
        );
      });

      if (response.results && response.results[0]) {
        const result = response.results[0];
        const lat = result.geometry.location.lat();
        const lng = result.geometry.location.lng();

        const location: ShopLocation = {
          lat,
          lng,
          placeId: result.place_id,
          formattedAddress: result.formatted_address,
          addressComponents: result.address_components || [],
          locationTypes: result.types || [],
          geometry: {
            bounds: result.geometry.bounds || undefined,
            locationType: result.geometry.location_type || undefined,
            viewport: result.geometry.viewport || undefined
          }
        };

        // Parse address components
        result.address_components?.forEach(component => {
          const types = component.types;
          const longName = component.long_name;
          const shortName = component.short_name;

          if (types.includes('street_number')) {
            location.streetNumber = longName;
          } else if (types.includes('route')) {
            location.route = longName;
          } else if (types.includes('sublocality') || types.includes('sublocality_level_1')) {
            location.sublocality = longName;
          } else if (types.includes('locality')) {
            location.locality = longName;
          } else if (types.includes('administrative_area_level_1')) {
            location.administrativeAreaLevel1 = longName;
          } else if (types.includes('administrative_area_level_2')) {
            location.administrativeAreaLevel2 = longName;
          } else if (types.includes('country')) {
            location.country = longName;
            location.countryCode = shortName;
          } else if (types.includes('postal_code')) {
            location.postalCode = longName;
          }
        });

        setSelectedLocation(location);

        if (map) {
          map.setCenter({ lat, lng });
          map.setZoom(16);
        }

        if (autocompleteRef.current) {
          autocompleteRef.current.value = location.formattedAddress;
        }

        toast({
          title: "Location Found",
          description: location.formattedAddress,
        });
      }
    } catch (error) {
      console.error('Address search error:', error);
      toast({
        title: "Search Error",
        description: "Could not find the address. Please try a different search term.",
        variant: "destructive"
      });
    }
  };

  // Handle image uploads
  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onload = (e) => setLogoPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleCoverUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setCoverFile(file);
      const reader = new FileReader();
      reader.onload = (e) => setCoverPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleGalleryUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length + galleryFiles.length > 5) {
      toast({
        title: "Too many images",
        description: "You can upload maximum 5 gallery images.",
        variant: "destructive"
      });
      return;
    }

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        setGalleryPreviews(prev => [...prev, e.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
    
    setGalleryFiles(prev => [...prev, ...files]);
  };

  const removeGalleryImage = (index: number) => {
    setGalleryFiles(prev => prev.filter((_, i) => i !== index));
    setGalleryPreviews(prev => prev.filter((_, i) => i !== index));
  };

  // Upload image to Supabase storage
  const uploadImage = async (file: File, path: string): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('path', path);
    
    const response = await fetch('/api/upload/shop-image', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error('Failed to upload image');
    }

    const result = await response.json();
    return result.url;
  };

  // Handle business hours change
  const updateBusinessHours = (day: string, field: keyof BusinessHour, value: boolean | string) => {
    setBusinessHours(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Validation
      if (!formData.name.trim()) {
        throw new Error('Shop name is required');
      }
      
      if (!formData.category) {
        throw new Error('Please select a category');
      }

      if (!selectedLocation) {
        throw new Error('Please select a location on the map');
      }

      // Upload images if any
      setUploadingImages(true);
      let logoUrl = logoPreview;
      let coverUrl = coverPreview;
      let galleryUrls = galleryPreviews.filter(url => !url.startsWith('data:'));

      if (logoFile) {
        logoUrl = await uploadImage(logoFile, `shops/${user?.id}/logo/${Date.now()}_${logoFile.name}`);
      }

      if (coverFile) {
        coverUrl = await uploadImage(coverFile, `shops/${user?.id}/cover/${Date.now()}_${coverFile.name}`);
      }

      if (galleryFiles.length > 0) {
        const uploadPromises = galleryFiles.map((file, index) => 
          uploadImage(file, `shops/${user?.id}/gallery/${Date.now()}_${index}_${file.name}`)
        );
        const newGalleryUrls = await Promise.all(uploadPromises);
        galleryUrls = [...galleryUrls, ...newGalleryUrls];
      }

      setUploadingImages(false);

      // Prepare shop data with location information (only existing database fields)
      const shopData = {
        vendorId: user?.id,
        name: formData.name.trim(),
        description: formData.description.trim(),
        category: formData.category,
        latitude: selectedLocation.lat,
        longitude: selectedLocation.lng,
        streetNumber: selectedLocation.streetNumber,
        route: selectedLocation.route,
        locality: selectedLocation.locality,
        administrativeAreaLevel1: selectedLocation.administrativeAreaLevel1,
        administrativeAreaLevel2: selectedLocation.administrativeAreaLevel2,
        country: selectedLocation.country,
        postalCode: selectedLocation.postalCode,
        formattedAddress: selectedLocation.formattedAddress,
        phoneNumber: formData.phoneNumber,
        email: formData.email,
        websiteUrl: formData.websiteUrl,
        businessHours,
        logoUrl,
        coverImageUrl: coverUrl,
        galleryImages: galleryUrls
      };

      // Submit to API
      const url = hasExistingShop ? `/api/vendor/shop/${existingShopId}` : '/api/vendor/shop';
      const method = hasExistingShop ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shopData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save shop profile');
      }

      toast({
        title: hasExistingShop ? "Shop Updated!" : "Shop Created!",
        description: hasExistingShop 
          ? "Your shop profile has been successfully updated." 
          : "Your shop profile has been created and is now active. You can start creating coupons!",
      });

      // Redirect to manage coupons or dashboard
      router.push('/vendor/dashboard');

    } catch (error: any) {
      setError(error.message);
      setUploadingImages(false);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoadingShop) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <div className="bg-white border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between h-16">
                <div className="flex items-center space-x-4">
                  <Skeleton className="h-8 w-24" />
                  <div className="h-6 border-l border-gray-300" />
                  <div>
                    <Skeleton className="h-5 w-40 mb-2" />
                    <Skeleton className="h-4 w-56" />
                  </div>
                </div>
                <Skeleton className="h-6 w-24" />
              </div>
            </div>
          </div>

          <div className="flex gap-6">
            <div className="w-64 flex-shrink-0">
              <Card>
                <CardHeader className="pb-3">
                  <Skeleton className="h-5 w-32" />
                </CardHeader>
                <CardContent className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </CardContent>
              </Card>
              <Card className="mt-4">
                <CardHeader className="pb-3">
                  <Skeleton className="h-5 w-32" />
                </CardHeader>
                <CardContent className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </CardContent>
              </Card>
            </div>

            <div className="flex-1 space-y-6">
              <Card>
                <CardHeader>
                  <Skeleton className="h-6 w-40" />
                </CardHeader>
                <CardContent className="space-y-6">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-1/2" />
                  <div className="space-y-4">
                    <Skeleton className="h-6 w-40" />
                    <Skeleton className="h-[300px] w-full" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <MainLayout user={mainLayoutUser}>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push('/vendor/dashboard')}
                  className="flex items-center space-x-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Dashboard</span>
                </Button>
                <div className="h-6 border-l border-gray-300" />
                <div>
                  <h1 className="text-xl font-semibold text-gray-900">Shop Profile</h1>
                  <p className="text-sm text-gray-500">
                    {hasExistingShop ? 'Update your shop information' : 'Set up your shop profile'}
                  </p>
                </div>
              </div>
              <Badge variant={hasExistingShop ? "default" : "secondary"}>
                {hasExistingShop ? "Profile Active" : "Setup Required"}
              </Badge>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex gap-6">
            {/* Sidebar Navigation */}
            <div className="w-64 flex-shrink-0">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Profile Setup</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1">
                  <button
                    onClick={() => setActiveTab('basic')}
                    className={cn(
                      "w-full flex items-center space-x-3 px-3 py-2 rounded-md text-left transition-colors",
                      activeTab === 'basic' 
                        ? "bg-blue-50 text-blue-700 border-l-4 border-blue-700" 
                        : "text-gray-600 hover:bg-gray-50"
                    )}
                  >
                    <Building className="w-4 h-4" />
                    <span className="text-sm font-medium">Basic Information</span>
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('location')}
                    className={cn(
                      "w-full flex items-center space-x-3 px-3 py-2 rounded-md text-left transition-colors",
                      activeTab === 'location' 
                        ? "bg-blue-50 text-blue-700 border-l-4 border-blue-700" 
                        : "text-gray-600 hover:bg-gray-50"
                    )}
                  >
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm font-medium">Location & Address</span>
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('images')}
                    className={cn(
                      "w-full flex items-center space-x-3 px-3 py-2 rounded-md text-left transition-colors",
                      activeTab === 'images' 
                        ? "bg-blue-50 text-blue-700 border-l-4 border-blue-700" 
                        : "text-gray-600 hover:bg-gray-50"
                    )}
                  >
                    <Images className="w-4 h-4" />
                    <span className="text-sm font-medium">Images & Gallery</span>
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('hours')}
                    className={cn(
                      "w-full flex items-center space-x-3 px-3 py-2 rounded-md text-left transition-colors",
                      activeTab === 'hours' 
                        ? "bg-blue-50 text-blue-700 border-l-4 border-blue-700" 
                        : "text-gray-600 hover:bg-gray-50"
                    )}
                  >
                    <CalendarClock className="w-4 h-4" />
                    <span className="text-sm font-medium">Business Hours</span>
                  </button>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card className="mt-4">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => router.push('/vendor/create-coupon')}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Coupon
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => router.push('/vendor/coupons')}
                  >
                    <Star className="w-4 h-4 mr-2" />
                    View Coupons
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => router.push('/vendor/dashboard')}
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    Dashboard
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="flex-1">
              {/* Loading State */}
              {isLoadingShop ? (
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-center py-12">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                        <p className="text-gray-500 mt-2">Loading shop profile...</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Error Display */}
                  {error && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  {/* Basic Information Tab */}
                  {activeTab === 'basic' && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2">
                          <Building className="w-5 h-5" />
                          <span>Basic Information</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="name">Shop Name *</Label>
                            <Input
                              id="name"
                              value={formData.name}
                              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                              placeholder="Enter your shop name"
                              required
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="category">Category *</Label>
                            <Select 
                              value={formData.category} 
                              onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select a category" />
                              </SelectTrigger>
                              <SelectContent>
                                {businessCategories.map((category) => (
                                  <SelectItem key={category} value={category}>
                                    {category}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="description">Description *</Label>
                          <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            placeholder="Describe your business..."
                            rows={4}
                            required
                          />
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="phoneNumber">Phone Number</Label>
                            <div className="relative">
                              <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                              <Input
                                id="phoneNumber"
                                value={formData.phoneNumber}
                                onChange={(e) => setFormData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                                placeholder="+60 12-345 6789"
                                className="pl-10"
                              />
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="email">Business Email</Label>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                              <Input
                                id="email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                                placeholder="shop@business.com"
                                className="pl-10"
                              />
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="websiteUrl">Website URL</Label>
                            <div className="relative">
                              <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                              <Input
                                id="websiteUrl"
                                value={formData.websiteUrl}
                                onChange={(e) => setFormData(prev => ({ ...prev, websiteUrl: e.target.value }))}
                                placeholder="https://yourwebsite.com"
                                className="pl-10"
                              />
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Location Tab */}
                  {activeTab === 'location' && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2">
                          <MapPin className="w-5 h-5" />
                          <span>Location & Address</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        <div className="space-y-2">
                          <Label htmlFor="address">Search Address</Label>
                          <div className="space-y-4">
                            <LoadScript googleMapsApiKey={GOOGLE_MAPS_API_KEY} libraries={['places', 'geometry']}>
                              <div className="space-y-4">
                                {/* Enhanced Address Search */}
                                <div className="space-y-2">
                                  <Autocomplete
                                    onLoad={setAutocomplete}
                                    onPlaceChanged={onPlaceChanged}
                                    restrictions={{ country: ['my'] }}
                                    options={{
                                      fields: ['place_id', 'formatted_address', 'geometry', 'address_components', 'types'],
                                      types: ['establishment', 'geocode']
                                    }}
                                  >
                                    <Input
                                      ref={autocompleteRef}
                                      placeholder="Search for your business address..."
                                      className="w-full"
                                    />
                                  </Autocomplete>
                                  
                                  <div className="flex space-x-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        if (autocompleteRef.current?.value) {
                                          searchAddress(autocompleteRef.current.value);
                                        }
                                      }}
                                      className="flex items-center space-x-1"
                                    >
                                      <MapPin className="w-3 h-3" />
                                      <span>Search</span>
                                    </Button>
                                    
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        if (navigator.geolocation) {
                                          navigator.geolocation.getCurrentPosition(
                                            (position) => {
                                              const lat = position.coords.latitude;
                                              const lng = position.coords.longitude;
                                              if (map) {
                                                map.setCenter({ lat, lng });
                                                map.setZoom(16);
                                              }
                                              // Trigger reverse geocoding
                                              onMapClick({ latLng: new google.maps.LatLng(lat, lng) } as google.maps.MapMouseEvent);
                                            },
                                            (error) => {
                                              toast({
                                                title: "Location Error",
                                                description: "Could not access your location. Please search manually.",
                                                variant: "destructive"
                                              });
                                            }
                                          );
                                        }
                                      }}
                                      className="flex items-center space-x-1"
                                    >
                                      <MapPin className="w-3 h-3" />
                                      <span>Use My Location</span>
                                    </Button>
                                  </div>
                                </div>
                                
                                <GoogleMap
                                  mapContainerStyle={mapContainerStyle}
                                  zoom={selectedLocation ? 16 : 11}
                                  center={selectedLocation || defaultCenter}
                                  onLoad={setMap}
                                  onClick={onMapClick}
                                  options={{
                                    streetViewControl: false,
                                    mapTypeControl: false,
                                    fullscreenControl: false,
                                    zoomControl: true,
                                    gestureHandling: 'greedy'
                                  }}
                                >
                                  {selectedLocation && (
                                    <Marker
                                      position={{ lat: selectedLocation.lat, lng: selectedLocation.lng }}
                                      draggable={true}
                                      onDragEnd={async (e) => {
                                        if (e.latLng) {
                                          const lat = e.latLng.lat();
                                          const lng = e.latLng.lng();
                                          
                                          // Trigger reverse geocoding on drag end
                                          await onMapClick({ latLng: e.latLng } as google.maps.MapMouseEvent);
                                        }
                                      }}
                                      title="Drag to adjust location"
                                    />
                                  )}
                                </GoogleMap>
                              </div>
                            </LoadScript>
                          </div>
                        </div>
                        
                        {selectedLocation && (
                          <div className="space-y-4">
                            {/* Location Preview */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                              <div className="flex items-start space-x-3">
                                <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                                <div className="flex-1">
                                  <h4 className="font-medium text-blue-900">Selected Location</h4>
                                  <p className="text-blue-700 text-sm mt-1">{selectedLocation.formattedAddress}</p>
                                  <div className="grid grid-cols-2 gap-2 text-xs text-blue-600 mt-2">
                                    <div>Lat: {selectedLocation.lat.toFixed(6)}</div>
                                    <div>Lng: {selectedLocation.lng.toFixed(6)}</div>
                                  </div>
                                  {selectedLocation.placeId && (
                                    <p className="text-xs text-blue-500 mt-1">Place ID: {selectedLocation.placeId}</p>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Address Details Breakdown */}
                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                              <h4 className="font-medium text-gray-900 mb-3">Address Components</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                {selectedLocation.streetNumber && (
                                  <div>
                                    <span className="font-medium text-gray-600">Street Number:</span>
                                    <span className="ml-2 text-gray-900">{selectedLocation.streetNumber}</span>
                                  </div>
                                )}
                                {selectedLocation.route && (
                                  <div>
                                    <span className="font-medium text-gray-600">Street:</span>
                                    <span className="ml-2 text-gray-900">{selectedLocation.route}</span>
                                  </div>
                                )}
                                {selectedLocation.sublocality && (
                                  <div>
                                    <span className="font-medium text-gray-600">Area:</span>
                                    <span className="ml-2 text-gray-900">{selectedLocation.sublocality}</span>
                                  </div>
                                )}
                                {selectedLocation.locality && (
                                  <div>
                                    <span className="font-medium text-gray-600">City:</span>
                                    <span className="ml-2 text-gray-900">{selectedLocation.locality}</span>
                                  </div>
                                )}
                                {selectedLocation.administrativeAreaLevel1 && (
                                  <div>
                                    <span className="font-medium text-gray-600">State:</span>
                                    <span className="ml-2 text-gray-900">{selectedLocation.administrativeAreaLevel1}</span>
                                  </div>
                                )}
                                {selectedLocation.postalCode && (
                                  <div>
                                    <span className="font-medium text-gray-600">Postal Code:</span>
                                    <span className="ml-2 text-gray-900">{selectedLocation.postalCode}</span>
                                  </div>
                                )}
                                {selectedLocation.country && (
                                  <div>
                                    <span className="font-medium text-gray-600">Country:</span>
                                    <span className="ml-2 text-gray-900">{selectedLocation.country} ({selectedLocation.countryCode})</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Images Tab */}
                  {activeTab === 'images' && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2">
                          <Images className="w-5 h-5" />
                          <span>Images & Gallery</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        {/* Logo Upload */}
                        <div className="space-y-4">
                          <div>
                            <Label className="text-base font-medium">Shop Logo</Label>
                            <p className="text-sm text-gray-500">Upload your shop logo (recommended: 200x200px)</p>
                          </div>
                          <div className="flex items-center space-x-4">
                            <div className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center overflow-hidden">
                              {logoPreview ? (
                                <img src={logoPreview} alt="Logo preview" className="w-full h-full object-cover" />
                              ) : (
                                <ImageIcon className="w-8 h-8 text-gray-400" />
                              )}
                            </div>
                            <div>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleLogoUpload}
                                className="hidden"
                                id="logo-upload"
                              />
                              <Label htmlFor="logo-upload" className="cursor-pointer">
                                <Button type="button" variant="outline" asChild>
                                  <span className="flex items-center space-x-2">
                                    <Upload className="w-4 h-4" />
                                    <span>Choose Logo</span>
                                  </span>
                                </Button>
                              </Label>
                            </div>
                          </div>
                        </div>

                        {/* Cover Photo Upload */}
                        <div className="space-y-4">
                          <div>
                            <Label className="text-base font-medium">Cover Photo</Label>
                            <p className="text-sm text-gray-500">Upload a cover photo for your shop (recommended: 1200x400px)</p>
                          </div>
                          <div className="space-y-4">
                            <div className="w-full h-48 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center overflow-hidden">
                              {coverPreview ? (
                                <img src={coverPreview} alt="Cover preview" className="w-full h-full object-cover" />
                              ) : (
                                <div className="text-center">
                                  <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                                  <p className="text-gray-500">No cover photo selected</p>
                                </div>
                              )}
                            </div>
                            <div>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleCoverUpload}
                                className="hidden"
                                id="cover-upload"
                              />
                              <Label htmlFor="cover-upload" className="cursor-pointer">
                                <Button type="button" variant="outline" asChild>
                                  <span className="flex items-center space-x-2">
                                    <Upload className="w-4 h-4" />
                                    <span>Choose Cover Photo</span>
                                  </span>
                                </Button>
                              </Label>
                            </div>
                          </div>
                        </div>

                        {/* Gallery Upload */}
                        <div className="space-y-4">
                          <div>
                            <Label className="text-base font-medium">Gallery Images</Label>
                            <p className="text-sm text-gray-500">Upload additional photos of your business (max 6 images)</p>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {galleryPreviews.map((preview, index) => (
                              <div key={index} className="relative group">
                                <div className="w-full h-32 border border-gray-200 rounded-lg overflow-hidden">
                                  <img src={preview} alt={`Gallery ${index + 1}`} className="w-full h-full object-cover" />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeGalleryImage(index)}
                                  className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                            
                            {galleryFiles.length < 6 && (
                              <div className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                                <div className="text-center">
                                  <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleGalleryUpload}
                                    className="hidden"
                                    id="gallery-upload"
                                  />
                                  <Label htmlFor="gallery-upload" className="cursor-pointer">
                                    <div className="flex flex-col items-center space-y-2">
                                      <Plus className="w-6 h-6 text-gray-400" />
                                      <span className="text-xs text-gray-500">Add Photos</span>
                                    </div>
                                  </Label>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Business Hours Tab */}
                  {activeTab === 'hours' && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2">
                          <CalendarClock className="w-5 h-5" />
                          <span>Business Hours</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {daysOfWeek.map((day) => (
                          <div key={day} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                            <div className="w-24">
                              <span className="font-medium text-gray-900">{day}</span>
                            </div>
                            
                            <label className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                checked={businessHours[day]?.isOpen}
                                onChange={(e) => updateBusinessHours(day, 'isOpen', e.target.checked)}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                              <span className="text-sm">Open</span>
                            </label>
                            
                            {businessHours[day]?.isOpen && (
                              <div className="flex items-center space-x-2">
                                <Input
                                  type="time"
                                  value={businessHours[day]?.openTime}
                                  onChange={(e) => updateBusinessHours(day, 'openTime', e.target.value)}
                                  className="w-32"
                                />
                                <span className="text-gray-500">to</span>
                                <Input
                                  type="time"
                                  value={businessHours[day]?.closeTime}
                                  onChange={(e) => updateBusinessHours(day, 'closeTime', e.target.value)}
                                  className="w-32"
                                />
                              </div>
                            )}
                            
                            {!businessHours[day]?.isOpen && (
                              <span className="text-gray-500 italic">Closed</span>
                            )}
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  {/* Submit Button */}
                  <div className="flex justify-end space-x-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.push('/vendor/dashboard')}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isLoading || uploadingImages}>
                      {isLoading ? (
                        <div className="flex items-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          <span>{hasExistingShop ? 'Updating...' : 'Creating...'}</span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <Save className="w-4 h-4" />
                          <span>{hasExistingShop ? 'Update Shop' : 'Create Shop'}</span>
                        </div>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

export default function ShopProfilePage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Skeleton className="h-10 w-40" />
          <div className="mt-6">
            <Skeleton className="h-96 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    router.push('/sign-in');
    return null;
  }

  return <ShopProfileContent user={user} />;
} 