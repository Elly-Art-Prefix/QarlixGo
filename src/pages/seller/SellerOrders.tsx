import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Package, Clock, Truck, CheckCircle, XCircle } from 'lucide-react';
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
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  total: number;
  status: string;
  created_at: string;
  product: { name: string; images: string[] };
  order: { 
    order_number: string; 
    buyer_id: string;
    shipping_address: { name?: string; city?: string } | null;
  };
}

const SellerOrders = () => {
  const { language, formatCurrency } = useLanguage();
  const { seller } = useOutletContext<{ seller: { id: string } }>();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (seller?.id) fetchOrders();
  }, [seller, filter]);

  const fetchOrders = async () => {
    let query = supabase
      .from('order_items')
      .select(`
        *,
        product:products(name, images),
        order:orders(order_number, buyer_id, shipping_address)
      `)
      .eq('seller_id', seller.id)
      .order('created_at', { ascending: false });

    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data } = await query;
    if (data) setOrders(data as unknown as OrderItem[]);
    setLoading(false);
  };

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase
      .from('order_items')
      .update({ status })
      .eq('id', id);

    if (error) {
      toast.error(language === 'sw' ? 'Imeshindikana kubadilisha' : 'Failed to update');
    } else {
      toast.success(language === 'sw' ? 'Hali imebadilishwa' : 'Status updated');
      fetchOrders();
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: 'default' | 'secondary' | 'success' | 'warning' | 'coral'; icon: React.FC<{ className?: string }> }> = {
      pending: { variant: 'warning', icon: Clock },
      confirmed: { variant: 'secondary', icon: Package },
      shipped: { variant: 'coral', icon: Truck },
      delivered: { variant: 'success', icon: CheckCircle },
      cancelled: { variant: 'default', icon: XCircle },
    };
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    
    const labels: Record<string, Record<string, string>> = {
      en: { pending: 'Pending', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' },
      sw: { pending: 'Inasubiri', confirmed: 'Imethibitishwa', shipped: 'Imesafirishwa', delivered: 'Imefikishwa', cancelled: 'Imeghairiwa' },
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
            {language === 'sw' ? 'Maagizo' : 'Orders'}
          </h1>
          <p className="text-muted-foreground">
            {orders.length} {language === 'sw' ? 'maagizo' : 'orders'}
          </p>
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{language === 'sw' ? 'Yote' : 'All'}</SelectItem>
            <SelectItem value="pending">{language === 'sw' ? 'Inasubiri' : 'Pending'}</SelectItem>
            <SelectItem value="confirmed">{language === 'sw' ? 'Imethibitishwa' : 'Confirmed'}</SelectItem>
            <SelectItem value="shipped">{language === 'sw' ? 'Imesafirishwa' : 'Shipped'}</SelectItem>
            <SelectItem value="delivered">{language === 'sw' ? 'Imefikishwa' : 'Delivered'}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="bg-card rounded-xl border border-border p-8 text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-12 text-center">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg mb-2">
            {language === 'sw' ? 'Hakuna maagizo bado' : 'No orders yet'}
          </h3>
          <p className="text-muted-foreground">
            {language === 'sw' ? 'Maagizo mapya yataonekana hapa' : 'New orders will appear here'}
          </p>
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{language === 'sw' ? 'Agizo' : 'Order'}</TableHead>
                <TableHead>{language === 'sw' ? 'Bidhaa' : 'Product'}</TableHead>
                <TableHead>{language === 'sw' ? 'Idadi' : 'Qty'}</TableHead>
                <TableHead>{language === 'sw' ? 'Jumla' : 'Total'}</TableHead>
                <TableHead>{language === 'sw' ? 'Hali' : 'Status'}</TableHead>
                <TableHead>{language === 'sw' ? 'Tarehe' : 'Date'}</TableHead>
                <TableHead>{language === 'sw' ? 'Kitendo' : 'Action'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono text-sm">
                    #{item.order?.order_number?.slice(-8)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img
                        src={item.product?.images?.[0] || 'https://via.placeholder.com/40'}
                        alt={item.product?.name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                      <span className="font-medium truncate max-w-32">{item.product?.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>{formatCurrency(item.total)}</TableCell>
                  <TableCell>{getStatusBadge(item.status)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {format(new Date(item.created_at), 'dd/MM/yyyy')}
                  </TableCell>
                  <TableCell>
                    {item.status === 'pending' && (
                      <Button size="sm" onClick={() => updateStatus(item.id, 'confirmed')}>
                        {language === 'sw' ? 'Thibitisha' : 'Confirm'}
                      </Button>
                    )}
                    {item.status === 'confirmed' && (
                      <Button size="sm" onClick={() => updateStatus(item.id, 'shipped')}>
                        {language === 'sw' ? 'Safirisha' : 'Ship'}
                      </Button>
                    )}
                    {item.status === 'shipped' && (
                      <Button size="sm" variant="outline" onClick={() => updateStatus(item.id, 'delivered')}>
                        {language === 'sw' ? 'Imefikishwa' : 'Delivered'}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default SellerOrders;