import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { z } from 'zod';
import { 
  Store, MapPin, Phone, Upload, Save, Eye, 
  Globe, Image as ImageIcon, FileText, ExternalLink,
  CreditCard, Building, MessageCircle, Package
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

interface Seller {
  id: string;
  store_name: string;
  store_slug: string;
  description: string | null;
  description_sw: string | null;
  logo_url: string | null;
  banner_url: string | null;
  location: string | null;
  phone: string | null;
  is_verified: boolean;
  rating: number;
  total_reviews: number;
  total_products: number;
  total_sales: number;
  mpesa_number: string | null;
  tigopesa_number: string | null;
  airtel_number: string | null;
  halopesa_number: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_account_name: string | null;
  whatsapp_number: string | null;
  accepts_pickup: boolean | null;
}

const settingsSchema = z.object({
  storeName: z.string().min(3).max(100),
  location: z.string().min(2).max(100),
  phone: z.string().min(9).max(15),
  description: z.string().max(500).optional(),
  descriptionSw: z.string().max(500).optional(),
  mpesaNumber: z.string().max(15).optional(),
  tigopesaNumber: z.string().max(15).optional(),
  airtelNumber: z.string().max(15).optional(),
  halopesaNumber: z.string().max(15).optional(),
  bankName: z.string().max(100).optional(),
  bankAccountNumber: z.string().max(30).optional(),
  bankAccountName: z.string().max(100).optional(),
  whatsappNumber: z.string().max(15).optional(),
  acceptsPickup: z.boolean().optional(),
});

const SellerSettings = () => {
  const { seller: initialSeller } = useOutletContext<{ seller: Seller }>();
  const { language } = useLanguage();
  
  const [loading, setLoading] = useState(false);
  const [seller, setSeller] = useState<Seller | null>(null);
  
  // Form state
  const [storeName, setStoreName] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionSw, setDescriptionSw] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  
  // Payment info state
  const [mpesaNumber, setMpesaNumber] = useState('');
  const [tigopesaNumber, setTigopesaNumber] = useState('');
  const [airtelNumber, setAirtelNumber] = useState('');
  const [halopesaNumber, setHalopesaNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [acceptsPickup, setAcceptsPickup] = useState(false);

  useEffect(() => {
    if (initialSeller) {
      fetchFullSeller();
    }
  }, [initialSeller]);

  const fetchFullSeller = async () => {
    const { data } = await supabase
      .from('sellers')
      .select('*')
      .eq('id', initialSeller.id)
      .single();
    
    if (data) {
      setSeller(data);
      setStoreName(data.store_name);
      setLocation(data.location || '');
      setPhone(data.phone || '');
      setDescription(data.description || '');
      setDescriptionSw(data.description_sw || '');
      setLogoPreview(data.logo_url);
      setBannerPreview(data.banner_url);
      // Payment info
      setMpesaNumber(data.mpesa_number || '');
      setTigopesaNumber(data.tigopesa_number || '');
      setAirtelNumber(data.airtel_number || '');
      setHalopesaNumber(data.halopesa_number || '');
      setBankName(data.bank_name || '');
      setBankAccountNumber(data.bank_account_number || '');
      setBankAccountName(data.bank_account_name || '');
      setWhatsappNumber(data.whatsapp_number || '');
      setAcceptsPickup(data.accepts_pickup || false);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error(language === 'sw' ? 'Picha ni kubwa sana (max 2MB)' : 'Image too large (max 2MB)');
        return;
      }
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(language === 'sw' ? 'Picha ni kubwa sana (max 5MB)' : 'Image too large (max 5MB)');
        return;
      }
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    const result = settingsSchema.safeParse({ storeName, location, phone, description, descriptionSw });
    if (!result.success) {
      toast.error(language === 'sw' ? 'Tafadhali jaza taarifa zote kwa usahihi' : 'Please fill all fields correctly');
      return;
    }

    if (!seller?.id) {
      toast.error(language === 'sw' ? 'Duka halipatikani' : 'Store not found');
      return;
    }

    setLoading(true);

    let logoUrl = seller?.logo_url;
    let bannerUrl = seller?.banner_url;

    // Upload logo if changed
    if (logoFile) {
      const fileExt = logoFile.name.split('.').pop();
      const timestamp = Date.now();
      const fileName = `${seller.id}/logo-${timestamp}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('seller-assets')
        .upload(fileName, logoFile, { 
          cacheControl: '3600',
          upsert: true 
        });

      if (uploadError) {
        console.error('Logo upload error:', uploadError);
        toast.error(language === 'sw' 
          ? `Imeshindwa kupakia logo: ${uploadError.message}` 
          : `Failed to upload logo: ${uploadError.message}`);
        setLoading(false);
        return;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('seller-assets')
        .getPublicUrl(fileName);
      logoUrl = publicUrl;
    }

    // Upload banner if changed
    if (bannerFile) {
      const fileExt = bannerFile.name.split('.').pop();
      const timestamp = Date.now();
      const fileName = `${seller.id}/banner-${timestamp}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('seller-assets')
        .upload(fileName, bannerFile, { 
          cacheControl: '3600',
          upsert: true 
        });

      if (uploadError) {
        console.error('Banner upload error:', uploadError);
        toast.error(language === 'sw' 
          ? `Imeshindwa kupakia bango: ${uploadError.message}` 
          : `Failed to upload banner: ${uploadError.message}`);
        setLoading(false);
        return;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('seller-assets')
        .getPublicUrl(fileName);
      bannerUrl = publicUrl;
    }

    const { error } = await supabase
      .from('sellers')
      .update({
        store_name: storeName,
        location,
        phone,
        description,
        description_sw: descriptionSw,
        logo_url: logoUrl,
        banner_url: bannerUrl,
        mpesa_number: mpesaNumber || null,
        tigopesa_number: tigopesaNumber || null,
        airtel_number: airtelNumber || null,
        halopesa_number: halopesaNumber || null,
        bank_name: bankName || null,
        bank_account_number: bankAccountNumber || null,
        bank_account_name: bankAccountName || null,
        whatsapp_number: whatsappNumber || null,
        accepts_pickup: acceptsPickup,
      })
      .eq('id', seller.id);

    if (error) {
      console.error('Update error:', error);
      toast.error(language === 'sw' ? 'Kuna tatizo. Jaribu tena.' : 'Something went wrong.');
    } else {
      toast.success(language === 'sw' ? 'Mabadiliko yamehifadhiwa!' : 'Changes saved!');
      setLogoFile(null);
      setBannerFile(null);
      fetchFullSeller();
    }

    setLoading(false);
  };

  if (!seller) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            {language === 'sw' ? 'Mipangilio ya Duka' : 'Store Settings'}
          </h1>
          <p className="text-muted-foreground">
            {language === 'sw' ? 'Hariri taarifa za duka lako' : 'Edit your store information'}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to={`/store/${seller.store_slug}`} target="_blank">
            <Eye className="h-4 w-4 mr-2" />
            {language === 'sw' ? 'Angalia Duka' : 'View Store'}
            <ExternalLink className="h-3 w-3 ml-1" />
          </Link>
        </Button>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="flex-wrap">
          <TabsTrigger value="general">
            <Store className="h-4 w-4 mr-2" />
            {language === 'sw' ? 'Jumla' : 'General'}
          </TabsTrigger>
          <TabsTrigger value="payment">
            <CreditCard className="h-4 w-4 mr-2" />
            {language === 'sw' ? 'Malipo' : 'Payment'}
          </TabsTrigger>
          <TabsTrigger value="branding">
            <ImageIcon className="h-4 w-4 mr-2" />
            {language === 'sw' ? 'Chapa' : 'Branding'}
          </TabsTrigger>
          <TabsTrigger value="description">
            <FileText className="h-4 w-4 mr-2" />
            {language === 'sw' ? 'Maelezo' : 'Description'}
          </TabsTrigger>
        </TabsList>

        {/* General Tab */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>{language === 'sw' ? 'Taarifa za Msingi' : 'Basic Information'}</CardTitle>
              <CardDescription>
                {language === 'sw' ? 'Taarifa muhimu za duka lako' : 'Essential store information'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="storeName">{language === 'sw' ? 'Jina la Duka' : 'Store Name'}</Label>
                <div className="relative">
                  <Store className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="storeName"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="pl-10"
                    maxLength={100}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>{language === 'sw' ? 'URL ya Duka' : 'Store URL'}</Label>
                <div className="flex items-center gap-2 px-3 py-2 bg-muted rounded-md">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">cart4univ.com/store/</span>
                  <span className="text-sm font-medium text-primary">{seller.store_slug}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">{language === 'sw' ? 'Eneo' : 'Location'}</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="pl-10"
                    maxLength={100}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">{language === 'sw' ? 'Nambari ya Simu' : 'Phone Number'}</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-10"
                    maxLength={15}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payment Tab */}
        <TabsContent value="payment">
          <Card>
            <CardHeader>
              <CardTitle>{language === 'sw' ? 'Taarifa za Malipo' : 'Payment Information'}</CardTitle>
              <CardDescription>
                {language === 'sw' 
                  ? 'Weka taarifa za malipo ili wateja walipe moja kwa moja' 
                  : 'Add your payment details so customers can pay you directly'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Mobile Money Section */}
              <div className="space-y-4">
                <h3 className="font-medium flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  {language === 'sw' ? 'Pesa kwa Simu' : 'Mobile Money'}
                </h3>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  {/* M-Pesa */}
                  <div className="space-y-2">
                    <Label htmlFor="mpesaNumber">M-Pesa</Label>
                    <Input
                      id="mpesaNumber"
                      type="tel"
                      value={mpesaNumber}
                      onChange={(e) => setMpesaNumber(e.target.value)}
                      placeholder="0712 345 678"
                      maxLength={15}
                    />
                  </div>

                  {/* Tigo-Pesa */}
                  <div className="space-y-2">
                    <Label htmlFor="tigopesaNumber">Tigo-Pesa</Label>
                    <Input
                      id="tigopesaNumber"
                      type="tel"
                      value={tigopesaNumber}
                      onChange={(e) => setTigopesaNumber(e.target.value)}
                      placeholder="0714 567 890"
                      maxLength={15}
                    />
                  </div>

                  {/* Airtel Money */}
                  <div className="space-y-2">
                    <Label htmlFor="airtelNumber">Airtel Money</Label>
                    <Input
                      id="airtelNumber"
                      type="tel"
                      value={airtelNumber}
                      onChange={(e) => setAirtelNumber(e.target.value)}
                      placeholder="0786 123 456"
                      maxLength={15}
                    />
                  </div>

                  {/* Halopesa */}
                  <div className="space-y-2">
                    <Label htmlFor="halopesaNumber">Halopesa</Label>
                    <Input
                      id="halopesaNumber"
                      type="tel"
                      value={halopesaNumber}
                      onChange={(e) => setHalopesaNumber(e.target.value)}
                      placeholder="0622 789 012"
                      maxLength={15}
                    />
                  </div>
                </div>
                
                <p className="text-xs text-muted-foreground">
                  {language === 'sw' ? 'Wateja watatuma pesa kwa namba hizi' : 'Customers will send money to these numbers'}
                </p>
              </div>

              {/* WhatsApp */}
              <div className="space-y-2 pt-4 border-t">
                <Label htmlFor="whatsappNumber">{language === 'sw' ? 'Namba ya WhatsApp' : 'WhatsApp Number'}</Label>
                <div className="relative">
                  <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="whatsappNumber"
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className="pl-10"
                    placeholder="255712345678"
                    maxLength={15}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {language === 'sw' ? 'Kwa mazungumzo na wateja (format: 255...)'  : 'For customer communication (format: 255...)'}
                </p>
              </div>

              {/* Bank Details */}
              <div className="space-y-4 pt-4 border-t">
                <h3 className="font-medium flex items-center gap-2">
                  <Building className="h-4 w-4" />
                  {language === 'sw' ? 'Taarifa za Benki' : 'Bank Details'}
                </h3>
                
                <div className="space-y-2">
                  <Label htmlFor="bankName">{language === 'sw' ? 'Jina la Benki' : 'Bank Name'}</Label>
                  <Input
                    id="bankName"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="CRDB, NMB, etc."
                    maxLength={100}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="bankAccountNumber">{language === 'sw' ? 'Namba ya Akaunti' : 'Account Number'}</Label>
                    <Input
                      id="bankAccountNumber"
                      value={bankAccountNumber}
                      onChange={(e) => setBankAccountNumber(e.target.value)}
                      maxLength={30}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bankAccountName">{language === 'sw' ? 'Jina la Akaunti' : 'Account Name'}</Label>
                    <Input
                      id="bankAccountName"
                      value={bankAccountName}
                      onChange={(e) => setBankAccountName(e.target.value)}
                      maxLength={100}
                    />
                  </div>
                </div>
              </div>

              {/* Pickup Option */}
              <div className="flex items-center justify-between pt-4 border-t">
                <div className="space-y-1">
                  <Label className="flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    {language === 'sw' ? 'Kubali Kuchukua Dukani' : 'Accept Store Pickup'}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {language === 'sw' 
                      ? 'Wateja wanaweza kuchukua bidhaa dukani na kulipa' 
                      : 'Customers can pick up items at your location and pay there'}
                  </p>
                </div>
                <Switch
                  checked={acceptsPickup}
                  onCheckedChange={setAcceptsPickup}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Branding Tab */}
        <TabsContent value="branding">
          <Card>
            <CardHeader>
              <CardTitle>{language === 'sw' ? 'Chapa ya Duka' : 'Store Branding'}</CardTitle>
              <CardDescription>
                {language === 'sw' ? 'Logo na picha ya duka lako' : 'Your store logo and banner image'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Logo */}
              <div className="space-y-3">
                <Label>{language === 'sw' ? 'Logo ya Duka' : 'Store Logo'}</Label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-xl border-2 border-dashed border-border flex items-center justify-center overflow-hidden bg-muted/50">
                    {logoPreview ? (
                      <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                      <Upload className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <div>
                    <Input type="file" accept="image/*" onChange={handleLogoChange} className="max-w-[200px]" />
                    <p className="text-xs text-muted-foreground mt-1">PNG, JPG max 2MB. 200x200px {language === 'sw' ? 'inapendekezwa' : 'recommended'}</p>
                  </div>
                </div>
              </div>

              {/* Banner */}
              <div className="space-y-3">
                <Label>{language === 'sw' ? 'Bango la Duka' : 'Store Banner'}</Label>
                <div className="space-y-3">
                  <div className="w-full h-32 rounded-xl border-2 border-dashed border-border flex items-center justify-center overflow-hidden bg-muted/50">
                    {bannerPreview ? (
                      <img src={bannerPreview} alt="Banner" className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center">
                        <ImageIcon className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                        <span className="text-sm text-muted-foreground">1200x300px {language === 'sw' ? 'inapendekezwa' : 'recommended'}</span>
                      </div>
                    )}
                  </div>
                  <Input type="file" accept="image/*" onChange={handleBannerChange} />
                  <p className="text-xs text-muted-foreground">PNG, JPG max 5MB</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Description Tab */}
        <TabsContent value="description">
          <Card>
            <CardHeader>
              <CardTitle>{language === 'sw' ? 'Maelezo ya Duka' : 'Store Description'}</CardTitle>
              <CardDescription>
                {language === 'sw' ? 'Eleza kuhusu duka lako kwa lugha mbili' : 'Describe your store in both languages'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="description">{language === 'sw' ? 'Maelezo (Kiingereza)' : 'Description (English)'}</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  maxLength={500}
                  placeholder={language === 'sw' ? 'Eleza duka lako kwa Kiingereza...' : 'Describe your store in English...'}
                />
                <p className="text-xs text-muted-foreground text-right">{description.length}/500</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="descriptionSw">{language === 'sw' ? 'Maelezo (Kiswahili)' : 'Description (Swahili)'}</Label>
                <Textarea
                  id="descriptionSw"
                  value={descriptionSw}
                  onChange={(e) => setDescriptionSw(e.target.value)}
                  rows={4}
                  maxLength={500}
                  placeholder={language === 'sw' ? 'Eleza duka lako kwa Kiswahili...' : 'Describe your store in Swahili...'}
                />
                <p className="text-xs text-muted-foreground text-right">{descriptionSw.length}/500</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end mt-6">
        <Button onClick={handleSave} disabled={loading} size="lg">
          <Save className="h-4 w-4 mr-2" />
          {loading 
            ? (language === 'sw' ? 'Inahifadhi...' : 'Saving...') 
            : (language === 'sw' ? 'Hifadhi Mabadiliko' : 'Save Changes')}
        </Button>
      </div>
    </div>
  );
};

export default SellerSettings;
