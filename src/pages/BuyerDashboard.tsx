import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingCart, Heart, Clock, CheckCircle, Truck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import BuyerChatbot from '@/components/chat/BuyerChatbot';
import { useAuth } from '@/lib/auth/AuthContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface Order {
  id: string;
  order_number: string;
  status: string;
  total: number;
  created_at: string;
}

const BuyerDashboard = () => {
  const { user } = useAuth();
  const { language, formatCurrency } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchOrders();
  }, [user]);

  const fetchOrders = async () => {
    const { data } = await supabase
      .from('orders')
      .select('*')
      .eq('buyer_id', user?.id)
      .order('created_at', { ascending: false })
      .limit(5);
    if (data) setOrders(data);
    setLoading(false);
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: 'warning' | 'secondary' | 'coral' | 'success'; label: string; labelSw: string }> = {
      pending: { variant: 'warning', label: 'Pending', labelSw: 'Inasubiri' },
      confirmed: { variant: 'secondary', label: 'Confirmed', labelSw: 'Imethibitishwa' },
      shipped: { variant: 'coral', label: 'Shipped', labelSw: 'Imesafirishwa' },
      delivered: { variant: 'success', label: 'Delivered', labelSw: 'Imefikishwa' },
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
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold mb-8">{language === 'sw' ? 'Dashibodi Yangu' : 'My Dashboard'}</h1>
        
        {/* Quick Links */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Link to="/orders" className="bg-card rounded-xl border border-border p-6 hover-lift">
            <ShoppingCart className="h-8 w-8 text-primary mb-3" />
            <h3 className="font-semibold">{language === 'sw' ? 'Maagizo Yangu' : 'My Orders'}</h3>
          </Link>
          <Link to="/wishlist" className="bg-card rounded-xl border border-border p-6 hover-lift">
            <Heart className="h-8 w-8 text-marketplace-coral mb-3" />
            <h3 className="font-semibold">{language === 'sw' ? 'Vipendwa' : 'Wishlist'}</h3>
          </Link>
          <Link to="/profile" className="bg-card rounded-xl border border-border p-6 hover-lift">
            <Package className="h-8 w-8 text-marketplace-teal mb-3" />
            <h3 className="font-semibold">{language === 'sw' ? 'Wasifu Wangu' : 'My Profile'}</h3>
          </Link>
          <Link to="/products" className="bg-card rounded-xl border border-border p-6 hover-lift">
            <Package className="h-8 w-8 text-amber-500 mb-3" />
            <h3 className="font-semibold">{language === 'sw' ? 'Endelea Kununua' : 'Continue Shopping'}</h3>
          </Link>
        </div>

        {/* Recent Orders */}
        <div className="bg-card rounded-xl border border-border p-6">
          <h2 className="font-semibold text-lg mb-4">{language === 'sw' ? 'Maagizo ya Hivi Karibuni' : 'Recent Orders'}</h2>
          {loading ? (
            <div className="animate-pulse space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-16 bg-muted rounded" />)}
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-8">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">{language === 'sw' ? 'Hakuna maagizo bado' : 'No orders yet'}</p>
              <Button asChild className="mt-4"><Link to="/products">{language === 'sw' ? 'Anza Kununua' : 'Start Shopping'}</Link></Button>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map(order => (
                <div key={order.id} className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
                  <div>
                    <p className="font-mono text-sm">#{order.order_number}</p>
                    <p className="text-sm text-muted-foreground">{format(new Date(order.created_at), 'dd/MM/yyyy')}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(order.total)}</p>
                    {getStatusBadge(order.status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
      <BuyerChatbot />
    </div>
  );
};

export default BuyerDashboard;