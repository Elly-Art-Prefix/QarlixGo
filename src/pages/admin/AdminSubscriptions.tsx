import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format, addDays, addMonths, addYears } from 'date-fns';
import { Check, X, Clock, Eye } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface SubscriptionPayment {
  id: string;
  seller_id: string;
  plan_id: string;
  amount: number;
  payment_method: string | null;
  payment_proof_url: string;
  status: string;
  period_type: string;
  created_at: string;
  seller?: { store_name: string; user_id: string };
  plan?: { name: string; name_sw: string };
}

const AdminSubscriptions = () => {
  const { language, formatCurrency } = useLanguage();
  const [payments, setPayments] = useState<SubscriptionPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  useEffect(() => {
    fetchPayments();
  }, [filter]);

  const fetchPayments = async () => {
    setLoading(true);
    let query = supabase
      .from('subscription_payments')
      .select(`
        *,
        seller:sellers(store_name, user_id),
        plan:subscription_plans(name, name_sw)
      `)
      .order('created_at', { ascending: false });
    
    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data } = await query;
    if (data) setPayments(data);
    setLoading(false);
  };

  const handleApprove = async (payment: SubscriptionPayment) => {
    try {
      // Update payment status
      await supabase
        .from('subscription_payments')
        .update({ status: 'approved', reviewed_at: new Date().toISOString() })
        .eq('id', payment.id);

      // Calculate expiry date
      const expiryDate = payment.period_type === 'monthly' 
        ? addMonths(new Date(), 1)
        : addYears(new Date(), 1);

      // Update seller subscription
      await supabase
        .from('sellers')
        .update({
          subscription_plan_id: payment.plan_id,
          subscription_status: 'active',
          subscription_expires_at: expiryDate.toISOString()
        })
        .eq('id', payment.seller_id);

      // Record platform earning
      await supabase
        .from('platform_earnings')
        .insert({
          seller_id: payment.seller_id,
          earning_type: 'subscription',
          amount: payment.amount,
          description: `${payment.plan?.name} subscription (${payment.period_type})`
        });

      toast.success(language === 'sw' ? 'Usajili umeidhinishwa' : 'Subscription approved');
      fetchPayments();
    } catch (error) {
      toast.error(language === 'sw' ? 'Imeshindikana' : 'Failed to approve');
    }
  };

  const handleReject = async (paymentId: string) => {
    try {
      await supabase
        .from('subscription_payments')
        .update({ status: 'rejected', reviewed_at: new Date().toISOString() })
        .eq('id', paymentId);

      toast.success(language === 'sw' ? 'Usajili umekataliwa' : 'Subscription rejected');
      fetchPayments();
    } catch (error) {
      toast.error(language === 'sw' ? 'Imeshindikana' : 'Failed to reject');
    }
  };

  if (loading) {
    return <div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{language === 'sw' ? 'Malipo ya Usajili' : 'Subscription Payments'}</h1>
          <p className="text-muted-foreground">{language === 'sw' ? 'Thibitisha malipo ya usajili' : 'Review and approve subscription payments'}</p>
        </div>
        <div className="flex gap-2">
          {(['pending', 'approved', 'rejected', 'all'] as const).map(f => (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? (language === 'sw' ? 'Zote' : 'All') :
               f === 'pending' ? (language === 'sw' ? 'Zinasubiri' : 'Pending') :
               f === 'approved' ? (language === 'sw' ? 'Zimeidhinishwa' : 'Approved') :
               (language === 'sw' ? 'Zimekataliwa' : 'Rejected')}
            </Button>
          ))}
        </div>
      </div>

      {payments.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          {language === 'sw' ? 'Hakuna malipo' : 'No payments found'}
        </Card>
      ) : (
        <div className="space-y-4">
          {payments.map(payment => (
            <Card key={payment.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="font-medium">{payment.seller?.store_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {language === 'sw' ? payment.plan?.name_sw : payment.plan?.name} • {payment.period_type}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-bold">{formatCurrency(payment.amount)}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(payment.created_at), 'MMM d, yyyy')}
                    </p>
                  </div>

                  <Badge variant={
                    payment.status === 'approved' ? 'default' :
                    payment.status === 'rejected' ? 'destructive' : 'secondary'
                  }>
                    {payment.status === 'pending' && <Clock className="h-3 w-3 mr-1" />}
                    {payment.status === 'approved' && <Check className="h-3 w-3 mr-1" />}
                    {payment.status === 'rejected' && <X className="h-3 w-3 mr-1" />}
                    {payment.status}
                  </Badge>

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        {language === 'sw' ? 'Ushahidi' : 'Proof'}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-lg">
                      <DialogHeader>
                        <DialogTitle>{language === 'sw' ? 'Ushahidi wa Malipo' : 'Payment Proof'}</DialogTitle>
                      </DialogHeader>
                      <img src={payment.payment_proof_url} alt="Payment proof" className="w-full rounded-lg" />
                    </DialogContent>
                  </Dialog>

                  {payment.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleApprove(payment)}>
                        <Check className="h-4 w-4 mr-1" />
                        {language === 'sw' ? 'Idhinisha' : 'Approve'}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleReject(payment.id)}>
                        <X className="h-4 w-4 mr-1" />
                        {language === 'sw' ? 'Kataa' : 'Reject'}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminSubscriptions;
