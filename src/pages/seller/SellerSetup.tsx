import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { z } from 'zod';
import { 
  Store, MapPin, Phone, FileText, ArrowRight, ArrowLeft, 
  Upload, User, Mail, Globe, CreditCard, CheckCircle, Building,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/lib/auth/AuthContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
const setupSchema = z.object({
  storeName: z.string().min(3, 'Store name must be at least 3 characters').max(100),
  storeSlug: z.string().min(3).max(50).regex(/^[a-z0-9-]+$/, 'Only lowercase letters, numbers, and hyphens allowed'),
  location: z.string().min(2, 'Location is required').max(100),
  region: z.string().min(1, 'Region is required'),
  phone: z.string().min(9, 'Phone must be at least 9 digits').max(15),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  description: z.string().max(500).optional(),
  descriptionSw: z.string().max(500).optional(),
  businessType: z.string().min(1, 'Business type is required'),
  category: z.string().min(1, 'Main category is required'),
});

const regions = [
  'Dar es Salaam', 'Dodoma', 'Arusha', 'Kilimanjaro', 'Tanga', 
  'Morogoro', 'Mwanza', 'Mbeya', 'Iringa', 'Tabora', 'Kigoma',
  'Shinyanga', 'Kagera', 'Mara', 'Rukwa', 'Ruvuma', 'Singida',
  'Pwani', 'Lindi', 'Mtwara', 'Zanzibar', 'Pemba'
];

const businessTypes = [
  { value: 'individual', labelEn: 'Individual / Sole Proprietor', labelSw: 'Mtu Binafsi' },
  { value: 'business', labelEn: 'Registered Business', labelSw: 'Biashara Iliyosajiliwa' },
  { value: 'cooperative', labelEn: 'Cooperative / Group', labelSw: 'Ushirika / Kikundi' },
  { value: 'manufacturer', labelEn: 'Manufacturer / Producer', labelSw: 'Mtengenezaji / Mzalishaji' },
];

const categories = [
  { value: 'electronics', labelEn: 'Electronics', labelSw: 'Elektroniki' },
  { value: 'fashion', labelEn: 'Fashion & Clothing', labelSw: 'Mitindo & Mavazi' },
  { value: 'home', labelEn: 'Home & Living', labelSw: 'Nyumba & Maisha' },
  { value: 'food', labelEn: 'Food & Groceries', labelSw: 'Chakula & Vyakula' },
  { value: 'beauty', labelEn: 'Beauty & Health', labelSw: 'Urembo & Afya' },
  { value: 'sports', labelEn: 'Sports & Outdoors', labelSw: 'Michezo & Nje' },
  { value: 'auto', labelEn: 'Auto & Parts', labelSw: 'Magari & Vipuri' },
  { value: 'agriculture', labelEn: 'Agriculture & Farming', labelSw: 'Kilimo' },
  { value: 'services', labelEn: 'Services', labelSw: 'Huduma' },
  { value: 'other', labelEn: 'Other', labelSw: 'Nyingine' },
];

const SellerSetup = () => {
  const { user, loading: authLoading } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(true);
  
  // Form state
  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [location, setLocation] = useState('');
  const [region, setRegion] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionSw, setDescriptionSw] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [category, setCategory] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  // Check if user already has a seller account
  useEffect(() => {
    const checkExistingSeller = async () => {
      if (!user) {
        setCheckingExisting(false);
        return;
      }
      
      const { data: existingSeller } = await supabase
        .from('sellers')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (existingSeller) {
        toast.info(language === 'sw' 
          ? 'Una duka tayari. Unapelekwa kwenye dashibodi...' 
          : 'You already have a store. Redirecting to dashboard...');
        navigate('/seller');
        return;
      }
      
      setCheckingExisting(false);
    };
    
    if (!authLoading) {
      checkExistingSeller();
    }
  }, [user, authLoading, navigate, language]);

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  };

  const handleStoreNameChange = (value: string) => {
    setStoreName(value);
    setStoreSlug(generateSlug(value));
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

  const validateStep = (currentStep: number): boolean => {
    if (currentStep === 1) {
      if (!storeName || storeName.length < 3) {
        toast.error(language === 'sw' ? 'Jina la duka linahitajika' : 'Store name is required (min 3 chars)');
        return false;
      }
      if (!businessType) {
        toast.error(language === 'sw' ? 'Aina ya biashara inahitajika' : 'Business type is required');
        return false;
      }
      if (!category) {
        toast.error(language === 'sw' ? 'Kategoria kuu inahitajika' : 'Main category is required');
        return false;
      }
    }
    if (currentStep === 2) {
      if (!location || !region) {
        toast.error(language === 'sw' ? 'Eneo na mkoa vinahitajika' : 'Location and region are required');
        return false;
      }
      if (!phone || phone.length < 9) {
        toast.error(language === 'sw' ? 'Nambari ya simu inahitajika' : 'Valid phone number is required');
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(step)) {
      setStep(step + 1);
    }
  };

  const prevStep = () => setStep(step - 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const result = setupSchema.safeParse({ 
      storeName, storeSlug, location, region, phone, email, 
      description, descriptionSw, businessType, category 
    });
    
    if (!result.success) {
      const firstError = result.error.errors[0];
      toast.error(firstError.message);
      return;
    }

    setLoading(true);

    // Check if slug is unique
    const { data: existing } = await supabase
      .from('sellers')
      .select('id')
      .eq('store_slug', storeSlug)
      .maybeSingle();

    if (existing) {
      toast.error(language === 'sw' ? 'Jina hili la duka limetumika' : 'This store name is already taken');
      setLoading(false);
      return;
    }

    let logoUrl: string | null = null;

    // Upload logo if provided
    if (logoFile && user?.id) {
      const fileExt = logoFile.name.split('.').pop();
      const timestamp = Date.now();
      const fileName = `${user.id}/logo-${timestamp}.${fileExt}`;
      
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

    // Create seller profile
    const { error } = await supabase.from('sellers').insert({
      user_id: user?.id,
      store_name: storeName,
      store_slug: storeSlug,
      location: `${location}, ${region}`,
      phone,
      description,
      description_sw: descriptionSw,
      logo_url: logoUrl,
    });

    if (error) {
      toast.error(language === 'sw' ? 'Kuna tatizo. Jaribu tena.' : 'Something went wrong. Please try again.');
      setLoading(false);
      return;
    }

    // Update profile account type
    await supabase
      .from('profiles')
      .update({ account_type: 'seller' })
      .eq('id', user?.id);

    toast.success(language === 'sw' ? 'Duka lako limetengenezwa!' : 'Your store has been created!');
    navigate('/seller');
  };

  if (authLoading || checkingExisting) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    navigate('/auth/login');
    return null;
  }

  const steps = [
    { num: 1, label: language === 'sw' ? 'Taarifa za Duka' : 'Store Info' },
    { num: 2, label: language === 'sw' ? 'Mawasiliano' : 'Contact' },
    { num: 3, label: language === 'sw' ? 'Maelezo' : 'Details' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6">
            <ArrowLeft className="h-4 w-4" />
            {language === 'sw' ? 'Rudi Nyumbani' : 'Back to Home'}
          </Link>
          <div className="h-16 w-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-4">
            <Store className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
            {language === 'sw' ? 'Sajili Duka Lako' : 'Register Your Store'}
          </h1>
          <p className="text-muted-foreground">
            {language === 'sw' 
              ? 'Jaza taarifa za duka lako kuanza kuuza kwenye SokoTZ' 
              : 'Fill in your store details to start selling on SokoTZ'}
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {steps.map((s, i) => (
            <div key={s.num} className="flex items-center">
              <div className={cn(
                "flex items-center justify-center w-10 h-10 rounded-full font-semibold transition-colors",
                step >= s.num 
                  ? "bg-primary text-primary-foreground" 
                  : "bg-muted text-muted-foreground"
              )}>
                {step > s.num ? <CheckCircle className="h-5 w-5" /> : s.num}
              </div>
              {i < steps.length - 1 && (
                <div className={cn(
                  "w-12 md:w-20 h-1 mx-2 rounded",
                  step > s.num ? "bg-primary" : "bg-muted"
                )} />
              )}
            </div>
          ))}
        </div>

        <Card className="border-border/50">
          <CardContent className="p-6 md:p-8">
            <form onSubmit={(e) => {
              e.preventDefault();
              // Only submit on step 3
              if (step === 3) {
                handleSubmit(e);
              }
            }} onKeyDown={(e) => {
              // Prevent Enter key from submitting the form
              if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
                e.preventDefault();
              }
            }}>
              {/* Step 1: Store Info */}
              {step === 1 && (
                <div className="space-y-5 animate-in fade-in duration-300">
                  <h2 className="text-lg font-semibold text-foreground mb-4">
                    {language === 'sw' ? 'Taarifa za Msingi' : 'Basic Information'}
                  </h2>

                  <div className="space-y-2">
                    <Label htmlFor="storeName">
                      {language === 'sw' ? 'Jina la Duka *' : 'Store Name *'}
                    </Label>
                    <div className="relative">
                      <Store className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="storeName"
                        placeholder={language === 'sw' ? 'Weka jina la duka lako' : 'Enter your store name'}
                        value={storeName}
                        onChange={(e) => handleStoreNameChange(e.target.value)}
                        className="pl-10"
                        required
                        maxLength={100}
                      />
                    </div>
                    {storeSlug && (
                      <p className="text-xs text-muted-foreground">
                        URL: sokotz.com/store/<span className="text-primary font-medium">{storeSlug}</span>
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>{language === 'sw' ? 'Aina ya Biashara *' : 'Business Type *'}</Label>
                    <Select value={businessType} onValueChange={setBusinessType}>
                      <SelectTrigger>
                        <Building className="h-4 w-4 mr-2 text-muted-foreground" />
                        <SelectValue placeholder={language === 'sw' ? 'Chagua aina ya biashara' : 'Select business type'} />
                      </SelectTrigger>
                      <SelectContent>
                        {businessTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {language === 'sw' ? type.labelSw : type.labelEn}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>{language === 'sw' ? 'Kategoria Kuu *' : 'Main Category *'}</Label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder={language === 'sw' ? 'Chagua kategoria kuu' : 'Select main category'} />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {language === 'sw' ? cat.labelSw : cat.labelEn}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Logo Upload */}
                  <div className="space-y-2">
                    <Label>{language === 'sw' ? 'Logo ya Duka (Hiari)' : 'Store Logo (Optional)'}</Label>
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-xl border-2 border-dashed border-border flex items-center justify-center overflow-hidden bg-muted/50">
                        {logoPreview ? (
                          <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                        ) : (
                          <Upload className="h-6 w-6 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoChange}
                          className="max-w-[200px]"
                        />
                        <p className="text-xs text-muted-foreground mt-1">PNG, JPG max 2MB</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Contact */}
              {step === 2 && (
                <div className="space-y-5 animate-in fade-in duration-300">
                  <h2 className="text-lg font-semibold text-foreground mb-4">
                    {language === 'sw' ? 'Mawasiliano' : 'Contact Information'}
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{language === 'sw' ? 'Mkoa *' : 'Region *'}</Label>
                      <Select value={region} onValueChange={setRegion}>
                        <SelectTrigger>
                          <SelectValue placeholder={language === 'sw' ? 'Chagua mkoa' : 'Select region'} />
                        </SelectTrigger>
                        <SelectContent>
                          {regions.map((r) => (
                            <SelectItem key={r} value={r}>{r}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="location">
                        {language === 'sw' ? 'Eneo/Mtaa *' : 'Area/Street *'}
                      </Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="location"
                          placeholder={language === 'sw' ? 'Mfano: Kariakoo' : 'e.g., Kariakoo'}
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          className="pl-10"
                          required
                          maxLength={100}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">
                      {language === 'sw' ? 'Nambari ya Simu *' : 'Phone Number *'}
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+255 XXX XXX XXX"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="pl-10"
                        required
                        maxLength={15}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {language === 'sw' 
                        ? 'Nambari hii itatumika kwa mawasiliano na wateja' 
                        : 'This number will be used for customer communication'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">
                      {language === 'sw' ? 'Barua Pepe ya Biashara (Hiari)' : 'Business Email (Optional)'}
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="duka@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10"
                        maxLength={100}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Description */}
              {step === 3 && (
                <div className="space-y-5 animate-in fade-in duration-300">
                  <h2 className="text-lg font-semibold text-foreground mb-4">
                    {language === 'sw' ? 'Maelezo ya Duka' : 'Store Description'}
                  </h2>

                  <div className="space-y-2">
                    <Label htmlFor="description">
                      {language === 'sw' ? 'Maelezo (Kiingereza)' : 'Description (English)'}
                    </Label>
                    <Textarea
                      id="description"
                      placeholder={language === 'sw' 
                        ? 'Eleza kuhusu duka lako na bidhaa unazouza kwa Kiingereza...' 
                        : 'Tell customers about your store and products in English...'}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={3}
                      maxLength={500}
                    />
                    <p className="text-xs text-muted-foreground text-right">{description.length}/500</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="descriptionSw">
                      {language === 'sw' ? 'Maelezo (Kiswahili)' : 'Description (Swahili)'}
                    </Label>
                    <Textarea
                      id="descriptionSw"
                      placeholder={language === 'sw' 
                        ? 'Eleza kuhusu duka lako na bidhaa unazouza kwa Kiswahili...' 
                        : 'Tell customers about your store and products in Swahili...'}
                      value={descriptionSw}
                      onChange={(e) => setDescriptionSw(e.target.value)}
                      rows={3}
                      maxLength={500}
                    />
                    <p className="text-xs text-muted-foreground text-right">{descriptionSw.length}/500</p>
                  </div>

                  {/* Summary */}
                  <div className="bg-muted/50 rounded-lg p-4 mt-6">
                    <h3 className="font-medium text-foreground mb-3">
                      {language === 'sw' ? 'Muhtasari' : 'Summary'}
                    </h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{language === 'sw' ? 'Duka' : 'Store'}:</span>
                        <span className="font-medium text-foreground">{storeName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{language === 'sw' ? 'Eneo' : 'Location'}:</span>
                        <span className="font-medium text-foreground">{location}, {region}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{language === 'sw' ? 'Simu' : 'Phone'}:</span>
                        <span className="font-medium text-foreground">{phone}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{language === 'sw' ? 'Aina' : 'Type'}:</span>
                        <span className="font-medium text-foreground">
                          {businessTypes.find(b => b.value === businessType)?.[language === 'sw' ? 'labelSw' : 'labelEn']}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between mt-8 pt-6 border-t border-border">
                {step > 1 ? (
                  <Button type="button" variant="outline" onClick={prevStep}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    {language === 'sw' ? 'Rudi' : 'Back'}
                  </Button>
                ) : (
                  <div />
                )}
                
                {step < 3 ? (
                  <Button type="button" onClick={nextStep}>
                    {language === 'sw' ? 'Endelea' : 'Continue'}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
                  <Button type="submit" disabled={loading}>
                    {loading 
                      ? (language === 'sw' ? 'Inatengeneza...' : 'Creating...') 
                      : (language === 'sw' ? 'Tengeneza Duka' : 'Create Store')}
                    <CheckCircle className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SellerSetup;
