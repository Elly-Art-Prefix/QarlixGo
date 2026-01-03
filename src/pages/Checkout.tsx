import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Phone, User, Mail, CreditCard, Truck, Loader2, Check, Smartphone, MessageCircle, Building, Package, Upload } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useCart } from '@/lib/cart/CartContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useAuth } from '@/lib/auth/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { PaymentProofUpload } from '@/components/payment/PaymentProofUpload';

interface ShippingAddress {
  fullName: string;
  phone: string;
  email: string;
  region: string;
  district: string;
  street: string;
  notes: string;
}

const REGIONS = [
  'Dar es Salaam', 'Arusha', 'Mwanza', 'Dodoma', 'Mbeya', 'Morogoro',
  'Tanga', 'Zanzibar', 'Kilimanjaro', 'Iringa', 'Kagera', 'Kigoma',
  'Mara', 'Mtwara', 'Pwani', 'Rukwa', 'Ruvuma', 'Shinyanga',
  'Singida', 'Tabora', 'Lindi', 'Geita', 'Katavi', 'Njombe', 'Simiyu', 'Songwe'
];

const SHIPPING_COSTS: Record<string, number> = {
  'Dar es Salaam': 3000,
  'Arusha': 8000,
  'Mwanza': 10000,
  'Dodoma': 7000,
  'Mbeya': 12000,
  'default': 10000
};

