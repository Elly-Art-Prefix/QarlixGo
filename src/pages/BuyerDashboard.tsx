import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingCart, Heart, Clock, CheckCircle, Truck, User, MapPin, CreditCard } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

interface Profile {
  full_name: string | null;
  email: string | null;
  phone: string | null;
}

const BuyerDashboard = () => {
  const { user } = useAuth();
  const { language, formatCurrency } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState({ totalOrders: 0, pendingOrders: 0, wishlistItems: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    if (!user) return;
    
    // Fetch orders
    const { data: ordersData } = await supabase
      .from('orders')
      .select('*')
      .eq('buyer_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5);
    
    // Fetch profile
    const { data: profileData } = await supabase
      .from('profiles')
      .select('full_name, email, phone')
      .eq('id', user.id)
      .single();

    // Fetch stats
    const { count: totalOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('buyer_id', user.id);

    const { count: pendingOrders } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('buyer_id', user.id)
      .in('status', ['pending', 'confirmed', 'shipped']);

    const { count: wishlistItems } = await supabase
      .from('wishlist')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id);

    if (ordersData) setOrders(ordersData);
    if (profileData) setProfile(profileData);
    setStats({
      totalOrders: totalOrders || 0,
      pendingOrders: pendingOrders || 0,
      wishlistItems: wishlistItems || 0,
    });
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
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold">
            {language === 'sw' ? 'Karibu' : 'Welcome'}, {profile?.full_name || user.email?.split('@')[0]}!
          </h1>
          <p className="text-muted-foreground mt-1">
            {language === 'sw' ? 'Fuatilia maagizo yako na duka lako la bidhaa' : 'Track your orders and manage your shopping'}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'sw' ? 'Jumla ya Maagizo' : 'Total Orders'}</p>
                  <p className="text-3xl font-bold mt-1">{stats.totalOrders}</p>
                </div>
                <ShoppingCart className="h-10 w-10 text-primary opacity-80" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-marketplace-coral/10 to-marketplace-coral/5 border-marketplace-coral/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'sw' ? 'Maagizo Yanayoendelea' : 'Active Orders'}</p>
                  <p className="text-3xl font-bold mt-1">{stats.pendingOrders}</p>
                </div>
                <Truck className="h-10 w-10 text-marketplace-coral opacity-80" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-marketplace-teal/10 to-marketplace-teal/5 border-marketplace-teal/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{language === 'sw' ? 'Vipendwa' : 'Wishlist Items'}</p>
                  <p className="text-3xl font-bold mt-1">{stats.wishlistItems}</p>
                </div>
                <Heart className="h-10 w-10 text-marketplace-teal opacity-80" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Link to="/products" className="bg-card rounded-xl border border-border p-6 hover:shadow-lg hover:border-primary/30 transition-all group">
            <ShoppingCart className="h-8 w-8 text-primary mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold">{language === 'sw' ? 'Nunua Sasa' : 'Shop Now'}</h3>
            <p className="text-sm text-muted-foreground mt-1">{language === 'sw' ? 'Gundua bidhaa' : 'Browse products'}</p>
          </Link>
          <Link to="/categories" className="bg-card rounded-xl border border-border p-6 hover:shadow-lg hover:border-primary/30 transition-all group">
            <Package className="h-8 w-8 text-marketplace-coral mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold">{language === 'sw' ? 'Makundi' : 'Categories'}</h3>
            <p className="text-sm text-muted-foreground mt-1">{language === 'sw' ? 'Vinjari makundi' : 'Browse categories'}</p>
          </Link>
          <Link to="/sellers" className="bg-card rounded-xl border border-border p-6 hover:shadow-lg hover:border-primary/30 transition-all group">
            <User className="h-8 w-8 text-marketplace-teal mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold">{language === 'sw' ? 'Wauzaji' : 'Sellers'}</h3>
            <p className="text-sm text-muted-foreground mt-1">{language === 'sw' ? 'Tazama maduka' : 'View stores'}</p>
          </Link>
          <Link to="/cart" className="bg-card rounded-xl border border-border p-6 hover:shadow-lg hover:border-primary/30 transition-all group">
            <CreditCard className="h-8 w-8 text-amber-500 mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="font-semibold">{language === 'sw' ? 'Kikapu' : 'My Cart'}</h3>
            <p className="text-sm text-muted-foreground mt-1">{language === 'sw' ? 'Tazama kikapu' : 'View your cart'}</p>
          </Link>
        </div>

        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{language === 'sw' ? 'Maagizo ya Hivi Karibuni' : 'Recent Orders'}</CardTitle>
            {orders.length > 0 && (
              <Button variant="outline" size="sm" asChild>
                <Link to="/orders">{language === 'sw' ? 'Tazama Yote' : 'View All'}</Link>
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="animate-pulse space-y-3">
                {[1,2,3].map(i => <div key={i} className="h-16 bg-muted rounded" />)}
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12">
                <Package className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
                <h3 className="font-semibold text-lg mb-2">{language === 'sw' ? 'Hakuna maagizo bado' : 'No orders yet'}</h3>
                <p className="text-muted-foreground mb-4">{language === 'sw' ? 'Anza kununua bidhaa kutoka maduka yetu!' : 'Start shopping from our amazing sellers!'}</p>
                <Button asChild>
                  <Link to="/products">{language === 'sw' ? 'Anza Kununua' : 'Start Shopping'}</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map(order => (
                  <Link 
                    key={order.id} 
                    to={`/order/${order.id}`}
                    className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 hover:bg-secondary/80 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Package className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-mono text-sm font-medium">#{order.order_number}</p>
                        <p className="text-sm text-muted-foreground">{format(new Date(order.created_at), 'dd MMM yyyy')}</p>
                      </div>
                    </div>
                    <div className="text-right flex items-center gap-4">
                      <div>
                        <p className="font-semibold">{formatCurrency(order.total)}</p>
                        {getStatusBadge(order.status)}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <Footer />
      <BuyerChatbot />
    </div>
  );
};

export default BuyerDashboard;