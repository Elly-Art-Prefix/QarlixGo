import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Store, MapPin, Phone, FileText, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/lib/auth/AuthContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const setupSchema = z.object({
  storeName: z.string().min(3).max(100),
  storeSlug: z.string().min(3).max(50).regex(/^[a-z0-9-]+$/),
  location: z.string().min(2).max(100),
  phone: z.string().min(9).max(15),
  description: z.string().max(500).optional(),
});

const SellerSetup = () => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  
  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  };

  const handleStoreNameChange = (value: string) => {
    setStoreName(value);
    setStoreSlug(generateSlug(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const result = setupSchema.safeParse({ storeName, storeSlug, location, phone, description });
    if (!result.success) {
      toast.error(language === 'sw' ? 'Tafadhali jaza taarifa zote kwa usahihi' : 'Please fill all fields correctly');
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

    // Create seller profile
    const { error } = await supabase.from('sellers').insert({
      user_id: user?.id,
      store_name: storeName,
      store_slug: storeSlug,
      location,
      phone,
      description,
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

  if (!user) {
    navigate('/auth/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-marketplace-navy via-marketplace-slate to-marketplace-navy flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="bg-card rounded-2xl shadow-2xl border border-border p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="h-16 w-16 rounded-2xl coral-gradient flex items-center justify-center mx-auto mb-4">
              <Store className="h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground mb-2">
              {language === 'sw' ? 'Anzisha Duka Lako' : 'Set Up Your Store'}
            </h1>
            <p className="text-muted-foreground">
              {language === 'sw' 
                ? 'Jaza taarifa za duka lako kuanza kuuza' 
                : 'Fill in your store details to start selling'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="storeName">
                {language === 'sw' ? 'Jina la Duka' : 'Store Name'}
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
                  URL: sokotz.com/seller/<span className="text-primary">{storeSlug}</span>
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">
                {language === 'sw' ? 'Eneo' : 'Location'}
              </Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="location"
                  placeholder={language === 'sw' ? 'Mfano: Dar es Salaam' : 'e.g., Dar es Salaam'}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="pl-10"
                  required
                  maxLength={100}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">
                {language === 'sw' ? 'Nambari ya Simu' : 'Phone Number'}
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">
                {language === 'sw' ? 'Maelezo ya Duka (Hiari)' : 'Store Description (Optional)'}
              </Label>
              <Textarea
                id="description"
                placeholder={language === 'sw' 
                  ? 'Eleza kuhusu duka lako na bidhaa unazouza...' 
                  : 'Tell customers about your store and products...'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                maxLength={500}
              />
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading 
                ? (language === 'sw' ? 'Inatengeneza...' : 'Creating...') 
                : (language === 'sw' ? 'Tengeneza Duka' : 'Create Store')}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SellerSetup;