const Checkout = () => {
  const navigate = useNavigate();
  const { items, totalPrice, clearCart } = useCart();
  const { language } = useLanguage();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'shipping' | 'payment' | 'confirmation' | 'processing'>('shipping');
  const [paymentMethod, setPaymentMethod] = useState<'clickpesa' | 'direct' | 'whatsapp' | 'bank' | 'pickup' | 'cod'>('clickpesa');
  const [clickpesaLoading, setClickpesaLoading] = useState(false);
  const [clickpesaPhone, setClickpesaPhone] = useState('');
  const [selectedMobileNetwork, setSelectedMobileNetwork] = useState<'mpesa' | 'tigopesa' | 'airtel' | 'halopesa'>('mpesa');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [orderId, setOrderId] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string>('');
  const [ussdSent, setUssdSent] = useState(false);
  
  // Store seller info for confirmation page
  interface SellerPaymentInfo {
    id: string;
    store_name: string;
    mpesa_number: string | null;
    tigopesa_number: string | null;
    airtel_number: string | null;
    halopesa_number: string | null;
    whatsapp_number: string | null;
    bank_name: string | null;
    bank_account_number: string | null;
    bank_account_name: string | null;
    accepts_pickup: boolean | null;
    location: string | null;
    phone: string | null;
    itemsTotal: number; // Amount for this seller
  }
  const [sellerPaymentInfo, setSellerPaymentInfo] = useState<SellerPaymentInfo[]>([]);
  
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    fullName: '',
    phone: '',
    email: '',
    region: '',
    district: '',
    street: '',
    notes: ''
  });

  // Redirect if cart is empty
  useEffect(() => {
    if (items.length === 0 && !orderId) {
      navigate('/cart');
    }
  }, [items, navigate, orderId]);

  // Pre-fill user info
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, email, phone')
        .eq('id', user.id)
        .single();

      if (profile) {
        setShippingAddress(prev => ({
          ...prev,
          fullName: profile.full_name || '',
          email: profile.email || user.email || '',
          phone: profile.phone || ''
        }));
        setPaymentPhone(profile.phone || '');
      }
    };

    fetchProfile();
  }, [user]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-TZ', {
      style: 'currency',
      currency: 'TZS',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const getShippingCost = () => {
    return SHIPPING_COSTS[shippingAddress.region] || SHIPPING_COSTS.default;
  };

  const grandTotal = totalPrice + (shippingAddress.region ? getShippingCost() : 0);

  const generateOrderNumber = () => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `STZ-${timestamp}-${random}`;
  };

  const handleShippingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!shippingAddress.fullName || !shippingAddress.phone || !shippingAddress.region || !shippingAddress.street) {
      toast.error(language === 'sw' ? 'Tafadhali jaza sehemu zote zinazohitajika' : 'Please fill in all required fields');
      return;
    }

    setStep('payment');
  };

  // Initiate ClickPesa USSD Push payment
  const initiateClickPesaPayment = async (createdOrderId: string, amount: number) => {
    const phoneToUse = clickpesaPhone || shippingAddress.phone;
    
    if (!phoneToUse) {
      toast.error(language === 'sw' ? 'Tafadhali weka namba ya simu' : 'Please enter phone number');
      return false;
    }

    setClickpesaLoading(true);
    
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('id', user!.id)
        .single();

      const { data, error } = await supabase.functions.invoke('clickpesa-payment', {
        body: {
          orderId: createdOrderId,
          amount: amount,
          phoneNumber: phoneToUse,
          paymentMethod: selectedMobileNetwork,
          customerName: profile?.full_name || shippingAddress.fullName,
          customerEmail: profile?.email || shippingAddress.email,
        },
      });

      if (error) {
        // Supabase may not always expose the response body for non-2xx; keep a clean fallback message.
        const msg = error instanceof Error ? error.message : 'Failed to send payment request';
        throw new Error(msg);
      }

      if (data?.success) {
        setUssdSent(true);
        toast.success(
          language === 'sw'
            ? '✅ Ombi la malipo limetumwa! Angalia simu yako na weka PIN.'
            : '✅ Payment request sent! Check your phone and enter PIN.'
        );
        return true;
      }

      // When the backend returns { success:false, error:"..." } we surface that exact message.
      throw new Error((data && 'error' in data ? (data as any).error : null) || 'Payment initiation failed');
    } catch (error) {
      console.error('ClickPesa error:', error);

      const raw = error instanceof Error ? error.message : String(error);
      const match = raw.match(/"error":"([^"]+)"/);
      const extracted = match?.[1] || raw;

      toast.error(
        language === 'sw'
          ? (extracted ? `Imeshindwa: ${extracted}` : 'Imeshindwa kutuma ombi la malipo. Jaribu tena.')
          : (extracted || 'Failed to send payment request. Please try again.')
      );
      return false;
    } finally {
      setClickpesaLoading(false);
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error(language === 'sw' ? 'Tafadhali ingia kwanza' : 'Please log in first');
      navigate('/auth/login');
      return;
    }

    // Validate phone for clickpesa
    if (paymentMethod === 'clickpesa') {
      const phoneToUse = clickpesaPhone || shippingAddress.phone;
      if (!phoneToUse) {
        toast.error(language === 'sw' ? 'Tafadhali weka namba ya simu' : 'Please enter phone number');
        return;
      }
    }

    setLoading(true);

    try {
      // Create order
      const newOrderNumber = generateOrderNumber();
      setOrderNumber(newOrderNumber);
      const shippingCost = getShippingCost();

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          buyer_id: user.id,
          order_number: newOrderNumber,
          subtotal: totalPrice,
          shipping_cost: shippingCost,
          total: grandTotal,
          status: 'pending',
          payment_status: 'pending',
          payment_method: paymentMethod === 'clickpesa' ? selectedMobileNetwork : paymentMethod,
          shipping_address: {
            fullName: shippingAddress.fullName,
            phone: shippingAddress.phone,
            email: shippingAddress.email,
            region: shippingAddress.region,
            district: shippingAddress.district,
            street: shippingAddress.street,
            notes: shippingAddress.notes
          },
          notes: shippingAddress.notes
        })
        .select()
        .single();

      if (orderError) {
        console.error('Order creation error:', orderError);
        throw new Error('Failed to create order');
      }

      // Create order items - only include items with valid seller_id
      const validOrderItems = items
        .filter(item => item.sellerId)
        .map(item => ({
          order_id: order.id,
          product_id: item.productId,
          seller_id: item.sellerId!,
          quantity: item.quantity,
          price: item.price,
          total: item.price * item.quantity,
          status: 'pending'
        }));

      if (validOrderItems.length > 0) {
        const { error: itemsError } = await supabase
          .from('order_items')
          .insert(validOrderItems);

        if (itemsError) {
          console.error('Order items error:', itemsError);
        }
      }

      setOrderId(order.id);

      // Fetch seller payment info for all sellers in the order
      const sellerIds = [...new Set(items.filter(i => i.sellerId).map(i => i.sellerId!))];
      if (sellerIds.length > 0) {
        const { data: sellers } = await supabase
          .from('sellers')
          .select('id, store_name, mpesa_number, tigopesa_number, airtel_number, halopesa_number, whatsapp_number, bank_name, bank_account_number, bank_account_name, accepts_pickup, location, phone')
          .in('id', sellerIds);
        
        if (sellers) {
          // Calculate each seller's total from items
          const sellersWithTotals = sellers.map(seller => {
            const sellerItems = items.filter(item => item.sellerId === seller.id);
            const itemsTotal = sellerItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            return { ...seller, itemsTotal };
          });
          setSellerPaymentInfo(sellersWithTotals);
        }
      }

      // If ClickPesa, initiate USSD push payment
      if (paymentMethod === 'clickpesa') {
        setStep('processing');
        const paymentInitiated = await initiateClickPesaPayment(order.id, grandTotal);
        
        if (paymentInitiated) {
          // Send email notifications to sellers
          try {
            await supabase.functions.invoke('notify-seller-order', {
              body: { orderId: order.id }
            });
          } catch (notifyError) {
            console.error('Failed to send seller notifications:', notifyError);
          }
          
          clearCart();
          // Stay on processing page - user needs to complete USSD
        } else {
          // Payment initiation failed, go back to payment step
          setStep('payment');
        }
      } else {
        // For other payment methods, update order status and show confirmation
        const { error: updateError } = await supabase
          .from('orders')
          .update({
            status: 'confirmed',
            payment_status: paymentMethod === 'cod' ? 'pending_cod' : 'pending_direct'
          })
          .eq('id', order.id);

        if (updateError) {
          console.error('Order update error:', updateError);
        }

        // Send email notifications to sellers
        try {
          await supabase.functions.invoke('notify-seller-order', {
            body: { orderId: order.id }
          });
        } catch (notifyError) {
          console.error('Failed to send seller notifications:', notifyError);
        }

        clearCart();
        setStep('confirmation');
        toast.success(language === 'sw' ? 'Agizo limewekwa!' : 'Order placed successfully!');
      }

    } catch (error) {
      console.error('Checkout error:', error);
      toast.error(error instanceof Error ? error.message : 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  // Processing USSD Payment Step
  if (step === 'processing') {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 py-8 md:py-16">
          <Card className="max-w-lg mx-auto p-6 md:p-8">
            <div className="text-center mb-8">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center animate-pulse">
                <Smartphone className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-2xl font-display font-bold mb-2">
                {language === 'sw' ? 'Angalia Simu Yako!' : 'Check Your Phone!'}
              </h1>
              <p className="text-muted-foreground mb-4">
                {language === 'sw' 
                  ? 'Ombi la malipo limetumwa kwenye simu yako' 
                  : 'Payment request sent to your phone'}
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-muted rounded-full text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                {language === 'sw' ? 'Inasubiri...' : 'Waiting for confirmation...'}
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-primary/10 border border-primary/30 rounded-lg p-4">
                <h3 className="font-medium text-primary mb-2">
                  {language === 'sw' ? 'Jinsi ya kukamilisha:' : 'How to complete:'}
                </h3>
                <ol className="text-sm text-muted-foreground space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">1</span>
                    {language === 'sw' ? 'Angalia ujumbe wa USSD kwenye simu yako' : 'Check the USSD prompt on your phone'}
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">2</span>
                    {language === 'sw' ? 'Weka PIN yako ya Mobile Money' : 'Enter your Mobile Money PIN'}
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">3</span>
                    {language === 'sw' ? 'Thibitisha malipo' : 'Confirm the payment'}
                  </li>
                </ol>
              </div>

              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'sw' ? 'Kiasi' : 'Amount'}</p>
                  <p className="text-xl font-bold text-primary">{formatPrice(grandTotal)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">{language === 'sw' ? 'Agizo' : 'Order'}</p>
                  <p className="font-mono text-sm">{orderNumber}</p>
                </div>
              </div>

              <div className="pt-4 flex flex-col gap-3">
                <Button 
                  onClick={() => setStep('confirmation')} 
                  className="w-full"
                >
                  <Check className="w-4 h-4 mr-2" />
                  {language === 'sw' ? 'Nimekamilisha Malipo' : 'I have completed payment'}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    if (orderId) {
                      initiateClickPesaPayment(orderId, grandTotal);
                    }
                  }}
                  disabled={clickpesaLoading}
                >
                  {clickpesaLoading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Smartphone className="w-4 h-4 mr-2" />
                  )}
                  {language === 'sw' ? 'Tuma Ombi Tena' : 'Resend Request'}
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  {language === 'sw' 
                    ? 'Ukishakamilisha malipo, bofya kitufe cha juu' 
                    : 'Once you complete payment, click the button above'}
                </p>
              </div>
            </div>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  if (step === 'confirmation') {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 py-8 md:py-16">
          <Card className="max-w-2xl mx-auto p-6 md:p-8">
            <div className="text-center mb-8">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                <Check className="w-10 h-10 text-primary" />
              </div>
              <h1 className="text-2xl font-display font-bold mb-2">
                {language === 'sw' ? 'Agizo Limewekwa!' : 'Order Placed!'}
              </h1>
              <p className="text-muted-foreground">
                {language === 'sw' ? `Namba ya agizo: ${orderNumber}` : `Order number: ${orderNumber}`}
              </p>
            </div>

            {/* Payment Instructions based on method */}
            <div className="mb-8 space-y-4">
              <h2 className="font-semibold text-lg border-b pb-2">
                {language === 'sw' ? 'Hatua Zinazofuata' : 'Next Steps'}
              </h2>
              
              {/* Multi-seller notice */}
              {sellerPaymentInfo.length > 1 && (
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4 text-sm">
                  <p className="font-medium text-amber-800 dark:text-amber-200">
                    {language === 'sw' 
                      ? `Agizo lako lina bidhaa kutoka kwa wauzaji ${sellerPaymentInfo.length}` 
                      : `Your order contains items from ${sellerPaymentInfo.length} sellers`}
                  </p>
                  <p className="text-amber-700 dark:text-amber-300 mt-1">
                    {language === 'sw' 
                      ? 'Tafadhali lipa kila muuzaji kiasi chake' 
                      : 'Please pay each seller their respective amount'}
                  </p>
                </div>
              )}
              
              {paymentMethod === 'direct' && sellerPaymentInfo.length > 0 && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {language === 'sw' 
                      ? 'Tuma malipo moja kwa moja kwa muuzaji kupitia pesa kwa simu:' 
                      : 'Send payment directly to seller(s) via mobile money:'}
                  </p>
                  {sellerPaymentInfo.map(seller => {
                    const hasMobileMoney = seller.mpesa_number || seller.tigopesa_number || seller.airtel_number || seller.halopesa_number;
                    if (!hasMobileMoney) return null;
                    
                    return (
                      <div key={seller.id} className="bg-muted/50 rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="font-medium">{seller.store_name}</p>
                          <p className="text-primary font-semibold">{formatPrice(seller.itemsTotal)}</p>
                        </div>
                        
                        <div className="grid gap-2">
                          {seller.mpesa_number && (
                            <div className="flex items-center gap-3 p-2 bg-background rounded">
                              <span className="text-xs font-medium text-green-600 bg-green-100 px-2 py-0.5 rounded">M-Pesa</span>
                              <span className="font-mono">{seller.mpesa_number}</span>
                            </div>
                          )}
                          {seller.tigopesa_number && (
                            <div className="flex items-center gap-3 p-2 bg-background rounded">
                              <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-0.5 rounded">Tigo-Pesa</span>
                              <span className="font-mono">{seller.tigopesa_number}</span>
                            </div>
                          )}
                          {seller.airtel_number && (
                            <div className="flex items-center gap-3 p-2 bg-background rounded">
                              <span className="text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded">Airtel</span>
                              <span className="font-mono">{seller.airtel_number}</span>
                            </div>
                          )}
                          {seller.halopesa_number && (
                            <div className="flex items-center gap-3 p-2 bg-background rounded">
                              <span className="text-xs font-medium text-orange-600 bg-orange-100 px-2 py-0.5 rounded">Halopesa</span>
                              <span className="font-mono">{seller.halopesa_number}</span>
                            </div>
                          )}
                        </div>
                        
                        <p className="text-xs text-muted-foreground">
                          {language === 'sw' ? `Weka namba ya agizo: ${orderNumber}` : `Include order number: ${orderNumber}`}
                        </p>
                      </div>
                    );
                  })}
                  
                  {/* Payment proof upload section */}
                  {orderId && (
                    <div className="mt-6 pt-4 border-t space-y-4">
                      <div className="flex items-center gap-2">
                        <Upload className="w-5 h-5 text-primary" />
                        <h3 className="font-medium">
                          {language === 'sw' ? 'Pakia Ushahidi wa Malipo' : 'Upload Payment Proof'}
                        </h3>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {language === 'sw' 
                          ? 'Pakia screenshot ya malipo ili muuzaji athibitishe' 
                          : 'Upload payment screenshot so the seller can verify'}
                      </p>
                      {sellerPaymentInfo.map(seller => (
                        <PaymentProofUpload
                          key={seller.id}
                          orderId={orderId}
                          sellerId={seller.id}
                          sellerName={seller.store_name}
                          amount={seller.itemsTotal}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {paymentMethod === 'whatsapp' && sellerPaymentInfo.length > 0 && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {language === 'sw' 
                      ? 'Wasiliana na muuzaji kupitia WhatsApp kukamilisha malipo:' 
                      : 'Contact seller(s) via WhatsApp to complete payment:'}
                  </p>
                  {sellerPaymentInfo.map(seller => (
                    seller.whatsapp_number && (
                      <div key={seller.id} className="bg-muted/50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <p className="font-medium">{seller.store_name}</p>
                          <p className="text-primary font-semibold">{formatPrice(seller.itemsTotal)}</p>
                        </div>
                        <a 
                          href={`https://wa.me/${seller.whatsapp_number}?text=${encodeURIComponent(`Hi, I placed order ${orderNumber} for ${formatPrice(seller.itemsTotal)} and would like to complete the payment.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#25D366] text-white rounded-lg hover:bg-[#128C7E] transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          {language === 'sw' ? 'Fungua WhatsApp' : 'Open WhatsApp'}
                        </a>
                      </div>
                    )
                  ))}
                </div>
              )}

              {paymentMethod === 'bank' && sellerPaymentInfo.length > 0 && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {language === 'sw' 
                      ? 'Tuma malipo kwa akaunti ya benki ya muuzaji:' 
                      : 'Transfer payment to seller bank account:'}
                  </p>
                  {sellerPaymentInfo.map(seller => (
                    seller.bank_name && (
                      <div key={seller.id} className="bg-muted/50 rounded-lg p-4 space-y-2">
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-medium">{seller.store_name}</p>
                          <p className="text-primary font-semibold">{formatPrice(seller.itemsTotal)}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <span className="text-muted-foreground">{language === 'sw' ? 'Benki:' : 'Bank:'}</span>
                          <span className="font-medium">{seller.bank_name}</span>
                          <span className="text-muted-foreground">{language === 'sw' ? 'Akaunti:' : 'Account:'}</span>
                          <span className="font-mono">{seller.bank_account_number}</span>
                          <span className="text-muted-foreground">{language === 'sw' ? 'Jina:' : 'Name:'}</span>
                          <span>{seller.bank_account_name}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          {language === 'sw' ? `Weka namba ya agizo: ${orderNumber}` : `Reference: ${orderNumber}`}
                        </p>
                      </div>
                    )
                  ))}
                  
                  {/* Payment proof upload section */}
                  {orderId && (
                    <div className="mt-6 pt-4 border-t space-y-4">
                      <div className="flex items-center gap-2">
                        <Upload className="w-5 h-5 text-primary" />
                        <h3 className="font-medium">
                          {language === 'sw' ? 'Pakia Ushahidi wa Malipo' : 'Upload Payment Proof'}
                        </h3>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {language === 'sw' 
                          ? 'Pakia screenshot ya malipo ili muuzaji athibitishe' 
                          : 'Upload payment screenshot so the seller can verify'}
                      </p>
                      {sellerPaymentInfo.map(seller => (
                        <PaymentProofUpload
                          key={seller.id}
                          orderId={orderId}
                          sellerId={seller.id}
                          sellerName={seller.store_name}
                          amount={seller.itemsTotal}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {paymentMethod === 'pickup' && sellerPaymentInfo.length > 0 && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {language === 'sw' 
                      ? 'Chukua bidhaa na lipa dukani:' 
                      : 'Pick up items and pay at store:'}
                  </p>
                  {sellerPaymentInfo.map(seller => (
                    <div key={seller.id} className="bg-muted/50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium">{seller.store_name}</p>
                        <p className="text-primary font-semibold">{formatPrice(seller.itemsTotal)}</p>
                      </div>
                      {seller.location && (
                        <div className="flex items-center gap-2 mt-2 text-sm">
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                          <span>{seller.location}</span>
                        </div>
                      )}
                      {seller.phone && (
                        <div className="flex items-center gap-2 mt-1 text-sm">
                          <Phone className="w-4 h-4 text-muted-foreground" />
                          <span>{seller.phone}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {paymentMethod === 'cod' && (
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm">
                    {language === 'sw' 
                      ? 'Utawasiliana na kulipia wakati bidhaa zinapofika.' 
                      : 'You will be contacted and pay when products arrive.'}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <Button asChild className="w-full">
                <Link to="/dashboard">
                  {language === 'sw' ? 'Angalia Maagizo' : 'View Orders'}
                </Link>
              </Button>
              <Button variant="outline" asChild className="w-full">
                <Link to="/products">
                  {language === 'sw' ? 'Endelea Kununua' : 'Continue Shopping'}
                </Link>
              </Button>
            </div>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Button variant="ghost" onClick={() => step === 'payment' ? setStep('shipping') : navigate('/cart')} className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {language === 'sw' ? 'Rudi' : 'Back'}
          </Button>
          <h1 className="text-3xl font-display font-bold">
            {language === 'sw' ? 'Maliza Ununuzi' : 'Checkout'}
          </h1>
          
          {/* Progress Steps */}
          <div className="flex items-center gap-4 mt-4">
            <div className={`flex items-center gap-2 ${step === 'shipping' ? 'text-primary' : 'text-muted-foreground'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step === 'shipping' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                1
              </div>
              <span className="hidden sm:inline">{language === 'sw' ? 'Anwani' : 'Shipping'}</span>
            </div>
            <div className="flex-1 h-px bg-border" />
            <div className={`flex items-center gap-2 ${step === 'payment' ? 'text-primary' : 'text-muted-foreground'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step === 'payment' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                2
              </div>
              <span className="hidden sm:inline">{language === 'sw' ? 'Malipo' : 'Payment'}</span>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2">
            {step === 'shipping' && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  {language === 'sw' ? 'Anwani ya Usafirishaji' : 'Shipping Address'}
                </h2>
                <form onSubmit={handleShippingSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="fullName">
                        {language === 'sw' ? 'Jina Kamili' : 'Full Name'} *
                      </Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="fullName"
                          className="pl-10"
                          value={shippingAddress.fullName}
                          onChange={(e) => setShippingAddress(prev => ({ ...prev, fullName: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">
                        {language === 'sw' ? 'Namba ya Simu' : 'Phone Number'} *
                      </Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="phone"
                          type="tel"
                          className="pl-10"
                          placeholder="0712 345 678"
                          value={shippingAddress.phone}
                          onChange={(e) => setShippingAddress(prev => ({ ...prev, phone: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">
                      {language === 'sw' ? 'Barua Pepe' : 'Email'} ({language === 'sw' ? 'si lazima' : 'optional'})
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        className="pl-10"
                        value={shippingAddress.email}
                        onChange={(e) => setShippingAddress(prev => ({ ...prev, email: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="region">
                        {language === 'sw' ? 'Mkoa' : 'Region'} *
                      </Label>
                      <select
                        id="region"
                        className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                        value={shippingAddress.region}
                        onChange={(e) => setShippingAddress(prev => ({ ...prev, region: e.target.value }))}
                        required
                      >
                        <option value="">{language === 'sw' ? 'Chagua Mkoa' : 'Select Region'}</option>
                        {REGIONS.map(region => (
                          <option key={region} value={region}>{region}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="district">
                        {language === 'sw' ? 'Wilaya' : 'District'}
                      </Label>
                      <Input
                        id="district"
                        value={shippingAddress.district}
                        onChange={(e) => setShippingAddress(prev => ({ ...prev, district: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="street">
                      {language === 'sw' ? 'Mtaa / Anwani Kamili' : 'Street / Full Address'} *
                    </Label>
                    <Textarea
                      id="street"
                      placeholder={language === 'sw' ? 'Mfano: Mtaa wa Kijitonyama, Karibu na...' : 'E.g.: Kijitonyama Street, Near...'}
                      value={shippingAddress.street}
                      onChange={(e) => setShippingAddress(prev => ({ ...prev, street: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">
                      {language === 'sw' ? 'Maelezo ya Ziada' : 'Delivery Notes'} ({language === 'sw' ? 'si lazima' : 'optional'})
                    </Label>
                    <Textarea
                      id="notes"
                      placeholder={language === 'sw' ? 'Maelekezo mengine ya usafirishaji...' : 'Additional delivery instructions...'}
                      value={shippingAddress.notes}
                      onChange={(e) => setShippingAddress(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>

                  <Button type="submit" className="w-full" size="lg">
                    {language === 'sw' ? 'Endelea na Malipo' : 'Continue to Payment'}
                  </Button>
                </form>
              </Card>
            )}

            {step === 'payment' && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-primary" />
                  {language === 'sw' ? 'Njia ya Malipo' : 'Payment Method'}
                </h2>
                
                {/* Info Banner */}
                <div className="mb-6 p-3 bg-primary/10 border border-primary/30 rounded-lg">
                  <p className="text-sm text-primary font-medium">
                    💡 {language === 'sw' ? 'Lipa moja kwa moja kwa muuzaji - hakuna ada za ziada!' : 'Pay directly to seller - no extra fees!'}
                  </p>
                </div>

                <form onSubmit={handlePaymentSubmit} className="space-y-6">
                  <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as any)}>
                    {/* ClickPesa Mobile Money - Recommended */}
                    <div className={`border-2 rounded-lg p-4 cursor-pointer transition-colors ${paymentMethod === 'clickpesa' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="clickpesa" id="clickpesa" />
                        <Label htmlFor="clickpesa" className="flex-1 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
                              <Smartphone className="w-6 h-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <p className="font-medium">{language === 'sw' ? 'Lipa na Simu' : 'Mobile Money'}</p>
                                <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full font-medium">
                                  {language === 'sw' ? 'Haraka' : 'Instant'}
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                M-Pesa, Tigo-Pesa, Airtel Money, Halopesa
                              </p>
                            </div>
                          </div>
                        </Label>
                      </div>
                      
                      {paymentMethod === 'clickpesa' && (
                        <div className="mt-4 pl-7 space-y-3">
                          <Label className="text-sm font-medium">
                            {language === 'sw' ? 'Chagua Mtandao' : 'Select Network'}
                          </Label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {[
                              { id: 'mpesa', label: 'M-Pesa', color: 'bg-green-600' },
                              { id: 'tigopesa', label: 'Tigo-Pesa', color: 'bg-blue-600' },
                              { id: 'airtel', label: 'Airtel', color: 'bg-red-600' },
                              { id: 'halopesa', label: 'Halopesa', color: 'bg-orange-600' }
                            ].map(network => (
                              <button
                                key={network.id}
                                type="button"
                                onClick={() => setSelectedMobileNetwork(network.id as any)}
                                className={`p-3 text-sm font-medium border-2 rounded-lg transition-all ${
                                  selectedMobileNetwork === network.id 
                                    ? `border-primary ${network.color} text-white` 
                                    : 'border-border hover:border-primary/50 bg-background'
                                }`}
                              >
                                {network.label}
                              </button>
                            ))}
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="clickpesaPhone" className="text-sm">
                              {language === 'sw' ? 'Namba ya Simu' : 'Phone Number'} *
                            </Label>
                            <Input
                              id="clickpesaPhone"
                              type="tel"
                              placeholder="0712 345 678"
                              value={clickpesaPhone || shippingAddress.phone}
                              onChange={(e) => setClickpesaPhone(e.target.value)}
                              className="font-mono"
                            />
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Smartphone className="w-3 h-3" />
                              {language === 'sw' 
                                ? 'Utapokea ombi la USSD kwenye simu yako. Weka PIN kukamilisha.' 
                                : 'You will receive a USSD prompt on your phone. Enter PIN to complete.'}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Direct to Seller (Manual M-Pesa) */}
                    <div className={`border rounded-lg p-4 cursor-pointer transition-colors ${paymentMethod === 'direct' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="direct" id="direct" />
                        <Label htmlFor="direct" className="flex-1 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-[#E20613] rounded-lg flex items-center justify-center text-white font-bold text-xs">
                              M-PESA
                            </div>
                            <div>
                              <p className="font-medium">{language === 'sw' ? 'Lipa Moja kwa Moja' : 'Pay Direct to Seller'}</p>
                              <p className="text-sm text-muted-foreground">
                                {language === 'sw' ? 'Pata namba ya M-Pesa ya muuzaji' : 'Get seller M-Pesa number after order'}
                              </p>
                            </div>
                          </div>
                        </Label>
                      </div>
                    </div>

                    {/* WhatsApp */}
                    <div className={`border rounded-lg p-4 cursor-pointer transition-colors ${paymentMethod === 'whatsapp' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="whatsapp" id="whatsapp" />
                        <Label htmlFor="whatsapp" className="flex-1 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-[#25D366] rounded-lg flex items-center justify-center">
                              <MessageCircle className="w-6 h-6 text-white" />
                            </div>
                            <div>
                              <p className="font-medium">WhatsApp</p>
                              <p className="text-sm text-muted-foreground">
                                {language === 'sw' ? 'Wasiliana na muuzaji kupitia WhatsApp' : 'Contact seller via WhatsApp to pay'}
                              </p>
                            </div>
                          </div>
                        </Label>
                      </div>
                    </div>

                    {/* Bank Transfer */}
                    <div className={`border rounded-lg p-4 cursor-pointer transition-colors ${paymentMethod === 'bank' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="bank" id="bank" />
                        <Label htmlFor="bank" className="flex-1 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                              <Building className="w-6 h-6 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="font-medium">{language === 'sw' ? 'Uhawilishaji wa Benki' : 'Bank Transfer'}</p>
                              <p className="text-sm text-muted-foreground">
                                {language === 'sw' ? 'Pata taarifa za benki ya muuzaji' : 'Get seller bank details after order'}
                              </p>
                            </div>
                          </div>
                        </Label>
                      </div>
                    </div>

                    {/* Pay on Pickup */}
                    <div className={`border rounded-lg p-4 cursor-pointer transition-colors ${paymentMethod === 'pickup' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="pickup" id="pickup" />
                        <Label htmlFor="pickup" className="flex-1 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                              <Package className="w-6 h-6 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="font-medium">{language === 'sw' ? 'Chukua na Lipa' : 'Pay on Pickup'}</p>
                              <p className="text-sm text-muted-foreground">
                                {language === 'sw' ? 'Chukua bidhaa dukani na ulipe' : 'Pick up at store and pay there'}
                              </p>
                            </div>
                          </div>
                        </Label>
                      </div>
                    </div>

                    {/* Cash on Delivery */}
                    <div className={`border rounded-lg p-4 cursor-pointer transition-colors ${paymentMethod === 'cod' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                      <div className="flex items-center gap-3">
                        <RadioGroupItem value="cod" id="cod" />
                        <Label htmlFor="cod" className="flex-1 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                              <Truck className="w-6 h-6 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="font-medium">
                                {language === 'sw' ? 'Lipa Wakati wa Kupokea' : 'Cash on Delivery'}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {language === 'sw' ? 'Lipa taslimu wakati bidhaa zinapofika' : 'Pay cash when products arrive'}
                              </p>
                            </div>
                          </div>
                        </Label>
                      </div>
                    </div>
                  </RadioGroup>

                  {/* Shipping Address Summary */}
                  <div className="bg-muted/50 rounded-lg p-4">
                    <h3 className="font-medium mb-2">{language === 'sw' ? 'Anwani ya Usafirishaji' : 'Shipping To'}</h3>
                    <p className="text-sm text-muted-foreground">
                      {shippingAddress.fullName}<br />
                      {shippingAddress.street}<br />
                      {shippingAddress.district && `${shippingAddress.district}, `}{shippingAddress.region}<br />
                      {shippingAddress.phone}
                    </p>
                  </div>

                  <Button type="submit" className="w-full" size="lg" disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {language === 'sw' ? 'Inachakata...' : 'Processing...'}
                      </>
                    ) : (
                      <>
                        {paymentMethod === 'cod' 
                          ? (language === 'sw' ? 'Weka Agizo' : 'Place Order')
                          : (language === 'sw' ? 'Lipa Sasa' : 'Pay Now')
                        }
                        {' - '}{formatPrice(grandTotal)}
                      </>
                    )}
                  </Button>
                </form>
              </Card>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <Card className="p-6 sticky top-24">
              <h2 className="text-xl font-display font-bold mb-4">
                {language === 'sw' ? 'Muhtasari wa Agizo' : 'Order Summary'}
              </h2>

              {/* Items */}
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {items.map((item) => (
                  <div key={item.productId} className="flex gap-3">
                    <div className="w-12 h-12 rounded bg-muted flex-shrink-0 overflow-hidden">
                      {item.image && (
                        <img src={item.image} alt={item.productName} className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">x{item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium">{formatPrice(item.price * item.quantity)}</p>
                  </div>
                ))}
              </div>

              <Separator className="my-4" />

              {/* Totals */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{language === 'sw' ? 'Jumla Ndogo' : 'Subtotal'}</span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{language === 'sw' ? 'Usafirishaji' : 'Shipping'}</span>
                  <span>
                    {shippingAddress.region 
                      ? formatPrice(getShippingCost())
                      : (language === 'sw' ? 'Chagua mkoa' : 'Select region')
                    }
                  </span>
                </div>
              </div>

              <Separator className="my-4" />

              <div className="flex justify-between text-lg font-bold">
                <span>{language === 'sw' ? 'Jumla' : 'Total'}</span>
                <span className="text-primary">{formatPrice(grandTotal)}</span>
              </div>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Checkout;
