import React, { useState, useEffect } from 'react';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, Store, Package, ShoppingCart, 
  BarChart3, Settings, LogOut, Menu, X, Shield, UserPlus, Flag, DollarSign, CreditCard, Sparkles
} from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const AdminDashboard: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [pendingReports, setPendingReports] = useState(0);

  useEffect(() => {
    const checkAdminRole = async () => {
      if (!user) {
        navigate('/auth/login', { state: { from: '/admin' } });
        return;
      }

      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin')
        .maybeSingle();

      if (error || !data) {
        toast.error('Access denied. Admin privileges required.');
        navigate('/');
        return;
      }

      setIsAdmin(true);

      // Fetch pending reports count
      const { count } = await supabase
        .from('shop_reports')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');
      
      setPendingReports(count || 0);
    };

    checkAdminRole();
  }, [user, navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const navItems = [
    { icon: LayoutDashboard, label: 'Overview', path: '/admin' },
    { icon: Users, label: 'Users', path: '/admin/users' },
    { icon: Store, label: 'Sellers', path: '/admin/sellers' },
    { icon: Package, label: 'Products', path: '/admin/products' },
    { icon: ShoppingCart, label: 'Orders', path: '/admin/orders' },
    { icon: Flag, label: 'Reports', path: '/admin/reports', badge: pendingReports },
    { icon: DollarSign, label: 'Earnings', path: '/admin/earnings' },
    { icon: DollarSign, label: 'Commissions', path: '/admin/commissions' },
    { icon: CreditCard, label: 'Subscriptions', path: '/admin/subscriptions' },
    { icon: Sparkles, label: 'Featured', path: '/admin/featured' },
    { icon: BarChart3, label: 'Analytics', path: '/admin/analytics' },
    { icon: UserPlus, label: 'Admin Emails', path: '/admin/emails' },
    { icon: Settings, label: 'Settings', path: '/admin/settings' },
  ];

  if (isAdmin === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-muted/30">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-card border-r border-border transition-all duration-300 flex flex-col`}>
        <div className="p-4 border-b border-border flex items-center justify-between">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              <span className="font-bold text-lg">Admin Panel</span>
            </div>
          )}
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        <nav className="flex-1 p-2 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || 
              (item.path !== '/admin' && location.pathname.startsWith(item.path));
              return (
                <Button
                  key={item.path}
                  variant={isActive ? 'secondary' : 'ghost'}
                  className={`w-full justify-start ${!sidebarOpen && 'justify-center px-2'} relative`}
                  onClick={() => navigate(item.path)}
                >
                  <item.icon className="h-5 w-5" />
                  {sidebarOpen && <span className="ml-2">{item.label}</span>}
                  {item.badge && item.badge > 0 && (
                    <span className="absolute top-1 right-1 bg-destructive text-destructive-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center font-semibold">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </Button>
              );
            })}
        </nav>

        <div className="p-2 border-t border-border">
          <Button
            variant="ghost"
            className={`w-full justify-start text-destructive hover:text-destructive ${!sidebarOpen && 'justify-center px-2'}`}
            onClick={handleSignOut}
          >
            <LogOut className="h-5 w-5" />
            {sidebarOpen && <span className="ml-2">Sign Out</span>}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminDashboard;
