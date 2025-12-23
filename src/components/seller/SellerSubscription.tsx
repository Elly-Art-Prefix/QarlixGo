import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useAuth } from '@/lib/auth/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Check, Crown, Star, Zap, Upload, Loader2 } from 'lucide-react';

interface SubscriptionPlan {
  id: string;
  name: string;
  name_sw: string;
  price_monthly: number;
  price_yearly: number;
  commission_rate: number;
  max_products: number | null;
  featured_listings: number;
  priority_support: boolean;
  advanced_analytics: boolean;
}

interface SellerSubscriptionProps {
  sellerId: string;
  currentPlanId?: string;
  subscriptionStatus?: string;
  subscriptionExpiresAt?: string;
}

export const SellerSubscription = ({ sellerId, currentPlanId, subscriptionStatus, subscriptionExpiresAt }: SellerSubscriptionProps) => {
  const { language, formatCurrency } = useLanguage();
  const { user } = useAuth();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [periodType, setPeriodType] = useState<'monthly' | 'yearly'>('monthly');
  const [paymentProof, setPaymentProof] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    const { data } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('price_monthly', { ascending: true });
    
    if (data) setPlans(data);
    setLoading(false);
  };

  const handleSubscribe = async () => {
    if (!selectedPlan || !user) return;
    
    if (selectedPlan.price_monthly === 0) {
      // Free plan - just update seller
      const { error } = await supabase
        .from('sellers')
        .update({
          subscription_plan_id: selectedPlan.id,
          subscription_status: 'active'
        })
        .eq('id', sellerId);
      
      if (error) {
        toast.error(language === 'sw' ? 'Imeshindikana' : 'Failed to update');
      } else {
        toast.success(language === 'sw' ? 'Mpango umebadilishwa' : 'Plan updated');
        setDialogOpen(false);
      }
      return;
    }

    if (!paymentProof) {
      toast.error(language === 'sw' ? 'Tafadhali pakia ushahidi wa malipo' : 'Please upload payment proof');
      return;
    }

    setSubmitting(true);
    try {
      // Upload payment proof
      const fileExt = paymentProof.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(fileName, paymentProof);
      
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(fileName);

      // Create subscription payment
      const amount = periodType === 'monthly' ? selectedPlan.price_monthly : selectedPlan.price_yearly;
      
      const { error } = await supabase
        .from('subscription_payments')
        .insert({
          seller_id: sellerId,
          plan_id: selectedPlan.id,
          amount,
          period_type: periodType,
          payment_proof_url: publicUrl,
          status: 'pending'
        });

      if (error) throw error;

      toast.success(language === 'sw' ? 'Malipo yamewasilishwa. Subiri idhini.' : 'Payment submitted. Awaiting approval.');
      setDialogOpen(false);
      setPaymentProof(null);
    } catch (error) {
      console.error('Subscription error:', error);
      toast.error(language === 'sw' ? 'Imeshindikana kuwasilisha' : 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  const getPlanIcon = (planName: string) => {
    switch (planName.toLowerCase()) {
      case 'pro': return Zap;
      case 'enterprise': return Crown;
      case 'basic': return Star;
      default: return Check;
    }
  };

  const currentPlan = plans.find(p => p.id === currentPlanId);

  if (loading) {
    return <div className="animate-pulse space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-48 bg-muted rounded-xl" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">{language === 'sw' ? 'Mpango wa Usajili' : 'Subscription Plan'}</h2>
          <p className="text-muted-foreground">
            {language === 'sw' ? 'Chagua mpango unaokufaa' : 'Choose the plan that fits your needs'}
          </p>
        </div>
        {currentPlan && (
          <Badge variant="secondary" className="text-lg px-4 py-2">
            {language === 'sw' ? `Mpango: ${currentPlan.name_sw}` : `Current: ${currentPlan.name}`}
          </Badge>
        )}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map(plan => {
          const Icon = getPlanIcon(plan.name);
          const isCurrent = plan.id === currentPlanId;
          
          return (
            <Card 
              key={plan.id} 
              className={`p-6 relative ${isCurrent ? 'ring-2 ring-primary' : ''}`}
            >
              {isCurrent && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">
                  {language === 'sw' ? 'Sasa hivi' : 'Current'}
                </Badge>
              )}
              
              <div className="text-center mb-4">
                <div className={`inline-flex p-3 rounded-xl mb-3 ${
                  plan.name === 'Free' ? 'bg-muted' :
                  plan.name === 'Basic' ? 'bg-blue-500/10 text-blue-600' :
                  plan.name === 'Pro' ? 'bg-purple-500/10 text-purple-600' :
                  'bg-amber-500/10 text-amber-600'
                }`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-lg">{language === 'sw' ? plan.name_sw : plan.name}</h3>
                <div className="mt-2">
                  <span className="text-2xl font-bold">{formatCurrency(plan.price_monthly)}</span>
                  <span className="text-muted-foreground">/{language === 'sw' ? 'mwezi' : 'mo'}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {formatCurrency(plan.price_yearly)}/{language === 'sw' ? 'mwaka' : 'yr'}
                </p>
              </div>

              <ul className="space-y-2 mb-6 text-sm">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  {plan.commission_rate}% {language === 'sw' ? 'kamisheni' : 'commission'}
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  {plan.max_products === null 
                    ? (language === 'sw' ? 'Bidhaa zisizo na kikomo' : 'Unlimited products')
                    : `${plan.max_products} ${language === 'sw' ? 'bidhaa' : 'products'}`}
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  {plan.featured_listings} {language === 'sw' ? 'matangazo bure/mwezi' : 'free featured/mo'}
                </li>
                {plan.advanced_analytics && (
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" />
                    {language === 'sw' ? 'Uchambuzi wa kina' : 'Advanced analytics'}
                  </li>
                )}
                {plan.priority_support && (
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-600" />
                    {language === 'sw' ? 'Msaada wa kipaumbele' : 'Priority support'}
                  </li>
                )}
              </ul>

              <Dialog open={dialogOpen && selectedPlan?.id === plan.id} onOpenChange={(open) => {
                setDialogOpen(open);
                if (open) setSelectedPlan(plan);
              }}>
                <DialogTrigger asChild>
                  <Button 
                    className="w-full" 
                    variant={isCurrent ? 'outline' : 'default'}
                    disabled={isCurrent}
                    onClick={() => setSelectedPlan(plan)}
                  >
                    {isCurrent 
                      ? (language === 'sw' ? 'Mpango wako' : 'Your plan') 
                      : (language === 'sw' ? 'Chagua' : 'Select')}
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>
                      {language === 'sw' ? `Jiandikishe kwa ${plan.name_sw}` : `Subscribe to ${plan.name}`}
                    </DialogTitle>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    {plan.price_monthly > 0 && (
                      <>
                        <div>
                          <Label>{language === 'sw' ? 'Kipindi' : 'Billing Period'}</Label>
                          <RadioGroup value={periodType} onValueChange={(v) => setPeriodType(v as 'monthly' | 'yearly')} className="mt-2">
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="monthly" id="monthly" />
                              <Label htmlFor="monthly">{language === 'sw' ? 'Kila mwezi' : 'Monthly'} - {formatCurrency(plan.price_monthly)}</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="yearly" id="yearly" />
                              <Label htmlFor="yearly">
                                {language === 'sw' ? 'Kila mwaka' : 'Yearly'} - {formatCurrency(plan.price_yearly)}
                                <Badge variant="secondary" className="ml-2">
                                  {language === 'sw' ? 'Okoa 20%' : 'Save 20%'}
                                </Badge>
                              </Label>
                            </div>
                          </RadioGroup>
                        </div>

                        <div>
                          <Label>{language === 'sw' ? 'Tuma malipo kupitia M-Pesa' : 'Send payment via M-Pesa'}</Label>
                          <div className="mt-2 p-4 bg-muted rounded-lg">
                            <p className="font-mono font-bold">0712 345 678</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              {language === 'sw' ? 'Kiasi' : 'Amount'}: {formatCurrency(periodType === 'monthly' ? plan.price_monthly : plan.price_yearly)}
                            </p>
                          </div>
                        </div>

                        <div>
                          <Label>{language === 'sw' ? 'Pakia ushahidi wa malipo' : 'Upload payment proof'}</Label>
                          <div className="mt-2">
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) => setPaymentProof(e.target.files?.[0] || null)}
                            />
                          </div>
                        </div>
                      </>
                    )}

                    <Button onClick={handleSubscribe} disabled={submitting} className="w-full">
                      {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      {plan.price_monthly === 0 
                        ? (language === 'sw' ? 'Badilisha kwa Bure' : 'Switch to Free')
                        : (language === 'sw' ? 'Wasilisha Malipo' : 'Submit Payment')}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
