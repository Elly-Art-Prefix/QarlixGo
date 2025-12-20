import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CreditCard, CheckCircle, XCircle, Clock, Eye, Download, Image } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface PaymentProof {
  id: string;
  order_id: string;
  buyer_id: string;
  image_url: string;
  amount: number;
  notes: string | null;
  status: string;
  created_at: string;
  reviewed_at: string | null;
  order: {
    order_number: string;
    buyer_id: string;
    shipping_address: { name?: string; phone?: string } | null;
  } | null;
}

const SellerPaymentProofs = () => {
  const { language, formatCurrency } = useLanguage();
  const { seller } = useOutletContext<{ seller: { id: string } }>();
  const [proofs, setProofs] = useState<PaymentProof[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [selectedProof, setSelectedProof] = useState<PaymentProof | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (seller?.id) fetchProofs();
  }, [seller, filter]);

  const fetchProofs = async () => {
    let query = supabase
      .from('payment_proofs')
      .select(`
        *,
        order:orders(order_number, buyer_id, shipping_address)
      `)
      .eq('seller_id', seller.id)
      .order('created_at', { ascending: false });

    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching payment proofs:', error);
      toast.error(language === 'sw' ? 'Imeshindikana kupata ushahidi' : 'Failed to fetch payment proofs');
    } else {
      setProofs(data as unknown as PaymentProof[]);
    }
    setLoading(false);
  };

  const handleApprove = async (proof: PaymentProof) => {
    setActionLoading(true);
    
    const { error } = await supabase
      .from('payment_proofs')
      .update({ 
        status: 'approved',
        reviewed_at: new Date().toISOString()
      })
      .eq('id', proof.id);

    if (error) {
      toast.error(language === 'sw' ? 'Imeshindikana kuthibitisha' : 'Failed to approve');
    } else {
      // Update order payment status
      await supabase
        .from('orders')
        .update({ payment_status: 'paid' })
        .eq('id', proof.order_id);

      toast.success(language === 'sw' ? 'Malipo yamethibitishwa!' : 'Payment approved!');
      fetchProofs();
    }
    
    setActionLoading(false);
    setSelectedProof(null);
  };

  const handleReject = async (proof: PaymentProof) => {
    if (!rejectReason.trim()) {
      toast.error(language === 'sw' ? 'Tafadhali andika sababu' : 'Please provide a reason');
      return;
    }

    setActionLoading(true);
    
    const { error } = await supabase
      .from('payment_proofs')
      .update({ 
        status: 'rejected',
        notes: rejectReason,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', proof.id);

    if (error) {
      toast.error(language === 'sw' ? 'Imeshindikana kukataa' : 'Failed to reject');
    } else {
      toast.success(language === 'sw' ? 'Malipo yamekataliwa' : 'Payment rejected');
      fetchProofs();
    }
    
    setActionLoading(false);
    setSelectedProof(null);
    setRejectReason('');
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: 'default' | 'secondary' | 'success' | 'warning' | 'destructive'; icon: React.FC<{ className?: string }> }> = {
      pending: { variant: 'warning', icon: Clock },
      approved: { variant: 'success', icon: CheckCircle },
      rejected: { variant: 'destructive', icon: XCircle },
    };
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    
    const labels: Record<string, Record<string, string>> = {
      en: { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' },
      sw: { pending: 'Inasubiri', approved: 'Imethibitishwa', rejected: 'Imekataliwa' },
    };
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1 w-fit">
        <Icon className="h-3 w-3" />
        {labels[language][status] || status}
      </Badge>
    );
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            {language === 'sw' ? 'Ushahidi wa Malipo' : 'Payment Proofs'}
          </h1>
          <p className="text-muted-foreground">
            {proofs.length} {language === 'sw' ? 'ushahidi' : 'proofs'}
          </p>
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{language === 'sw' ? 'Yote' : 'All'}</SelectItem>
            <SelectItem value="pending">{language === 'sw' ? 'Inasubiri' : 'Pending'}</SelectItem>
            <SelectItem value="approved">{language === 'sw' ? 'Imethibitishwa' : 'Approved'}</SelectItem>
            <SelectItem value="rejected">{language === 'sw' ? 'Imekataliwa' : 'Rejected'}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="bg-card rounded-xl border border-border p-8 text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
        </div>
      ) : proofs.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-12 text-center">
          <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg mb-2">
            {language === 'sw' ? 'Hakuna ushahidi wa malipo' : 'No payment proofs'}
          </h3>
          <p className="text-muted-foreground">
            {language === 'sw' ? 'Ushahidi wa malipo kutoka kwa wateja utaonekana hapa' : 'Payment proofs from buyers will appear here'}
          </p>
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{language === 'sw' ? 'Agizo' : 'Order'}</TableHead>
                <TableHead>{language === 'sw' ? 'Mteja' : 'Customer'}</TableHead>
                <TableHead>{language === 'sw' ? 'Kiasi' : 'Amount'}</TableHead>
                <TableHead>{language === 'sw' ? 'Hali' : 'Status'}</TableHead>
                <TableHead>{language === 'sw' ? 'Tarehe' : 'Date'}</TableHead>
                <TableHead>{language === 'sw' ? 'Vitendo' : 'Actions'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {proofs.map((proof) => (
                <TableRow key={proof.id}>
                  <TableCell className="font-mono text-sm">
                    #{proof.order?.order_number?.slice(-8) || 'N/A'}
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{(proof.order?.shipping_address as any)?.name || 'N/A'}</p>
                      <p className="text-xs text-muted-foreground">{(proof.order?.shipping_address as any)?.phone || ''}</p>
                    </div>
                  </TableCell>
                  <TableCell className="font-semibold">{formatCurrency(proof.amount)}</TableCell>
                  <TableCell>{getStatusBadge(proof.status)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {format(new Date(proof.created_at), 'dd/MM/yyyy HH:mm')}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => setSelectedProof(proof)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        {language === 'sw' ? 'Angalia' : 'View'}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Payment Proof Detail Dialog */}
      <Dialog open={!!selectedProof} onOpenChange={() => { setSelectedProof(null); setRejectReason(''); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {language === 'sw' ? 'Ushahidi wa Malipo' : 'Payment Proof'}
            </DialogTitle>
            <DialogDescription>
              {language === 'sw' 
                ? 'Kagua ushahidi wa malipo na uchague kuthibitisha au kukataa' 
                : 'Review the payment proof and choose to approve or reject'}
            </DialogDescription>
          </DialogHeader>

          {selectedProof && (
            <div className="space-y-6">
              {/* Order Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'sw' ? 'Agizo' : 'Order'}</p>
                  <p className="font-mono font-semibold">#{selectedProof.order?.order_number?.slice(-8)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'sw' ? 'Kiasi' : 'Amount'}</p>
                  <p className="font-semibold text-lg">{formatCurrency(selectedProof.amount)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'sw' ? 'Mteja' : 'Customer'}</p>
                  <p className="font-medium">{(selectedProof.order?.shipping_address as any)?.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'sw' ? 'Hali' : 'Status'}</p>
                  {getStatusBadge(selectedProof.status)}
                </div>
              </div>

              {/* Payment Proof Image */}
              <div>
                <p className="text-sm font-medium mb-2">{language === 'sw' ? 'Picha ya Ushahidi' : 'Proof Image'}</p>
                <div className="border border-border rounded-lg overflow-hidden">
                  <img 
                    src={selectedProof.image_url} 
                    alt="Payment proof" 
                    className="w-full h-auto max-h-96 object-contain bg-muted"
                  />
                </div>
                <a 
                  href={selectedProof.image_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-2"
                >
                  <Download className="h-4 w-4" />
                  {language === 'sw' ? 'Pakua picha' : 'Download image'}
                </a>
              </div>

              {/* Buyer Notes */}
              {selectedProof.notes && selectedProof.status !== 'rejected' && (
                <div>
                  <p className="text-sm font-medium mb-2">{language === 'sw' ? 'Maelezo ya Mteja' : 'Buyer Notes'}</p>
                  <p className="text-muted-foreground bg-muted/50 p-3 rounded-lg">{selectedProof.notes}</p>
                </div>
              )}

              {/* Actions */}
              {selectedProof.status === 'pending' && (
                <div className="space-y-4 pt-4 border-t border-border">
                  <div className="flex gap-3">
                    <Button 
                      className="flex-1"
                      onClick={() => handleApprove(selectedProof)}
                      disabled={actionLoading}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      {language === 'sw' ? 'Thibitisha Malipo' : 'Approve Payment'}
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-medium">{language === 'sw' ? 'Au kataa na sababu:' : 'Or reject with reason:'}</p>
                    <Textarea
                      placeholder={language === 'sw' 
                        ? 'Eleza kwa nini unakataa malipo haya...' 
                        : 'Explain why you are rejecting this payment...'}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      rows={2}
                    />
                    <Button 
                      variant="destructive"
                      className="w-full"
                      onClick={() => handleReject(selectedProof)}
                      disabled={actionLoading || !rejectReason.trim()}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      {language === 'sw' ? 'Kataa Malipo' : 'Reject Payment'}
                    </Button>
                  </div>
                </div>
              )}

              {/* Rejection Reason */}
              {selectedProof.status === 'rejected' && selectedProof.notes && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm font-medium text-destructive mb-1">
                    {language === 'sw' ? 'Sababu ya Kukataa:' : 'Rejection Reason:'}
                  </p>
                  <p className="text-sm text-muted-foreground">{selectedProof.notes}</p>
                </div>
              )}

              {/* Reviewed timestamp */}
              {selectedProof.reviewed_at && (
                <p className="text-xs text-muted-foreground text-center">
                  {language === 'sw' ? 'Imekaguliwa:' : 'Reviewed:'} {format(new Date(selectedProof.reviewed_at), 'dd/MM/yyyy HH:mm')}
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SellerPaymentProofs;