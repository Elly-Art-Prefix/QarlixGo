import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, Clock, Check, Calendar, Upload, Package, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { format, addDays, addWeeks, addMonths } from 'date-fns';

interface Product {
  id: string;
  name: string;
  images: string[] | null;
  price: number;
  status: string;
}

interface FeaturedListing {
  id: string;
  product_id: string;
  position: string;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  price_paid: number;
  product: Product | null;
}

interface PricingPlan {
  duration: string;
  days: number;
  price: number;
  label: string;
  labelSw: string;
  savings?: string;
}

const PRICING_PLANS: PricingPlan[] = [
  { duration: '3days', days: 3, price: 5000, label: '3 Days', labelSw: 'Siku 3' },
  { duration: '1week', days: 7, price: 10000, label: '1 Week', labelSw: 'Wiki 1', savings: '29%' },
  { duration: '2weeks', days: 14, price: 18000, label: '2 Weeks', labelSw: 'Wiki 2', savings: '36%' },
  { duration: '1month', days: 30, price: 30000, label: '1 Month', labelSw: 'Mwezi 1', savings: '50%' },
];

const SellerFeaturedListings = () => {
  const { language, formatCurrency } = useLanguage();
  const { seller } = useOutletContext<{ seller: { id: string; store_name: string } }>();
  const [products, setProducts] = useState<Product[]>([]);
  const [listings, setListings] = useState<FeaturedListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [selectedPlan, setSelectedPlan] = useState<string>('1week');
  const [paymentProof, setPaymentProof] = useState<File | null>(null);
  const [paymentNotes, setPaymentNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (seller?.id) {
      fetchData();
    }
  }, [seller]);

  const fetchData = async () => {
    try {
      // Fetch seller's published products
      const { data: productsData } = await supabase
        .from('products')
        .select('id, name, images, price, status')
        .eq('seller_id', seller.id)
        .eq('status', 'published')
        .order('name');

      setProducts(productsData || []);

      // Fetch existing featured listings
      const { data: listingsData } = await supabase
        .from('featured_listings')
        .select(`
          *,
          product:products (id, name, images, price, status)
        `)
        .eq('seller_id', seller.id)
        .order('created_at', { ascending: false });

      setListings(listingsData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!selectedProduct || !selectedPlan) {
      toast.error(language === 'sw' ? 'Tafadhali chagua bidhaa na mpango' : 'Please select a product and plan');
      return;
    }

    const plan = PRICING_PLANS.find(p => p.duration === selectedPlan);
    if (!plan) return;

    setSubmitting(true);
    try {
      let proofUrl = '';

      // Upload payment proof if provided
      if (paymentProof) {
        const fileExt = paymentProof.name.split('.').pop();
        const fileName = `${seller.id}/featured-${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('payment-proofs')
          .upload(fileName, paymentProof);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('payment-proofs')
          .getPublicUrl(fileName);

        proofUrl = urlData.publicUrl;
      }

      const startsAt = new Date();
      const endsAt = addDays(startsAt, plan.days);

      // Create featured listing (pending if payment proof provided, active if demo)
      const { error } = await supabase
        .from('featured_listings')
        .insert({
          product_id: selectedProduct,
          seller_id: seller.id,
          position: 'homepage',
          price_paid: plan.price,
          starts_at: startsAt.toISOString(),
          ends_at: endsAt.toISOString(),
          is_active: !paymentProof, // Auto-active for demo, pending if proof uploaded
        });

      if (error) throw error;

      toast.success(
        language === 'sw' 
          ? 'Ombi la kutangazwa limetumwa! Litaangaliwa na timu yetu.' 
          : 'Featured listing request submitted! It will be reviewed by our team.'
      );

      setDialogOpen(false);
      setSelectedProduct('');
      setSelectedPlan('1week');
      setPaymentProof(null);
      setPaymentNotes('');
      fetchData();
    } catch (error) {
      console.error('Error creating listing:', error);
      toast.error(language === 'sw' ? 'Imeshindikana kuunda tangazo' : 'Failed to create listing');
    } finally {
      setSubmitting(false);
    }
  };

  const getListingStatus = (listing: FeaturedListing) => {
    const now = new Date();
    const endsAt = new Date(listing.ends_at);
    const startsAt = new Date(listing.starts_at);

    if (!listing.is_active) {
      return { label: language === 'sw' ? 'Inasubiri' : 'Pending', variant: 'secondary' as const };
    }
    if (endsAt < now) {
      return { label: language === 'sw' ? 'Imeisha' : 'Expired', variant: 'destructive' as const };
    }
    if (startsAt > now) {
      return { label: language === 'sw' ? 'Imepangwa' : 'Scheduled', variant: 'outline' as const };
    }
    return { label: language === 'sw' ? 'Inaendelea' : 'Active', variant: 'default' as const };
  };

  const getDaysRemaining = (endsAt: string) => {
    const now = new Date();
    const end = new Date(endsAt);
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-40" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" />
            {language === 'sw' ? 'Tangazo la Bidhaa' : 'Featured Listings'}
          </h1>
          <p className="text-muted-foreground">
            {language === 'sw' 
              ? 'Tangaza bidhaa zako kwenye ukurasa wa nyumbani' 
              : 'Promote your products on the homepage'}
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} disabled={products.length === 0}>
          <Sparkles className="h-4 w-4 mr-2" />
          {language === 'sw' ? 'Tangaza Bidhaa' : 'Promote Product'}
        </Button>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PRICING_PLANS.map((plan) => (
          <Card key={plan.duration} className="relative overflow-hidden">
            {plan.savings && (
              <div className="absolute top-2 right-2">
                <Badge className="bg-green-600">
                  {language === 'sw' ? `Okoa ${plan.savings}` : `Save ${plan.savings}`}
                </Badge>
              </div>
            )}
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">
                {language === 'sw' ? plan.labelSw : plan.label}
              </CardTitle>
              <CardDescription>
                {plan.days} {language === 'sw' ? 'siku za utangazaji' : 'days of promotion'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {formatCurrency(plan.price)}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {formatCurrency(Math.round(plan.price / plan.days))}/{language === 'sw' ? 'siku' : 'day'}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* No Products Warning */}
      {products.length === 0 && (
        <Card className="border-yellow-500/50 bg-yellow-500/10">
          <CardContent className="flex items-center gap-4 py-6">
            <AlertCircle className="h-8 w-8 text-yellow-600" />
            <div>
              <h3 className="font-semibold">
                {language === 'sw' ? 'Hakuna bidhaa zilizochapishwa' : 'No published products'}
              </h3>
              <p className="text-sm text-muted-foreground">
                {language === 'sw' 
                  ? 'Chapisha bidhaa angalau moja ili uweze kuitangaza' 
                  : 'Publish at least one product to promote it'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Listings */}
      <Card>
        <CardHeader>
          <CardTitle>
            {language === 'sw' ? 'Matangazo Yangu' : 'My Featured Listings'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {listings.length === 0 ? (
            <div className="text-center py-12">
              <Sparkles className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
              <p className="text-muted-foreground">
                {language === 'sw' 
                  ? 'Huna matangazo bado. Tangaza bidhaa yako kwenye ukurasa wa nyumbani!' 
                  : "You don't have any featured listings yet. Promote your products on the homepage!"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {listings.map((listing) => {
                const status = getListingStatus(listing);
                const daysRemaining = getDaysRemaining(listing.ends_at);
                
                return (
                  <div 
                    key={listing.id} 
                    className="flex items-center gap-4 p-4 bg-secondary/50 rounded-lg"
                  >
                    <img
                      src={listing.product?.images?.[0] || '/placeholder.svg'}
                      alt={listing.product?.name}
                      className="w-16 h-16 rounded-lg object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold truncate">
                        {listing.product?.name || 'Unknown Product'}
                      </h4>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        {format(new Date(listing.starts_at), 'MMM d')} - {format(new Date(listing.ends_at), 'MMM d, yyyy')}
                      </div>
                      {status.label === 'Active' && daysRemaining <= 3 && (
                        <p className="text-xs text-yellow-600 mt-1">
                          {language === 'sw' 
                            ? `Siku ${daysRemaining} zimesalia` 
                            : `${daysRemaining} days remaining`}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={status.variant}>{status.label}</Badge>
                      <div className="text-right">
                        <p className="font-semibold">{formatCurrency(Number(listing.price_paid))}</p>
                        <p className="text-xs text-muted-foreground">
                          {language === 'sw' ? 'iliyolipwa' : 'paid'}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Purchase Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              {language === 'sw' ? 'Tangaza Bidhaa' : 'Promote Product'}
            </DialogTitle>
            <DialogDescription>
              {language === 'sw' 
                ? 'Chagua bidhaa na muda wa kutangaza' 
                : 'Select a product and promotion duration'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Product Selection */}
            <div className="space-y-2">
              <Label>{language === 'sw' ? 'Chagua Bidhaa' : 'Select Product'}</Label>
              <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                <SelectTrigger>
                  <SelectValue placeholder={language === 'sw' ? 'Chagua bidhaa...' : 'Select a product...'} />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      <div className="flex items-center gap-2">
                        <img 
                          src={product.images?.[0] || '/placeholder.svg'} 
                          alt={product.name}
                          className="w-6 h-6 rounded object-cover"
                        />
                        <span className="truncate">{product.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Duration Selection */}
            <div className="space-y-2">
              <Label>{language === 'sw' ? 'Muda wa Tangazo' : 'Promotion Duration'}</Label>
              <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRICING_PLANS.map((plan) => (
                    <SelectItem key={plan.duration} value={plan.duration}>
                      <div className="flex items-center justify-between gap-4">
                        <span>{language === 'sw' ? plan.labelSw : plan.label}</span>
                        <span className="font-semibold">{formatCurrency(plan.price)}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Payment Info */}
            <div className="bg-secondary/50 rounded-lg p-4 space-y-2">
              <h4 className="font-semibold">
                {language === 'sw' ? 'Maelezo ya Malipo' : 'Payment Details'}
              </h4>
              <p className="text-sm text-muted-foreground">
                {language === 'sw' 
                  ? 'Lipa kupitia M-Pesa, Tigo Pesa au Airtel Money kwa nambari:' 
                  : 'Pay via M-Pesa, Tigo Pesa or Airtel Money to:'}
              </p>
              <div className="bg-background rounded p-2 font-mono text-center">
                +255 XXX XXX XXX
              </div>
              <p className="text-xs text-muted-foreground">
                {language === 'sw' 
                  ? 'Pakia picha ya ushahidi wa malipo hapa chini' 
                  : 'Upload payment proof below'}
              </p>
            </div>

            {/* Payment Proof Upload */}
            <div className="space-y-2">
              <Label>{language === 'sw' ? 'Ushahidi wa Malipo' : 'Payment Proof'}</Label>
              <div className="border-2 border-dashed border-border rounded-lg p-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPaymentProof(e.target.files?.[0] || null)}
                  className="hidden"
                  id="payment-proof"
                />
                <label htmlFor="payment-proof" className="cursor-pointer">
                  {paymentProof ? (
                    <div className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-green-600" />
                      {paymentProof.name}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Upload className="h-8 w-8" />
                      <span className="text-sm">
                        {language === 'sw' ? 'Bofya kupakia' : 'Click to upload'}
                      </span>
                    </div>
                  )}
                </label>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label>{language === 'sw' ? 'Maelezo (si lazima)' : 'Notes (optional)'}</Label>
              <Textarea
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                placeholder={language === 'sw' ? 'Maelezo ya ziada...' : 'Additional notes...'}
                rows={2}
              />
            </div>

            {/* Summary */}
            {selectedPlan && (
              <div className="bg-primary/10 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <span className="font-medium">
                    {language === 'sw' ? 'Jumla ya Kulipa' : 'Total Amount'}
                  </span>
                  <span className="text-xl font-bold text-primary">
                    {formatCurrency(PRICING_PLANS.find(p => p.duration === selectedPlan)?.price || 0)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {language === 'sw' ? 'Ghairi' : 'Cancel'}
            </Button>
            <Button onClick={handlePurchase} disabled={submitting || !selectedProduct}>
              {submitting ? (
                <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  {language === 'sw' ? 'Tuma Ombi' : 'Submit Request'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SellerFeaturedListings;