import { useState, useEffect } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { Package, Truck, CheckCircle, Clock, MapPin, Phone, ArrowLeft, RefreshCw, Copy, Check, CreditCard, XCircle, AlertCircle, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useAuth } from '@/lib/auth/AuthContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { PaymentProofUpload } from '@/components/payment/PaymentProofUpload';

interface OrderItem {
  id: string;
  product_id: string;
  seller_id: string;
  quantity: number;
  price: number;
  total: number;
  status: string;
  product?: {
    name: string;
    name_sw: string | null;
    images: string[] | null;
  };
  seller?: {
    store_name: string;
    phone: string | null;
  };
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  payment_status: string | null;
  payment_method: string | null;
  subtotal: number;
  shipping_cost: number | null;
  total: number;
  shipping_address: {
    fullName: string;
    phone: string;
    region: string;
    district: string;
    street: string;
  } | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface PaymentProof {
  id: string;
  order_id: string;
  seller_id: string;
  status: string;
  amount: number;
  notes: string | null;
  created_at: string;
  reviewed_at: string | null;
  seller?: {
    store_name: string;
  };
}

const ORDER_STATUSES = [
  { key: 'pending', label: 'Order Placed', labelSw: 'Agizo Limewekwa', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', labelSw: 'Imethibitishwa', icon: CheckCircle },
  { key: 'shipped', label: 'Shipped', labelSw: 'Imesafirishwa', icon: Truck },
  { key: 'delivered', label: 'Delivered', labelSw: 'Imefikishwa', icon: Package },
];

const OrderTracking = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const orderNumberParam = searchParams.get('order');
  
  const { user } = useAuth();
  const { language, formatCurrency } = useLanguage();
  
  const [order, setOrder] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [paymentProofs, setPaymentProofs] = useState<PaymentProof[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user) {
      fetchOrder();
      setupRealtimeSubscription();
    }
  }, [user, orderId, orderNumberParam]);

  const fetchOrder = async () => {
    if (!user) return;
    setLoading(true);

    try {
      let query = supabase
        .from('orders')
        .select('*')
        .eq('buyer_id', user.id);

      if (orderId) {
        query = query.eq('id', orderId);
      } else if (orderNumberParam) {
        query = query.eq('order_number', orderNumberParam);
      } else {
        // Get most recent order
        query = query.order('created_at', { ascending: false }).limit(1);
      }

      const { data: orderData, error: orderError } = await query.single();

      if (orderError) {
        console.error('Error fetching order:', orderError);
        toast.error(language === 'sw' ? 'Agizo halipatikani' : 'Order not found');
        setLoading(false);
        return;
      }

      // Parse shipping_address if it's a string
      const parsedOrder = {
        ...orderData,
        shipping_address: typeof orderData.shipping_address === 'string' 
          ? JSON.parse(orderData.shipping_address) 
          : orderData.shipping_address
      };
      
      setOrder(parsedOrder);

      // Fetch order items with product and seller info
      const { data: itemsData } = await supabase
        .from('order_items')
        .select(`
          *,
          products:product_id (name, name_sw, images),
          sellers:seller_id (store_name, phone)
        `)
        .eq('order_id', orderData.id);

      if (itemsData) {
        const formattedItems = itemsData.map(item => ({
          ...item,
          product: item.products,
          seller: item.sellers
        }));
        setOrderItems(formattedItems);
      }

      // Fetch payment proofs for this order
      const { data: proofsData } = await supabase
        .from('payment_proofs')
        .select(`
          *,
          seller:sellers(store_name)
        `)
        .eq('order_id', orderData.id)
        .order('created_at', { ascending: false });

      if (proofsData) {
        setPaymentProofs(proofsData as unknown as PaymentProof[]);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    if (!user || !orderId) return;

    const channel = supabase
      .channel(`order-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`
        },
        (payload) => {
          console.log('Order updated:', payload);
          setOrder(prev => prev ? { ...prev, ...payload.new } : null);
          toast.success(language === 'sw' ? 'Hali ya agizo imesasishwa!' : 'Order status updated!');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const copyOrderNumber = () => {
    if (order) {
      navigator.clipboard.writeText(order.order_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success(language === 'sw' ? 'Nambari imenakiliwa!' : 'Order number copied!');
    }
  };

  const getStatusIndex = (status: string) => {
    return ORDER_STATUSES.findIndex(s => s.key === status);
  };

  const getStatusBadgeVariant = (status: string) => {
    const variants: Record<string, 'warning' | 'secondary' | 'coral' | 'success'> = {
      pending: 'warning',
      confirmed: 'secondary',
      shipped: 'coral',
      delivered: 'success',
    };
    return variants[status] || 'secondary';
  };

  const getPaymentStatusBadge = (status: string | null) => {
    if (!status) return null;
    const config: Record<string, { variant: 'warning' | 'success' | 'destructive'; label: string; labelSw: string }> = {
      pending: { variant: 'warning', label: 'Pending', labelSw: 'Inasubiri' },
      pending_cod: { variant: 'warning', label: 'Pay on Delivery', labelSw: 'Lipa Wakati wa Kupokea' },
      processing: { variant: 'warning', label: 'Processing', labelSw: 'Inashughulikiwa' },
      paid: { variant: 'success', label: 'Paid', labelSw: 'Imelipwa' },
      failed: { variant: 'destructive', label: 'Failed', labelSw: 'Imeshindwa' },
    };
    const c = config[status] || config.pending;
    return <Badge variant={c.variant}>{language === 'sw' ? c.labelSw : c.label}</Badge>;
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">{language === 'sw' ? 'Tafadhali ingia kwanza' : 'Please login first'}</h1>
          <Button asChild><Link to="/auth/login">{language === 'sw' ? 'Ingia' : 'Login'}</Link></Button>
        </div>
        <Footer />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-16">
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-64 bg-muted rounded" />
            <div className="h-48 bg-muted rounded-xl" />
            <div className="h-64 bg-muted rounded-xl" />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-16 text-center">
          <Package className="h-20 w-20 mx-auto text-muted-foreground/50 mb-6" />
          <h1 className="text-2xl font-bold mb-4">{language === 'sw' ? 'Agizo halipatikani' : 'Order not found'}</h1>
          <p className="text-muted-foreground mb-6">
            {language === 'sw' ? 'Hatukuweza kupata agizo hili.' : 'We couldn\'t find this order.'}
          </p>
          <Button asChild>
            <Link to="/dashboard">{language === 'sw' ? 'Rudi Nyumbani' : 'Go to Dashboard'}</Link>
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  const currentStatusIndex = getStatusIndex(order.status);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button variant="ghost" asChild className="mb-4">
            <Link to="/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {language === 'sw' ? 'Rudi' : 'Back'}
            </Link>
          </Button>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-bold">
                {language === 'sw' ? 'Fuatilia Agizo' : 'Track Order'}
              </h1>
              <div className="flex items-center gap-2 mt-2">
                <span className="font-mono text-lg">#{order.order_number}</span>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={copyOrderNumber}>
                  {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <Button variant="outline" onClick={fetchOrder}>
              <RefreshCw className="w-4 h-4 mr-2" />
              {language === 'sw' ? 'Sasisha' : 'Refresh'}
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Status Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5 text-primary" />
                  {language === 'sw' ? 'Hali ya Agizo' : 'Order Status'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative">
                  {/* Progress Line */}
                  <div className="absolute left-6 top-6 bottom-6 w-0.5 bg-muted" />
                  <div 
                    className="absolute left-6 top-6 w-0.5 bg-primary transition-all duration-500"
                    style={{ height: `${(currentStatusIndex / (ORDER_STATUSES.length - 1)) * 100}%` }}
                  />
                  
                  {/* Status Steps */}
                  <div className="space-y-8">
                    {ORDER_STATUSES.map((status, index) => {
                      const isCompleted = index <= currentStatusIndex;
                      const isCurrent = index === currentStatusIndex;
                      const StatusIcon = status.icon;
                      
                      return (
                        <div key={status.key} className="flex items-start gap-4 relative">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center z-10 transition-all duration-300 ${
                            isCompleted 
                              ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30' 
                              : 'bg-muted text-muted-foreground'
                          } ${isCurrent ? 'ring-4 ring-primary/20 scale-110' : ''}`}>
                            <StatusIcon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 pt-2">
                            <h3 className={`font-semibold ${isCompleted ? 'text-foreground' : 'text-muted-foreground'}`}>
                              {language === 'sw' ? status.labelSw : status.label}
                            </h3>
                            {isCurrent && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {language === 'sw' ? 'Hali ya sasa' : 'Current status'}
                              </p>
                            )}
                            {isCompleted && index === 0 && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {format(new Date(order.created_at), 'dd MMM yyyy, HH:mm')}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Order Items */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-primary" />
                  {language === 'sw' ? 'Bidhaa Zilizoagizwa' : 'Order Items'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {orderItems.map((item) => (
                    <div key={item.id} className="flex gap-4 p-4 rounded-lg bg-secondary/30">
                      <div className="h-20 w-20 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                        {item.product?.images?.[0] ? (
                          <img 
                            src={item.product.images[0]} 
                            alt={item.product.name} 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="h-8 w-8 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold truncate">
                          {language === 'sw' && item.product?.name_sw ? item.product.name_sw : item.product?.name || 'Product'}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {language === 'sw' ? 'Duka' : 'Store'}: {item.seller?.store_name || 'Unknown'}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-sm">
                            {formatCurrency(item.price)} × {item.quantity}
                          </span>
                          <span className="font-semibold">{formatCurrency(item.total)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Payment Proof Status */}
            {(order.payment_method === 'direct' || order.payment_method === 'bank') && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-primary" />
                    {language === 'sw' ? 'Hali ya Malipo' : 'Payment Status'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {paymentProofs.length > 0 ? (
                    <div className="space-y-4">
                      {paymentProofs.map((proof) => {
                        const getProofStatusConfig = (status: string) => {
                          const configs: Record<string, { variant: 'warning' | 'success' | 'destructive'; icon: React.FC<{ className?: string }>; label: string; labelSw: string; description: string; descriptionSw: string }> = {
                            pending: { 
                              variant: 'warning', 
                              icon: Clock, 
                              label: 'Under Review', 
                              labelSw: 'Inakaguliwa',
                              description: 'The seller is reviewing your payment proof.',
                              descriptionSw: 'Muuzaji anakagua ushahidi wako wa malipo.'
                            },
                            approved: { 
                              variant: 'success', 
                              icon: CheckCircle, 
                              label: 'Approved', 
                              labelSw: 'Imethibitishwa',
                              description: 'Your payment has been confirmed!',
                              descriptionSw: 'Malipo yako yamethibitishwa!'
                            },
                            rejected: { 
                              variant: 'destructive', 
                              icon: XCircle, 
                              label: 'Rejected', 
                              labelSw: 'Imekataliwa',
                              description: 'Your payment proof was rejected. Please contact the seller.',
                              descriptionSw: 'Ushahidi wako wa malipo umekataliwa. Tafadhali wasiliana na muuzaji.'
                            },
                          };
                          return configs[status] || configs.pending;
                        };

                        const config = getProofStatusConfig(proof.status);
                        const StatusIcon = config.icon;

                        return (
                          <div 
                            key={proof.id} 
                            className={`p-4 rounded-lg border ${
                              proof.status === 'approved' ? 'bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-900' :
                              proof.status === 'rejected' ? 'bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-900' :
                              'bg-amber-50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`p-2 rounded-full ${
                                proof.status === 'approved' ? 'bg-green-100 text-green-600 dark:bg-green-900/50' :
                                proof.status === 'rejected' ? 'bg-red-100 text-red-600 dark:bg-red-900/50' :
                                'bg-amber-100 text-amber-600 dark:bg-amber-900/50'
                              }`}>
                                <StatusIcon className="h-5 w-5" />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                  <h4 className="font-semibold">
                                    {language === 'sw' ? config.labelSw : config.label}
                                  </h4>
                                  <Badge variant={config.variant}>
                                    {formatCurrency(proof.amount)}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground mb-2">
                                  {proof.seller?.store_name}
                                </p>
                                <p className="text-sm">
                                  {language === 'sw' ? config.descriptionSw : config.description}
                                </p>
                                {proof.status === 'rejected' && proof.notes && (
                                  <div className="mt-2 p-2 bg-red-100 dark:bg-red-900/30 rounded text-sm">
                                    <strong>{language === 'sw' ? 'Sababu:' : 'Reason:'}</strong> {proof.notes}
                                  </div>
                                )}
                                <p className="text-xs text-muted-foreground mt-2">
                                  {format(new Date(proof.created_at), 'dd MMM yyyy, HH:mm')}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <AlertCircle className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                      <h4 className="font-medium mb-2">
                        {language === 'sw' ? 'Hakuna ushahidi wa malipo' : 'No payment proof uploaded'}
                      </h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        {language === 'sw' 
                          ? 'Bado hujapakia ushahidi wa malipo kwa agizo hili.' 
                          : "You haven't uploaded payment proof for this order yet."}
                      </p>
                      
                      {/* Get unique sellers from order items */}
                      {orderItems.length > 0 && (
                        <div className="space-y-4 text-left">
                          {Array.from(new Map(orderItems.map(item => [item.seller_id, item])).values()).map(item => (
                            <PaymentProofUpload
                              key={item.seller_id}
                              orderId={order.id}
                              sellerId={item.seller_id}
                              sellerName={item.seller?.store_name || 'Seller'}
                              amount={orderItems
                                .filter(i => i.seller_id === item.seller_id)
                                .reduce((sum, i) => sum + Number(i.total), 0)}
                              onSuccess={fetchOrder}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle>{language === 'sw' ? 'Muhtasari' : 'Summary'}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{language === 'sw' ? 'Jumla Ndogo' : 'Subtotal'}</span>
                  <span>{formatCurrency(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{language === 'sw' ? 'Usafirishaji' : 'Shipping'}</span>
                  <span>{formatCurrency(order.shipping_cost || 0)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold text-lg">
                  <span>{language === 'sw' ? 'Jumla' : 'Total'}</span>
                  <span className="text-primary">{formatCurrency(order.total)}</span>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">{language === 'sw' ? 'Hali ya Agizo' : 'Order Status'}</span>
                    <Badge variant={getStatusBadgeVariant(order.status)}>
                      {ORDER_STATUSES.find(s => s.key === order.status)?.[language === 'sw' ? 'labelSw' : 'label'] || order.status}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">{language === 'sw' ? 'Malipo' : 'Payment'}</span>
                    {getPaymentStatusBadge(order.payment_status)}
                  </div>
                  {order.payment_method && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">{language === 'sw' ? 'Njia' : 'Method'}</span>
                      <span className="uppercase">{order.payment_method}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Shipping Address */}
            {order.shipping_address && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-primary" />
                    {language === 'sw' ? 'Anwani ya Usafirishaji' : 'Shipping Address'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="font-semibold">{order.shipping_address.fullName}</p>
                  <p className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    {order.shipping_address.phone}
                  </p>
                  <p>{order.shipping_address.street}</p>
                  <p>{order.shipping_address.district}, {order.shipping_address.region}</p>
                </CardContent>
              </Card>
            )}

            {/* Need Help */}
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-6 text-center">
                <h3 className="font-semibold mb-2">
                  {language === 'sw' ? 'Unahitaji Msaada?' : 'Need Help?'}
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {language === 'sw' 
                    ? 'Wasiliana nasi kwa msaada wowote kuhusu agizo lako.' 
                    : 'Contact us for any help regarding your order.'}
                </p>
                <Button variant="outline" className="w-full" asChild>
                  <a href="mailto:support@sokotz.com">
                    {language === 'sw' ? 'Wasiliana Nasi' : 'Contact Support'}
                  </a>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default OrderTracking;
