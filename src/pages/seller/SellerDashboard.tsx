import { useState, useEffect } from 'react';
import { Link, useNavigate, Outlet, useLocation } from 'react-router-dom';
import { 
  Store, Package, ShoppingCart, BarChart3, Settings, Plus, 
  Menu, X, LogOut, Home, DollarSign, Users, TrendingUp, Sparkles 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth/AuthContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import SellerChatbot from '@/components/chat/SellerChatbot';

interface Seller {
  id: string;
  store_name: string;
  total_products: number;
  total_sales: number;
  rating: number;
}

const SellerDashboard = () => {
  const { user, signOut } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [seller, setSeller] = useState<Seller | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = [
    { path: '/seller', icon: BarChart3, label: language === 'sw' ? 'Muhtasari' : 'Overview', exact: true },
    { path: '/seller/products', icon: Package, label: language === 'sw' ? 'Bidhaa' : 'Products' },
    { path: '/seller/orders', icon: ShoppingCart, label: language === 'sw' ? 'Maagizo' : 'Orders' },
    { path: '/seller/featured', icon: Sparkles, label: language === 'sw' ? 'Tangazo' : 'Featured' },
    { path: '/seller/analytics', icon: TrendingUp, label: language === 'sw' ? 'Uchambuzi' : 'Analytics' },
    { path: '/seller/payments', icon: DollarSign, label: language === 'sw' ? 'Malipo' : 'Payments' },
    { path: '/seller/settings', icon: Settings, label: language === 'sw' ? 'Mipangilio' : 'Settings' },
  ];

  useEffect(() => {
    if (user) fetchSellerProfile();
  }, [user]);

  const fetchSellerProfile = async () => {
    const { data, error } = await supabase
      .from('sellers')
      .select('*')
      .eq('user_id', user?.id)
      .maybeSingle();

    if (data) {
      setSeller(data);
    } else if (!error) {
      // No seller profile, redirect to setup
      navigate('/seller/setup');
    }
    setLoading(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">
            {language === 'sw' ? 'Tafadhali ingia kwanza' : 'Please login first'}
          </h1>
          <Button asChild>
            <Link to="/auth/login">{language === 'sw' ? 'Ingia' : 'Login'}</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const isActive = (path: string, exact = false) => {
    if (exact) return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-secondary/30">
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 h-16 bg-background border-b border-border flex items-center justify-between px-4">
        <button onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
        <span className="font-display font-semibold">{seller?.store_name}</span>
        <Link to="/">
          <Home className="h-5 w-5" />
        </Link>
      </header>

      {/* Sidebar */}
      <aside className={cn(
        "fixed top-0 left-0 z-40 h-full w-64 bg-card border-r border-border transform transition-transform lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-16 flex items-center gap-3 px-6 border-b border-border">
            <div className="h-9 w-9 rounded-xl coral-gradient flex items-center justify-center">
              <Store className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <p className="font-display font-semibold text-foreground">{seller?.store_name}</p>
              <p className="text-xs text-muted-foreground">{language === 'sw' ? 'Dashibodi ya Muuzaji' : 'Seller Dashboard'}</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path, item.exact);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                    active 
                      ? "bg-primary text-primary-foreground" 
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-border space-y-2">
            <Link
              to="/"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <Home className="h-5 w-5" />
              {language === 'sw' ? 'Rudi Nyumbani' : 'Back to Home'}
            </Link>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="h-5 w-5" />
              {language === 'sw' ? 'Ondoka' : 'Sign Out'}
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 lg:hidden" 
          onClick={() => setSidebarOpen(false)} 
        />
      )}

      {/* Main Content */}
      <main className="lg:ml-64 pt-16 lg:pt-0 min-h-screen">
        <div className="p-6">
          {/* Show overview by default */}
          {location.pathname === '/seller' && seller && (
            <SellerOverview seller={seller} />
          )}
          <Outlet context={{ seller }} />
        </div>
      </main>
      {seller && <SellerChatbot sellerId={seller.id} />}
    </div>
  );
};

// Overview Component
const SellerOverview = ({ seller }: { seller: Seller }) => {
  const { language, formatCurrency } = useLanguage();
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
  });

  useEffect(() => {
    fetchStats();
  }, [seller]);

  const fetchStats = async () => {
    // Get products count
    const { count: productsCount } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('seller_id', seller.id);

    // Get orders
    const { data: orderItems } = await supabase
      .from('order_items')
      .select('total, status')
      .eq('seller_id', seller.id);

    const totalOrders = orderItems?.length || 0;
    const totalRevenue = orderItems?.reduce((sum, item) => sum + Number(item.total), 0) || 0;
    const pendingOrders = orderItems?.filter(item => item.status === 'pending').length || 0;

    setStats({
      totalProducts: productsCount || 0,
      totalOrders,
      totalRevenue,
      pendingOrders,
    });
  };

  const statCards = [
    { 
      label: language === 'sw' ? 'Jumla ya Bidhaa' : 'Total Products', 
      value: stats.totalProducts, 
      icon: Package, 
      color: 'bg-blue-500/10 text-blue-600' 
    },
    { 
      label: language === 'sw' ? 'Maagizo Yote' : 'Total Orders', 
      value: stats.totalOrders, 
      icon: ShoppingCart, 
      color: 'bg-green-500/10 text-green-600' 
    },
    { 
      label: language === 'sw' ? 'Mapato' : 'Revenue', 
      value: formatCurrency(stats.totalRevenue), 
      icon: DollarSign, 
      color: 'bg-amber-500/10 text-amber-600' 
    },
    { 
      label: language === 'sw' ? 'Maagizo Yanayosubiri' : 'Pending Orders', 
      value: stats.pendingOrders, 
      icon: TrendingUp, 
      color: 'bg-purple-500/10 text-purple-600' 
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-foreground">
            {language === 'sw' ? 'Karibu,' : 'Welcome,'} {seller.store_name}!
          </h1>
          <p className="text-muted-foreground">
            {language === 'sw' ? 'Hapa kuna muhtasari wa duka lako' : "Here's your store overview"}
          </p>
        </div>
        <Button asChild>
          <Link to="/seller/products/new">
            <Plus className="h-4 w-4 mr-2" />
            {language === 'sw' ? 'Ongeza Bidhaa' : 'Add Product'}
          </Link>
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-card rounded-xl border border-border p-6">
              <div className={`inline-flex p-3 rounded-xl ${stat.color} mb-4`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h2 className="font-semibold text-lg mb-4">
          {language === 'sw' ? 'Vitendo vya Haraka' : 'Quick Actions'}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Button variant="outline" asChild className="h-auto py-4 flex-col gap-2">
            <Link to="/seller/products/new">
              <Package className="h-5 w-5" />
              {language === 'sw' ? 'Ongeza Bidhaa' : 'Add Product'}
            </Link>
          </Button>
          <Button variant="outline" asChild className="h-auto py-4 flex-col gap-2">
            <Link to="/seller/orders">
              <ShoppingCart className="h-5 w-5" />
              {language === 'sw' ? 'Angalia Maagizo' : 'View Orders'}
            </Link>
          </Button>
          <Button variant="outline" asChild className="h-auto py-4 flex-col gap-2">
            <Link to="/seller/products">
              <BarChart3 className="h-5 w-5" />
              {language === 'sw' ? 'Simamia Bidhaa' : 'Manage Products'}
            </Link>
          </Button>
          <Button variant="outline" asChild className="h-auto py-4 flex-col gap-2">
            <Link to="/seller/settings">
              <Settings className="h-5 w-5" />
              {language === 'sw' ? 'Mipangilio' : 'Settings'}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SellerDashboard;