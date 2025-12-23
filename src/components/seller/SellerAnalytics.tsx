import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package, Star, Users } from 'lucide-react';
import { format, subDays, startOfDay, endOfDay, startOfMonth, endOfMonth, subMonths } from 'date-fns';

interface SellerAnalyticsProps {
  sellerId: string;
}

const COLORS = ['hsl(var(--primary))', 'hsl(var(--marketplace-teal))', 'hsl(var(--marketplace-amber))', 'hsl(var(--marketplace-coral))', '#8884d8'];

export const SellerAnalytics = ({ sellerId }: SellerAnalyticsProps) => {
  const { language, formatCurrency } = useLanguage();
  const [period, setPeriod] = useState('7d');
  const [loading, setLoading] = useState(true);
  
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [ordersData, setOrdersData] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [orderStatusData, setOrderStatusData] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    averageOrderValue: 0,
    totalProducts: 0,
    averageRating: 0,
    totalReviews: 0,
    revenueChange: 0,
    ordersChange: 0
  });

  useEffect(() => {
    fetchAnalytics();
  }, [sellerId, period]);

  const getDateRange = () => {
    const end = endOfDay(new Date());
    let start: Date;
    
    switch (period) {
      case '7d':
        start = startOfDay(subDays(new Date(), 6));
        break;
      case '30d':
        start = startOfDay(subDays(new Date(), 29));
        break;
      case '90d':
        start = startOfDay(subDays(new Date(), 89));
        break;
      default:
        start = startOfDay(subDays(new Date(), 6));
    }
    
    return { start, end };
  };

  const fetchAnalytics = async () => {
    setLoading(true);
    const { start, end } = getDateRange();

    try {
      // Fetch order items for this seller
      const { data: orderItems } = await supabase
        .from('order_items')
        .select(`
          id, total, quantity, status, created_at, product_id,
          products(name, name_sw)
        `)
        .eq('seller_id', sellerId)
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString());

      // Fetch products for this seller
      const { count: productsCount } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('seller_id', sellerId);

      // Fetch reviews for this seller
      const { data: reviews } = await supabase
        .from('product_reviews')
        .select('rating')
        .eq('seller_id', sellerId);

      // Calculate daily revenue and orders
      const dailyData: Record<string, { revenue: number; orders: number }> = {};
      const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
      
      for (let i = 0; i < days; i++) {
        const date = format(subDays(new Date(), days - 1 - i), 'yyyy-MM-dd');
        dailyData[date] = { revenue: 0, orders: 0 };
      }

      orderItems?.forEach(item => {
        const date = format(new Date(item.created_at), 'yyyy-MM-dd');
        if (dailyData[date]) {
          dailyData[date].revenue += Number(item.total);
          dailyData[date].orders += 1;
        }
      });

      const chartData = Object.entries(dailyData).map(([date, data]) => ({
        date: format(new Date(date), 'MMM d'),
        revenue: data.revenue,
        orders: data.orders
      }));

      setRevenueData(chartData);
      setOrdersData(chartData);

      // Calculate top products
      const productSales: Record<string, { name: string; quantity: number; revenue: number }> = {};
      orderItems?.forEach(item => {
        const productName = language === 'sw' 
          ? (item.products as any)?.name_sw || (item.products as any)?.name 
          : (item.products as any)?.name;
        
        if (!productSales[item.product_id]) {
          productSales[item.product_id] = { name: productName || 'Unknown', quantity: 0, revenue: 0 };
        }
        productSales[item.product_id].quantity += item.quantity;
        productSales[item.product_id].revenue += Number(item.total);
      });

      const topProductsArray = Object.values(productSales)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      setTopProducts(topProductsArray);

      // Order status distribution
      const statusCounts: Record<string, number> = {};
      orderItems?.forEach(item => {
        const status = item.status || 'pending';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
      });

      const statusData = Object.entries(statusCounts).map(([status, count]) => ({
        name: status.charAt(0).toUpperCase() + status.slice(1),
        value: count
      }));
      setOrderStatusData(statusData);

      // Calculate stats
      const totalRevenue = orderItems?.reduce((sum, item) => sum + Number(item.total), 0) || 0;
      const totalOrders = orderItems?.length || 0;
      const averageRating = reviews?.length 
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
        : 0;

      // Calculate previous period for comparison
      const prevStart = subDays(start, days);
      const { data: prevOrderItems } = await supabase
        .from('order_items')
        .select('total')
        .eq('seller_id', sellerId)
        .gte('created_at', prevStart.toISOString())
        .lt('created_at', start.toISOString());

      const prevRevenue = prevOrderItems?.reduce((sum, item) => sum + Number(item.total), 0) || 0;
      const prevOrders = prevOrderItems?.length || 0;

      const revenueChange = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : 0;
      const ordersChange = prevOrders > 0 ? ((totalOrders - prevOrders) / prevOrders) * 100 : 0;

      setStats({
        totalRevenue,
        totalOrders,
        averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
        totalProducts: productsCount || 0,
        averageRating,
        totalReviews: reviews?.length || 0,
        revenueChange,
        ordersChange
      });

    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, change, color }: any) => (
    <Card className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {change !== undefined && (
            <div className={`flex items-center gap-1 mt-2 text-sm ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {change >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
              <span>{Math.abs(change).toFixed(1)}%</span>
              <span className="text-muted-foreground">{language === 'sw' ? 'vs kipindi kilichopita' : 'vs previous period'}</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
        <div className="h-80 bg-muted animate-pulse rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          {language === 'sw' ? 'Uchambuzi wa Duka' : 'Store Analytics'}
        </h2>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">{language === 'sw' ? 'Siku 7 zilizopita' : 'Last 7 days'}</SelectItem>
            <SelectItem value="30d">{language === 'sw' ? 'Siku 30 zilizopita' : 'Last 30 days'}</SelectItem>
            <SelectItem value="90d">{language === 'sw' ? 'Siku 90 zilizopita' : 'Last 90 days'}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={language === 'sw' ? 'Mapato' : 'Revenue'}
          value={formatCurrency(stats.totalRevenue)}
          icon={DollarSign}
          change={stats.revenueChange}
          color="bg-green-500/10 text-green-600"
        />
        <StatCard
          title={language === 'sw' ? 'Maagizo' : 'Orders'}
          value={stats.totalOrders}
          icon={ShoppingCart}
          change={stats.ordersChange}
          color="bg-blue-500/10 text-blue-600"
        />
        <StatCard
          title={language === 'sw' ? 'Thamani ya Wastani' : 'Avg Order Value'}
          value={formatCurrency(stats.averageOrderValue)}
          icon={TrendingUp}
          color="bg-purple-500/10 text-purple-600"
        />
        <StatCard
          title={language === 'sw' ? 'Kiwango' : 'Rating'}
          value={`${stats.averageRating.toFixed(1)} ★`}
          icon={Star}
          color="bg-amber-500/10 text-amber-600"
        />
      </div>

      {/* Charts */}
      <Tabs defaultValue="revenue" className="space-y-4">
        <TabsList>
          <TabsTrigger value="revenue">{language === 'sw' ? 'Mapato' : 'Revenue'}</TabsTrigger>
          <TabsTrigger value="orders">{language === 'sw' ? 'Maagizo' : 'Orders'}</TabsTrigger>
          <TabsTrigger value="products">{language === 'sw' ? 'Bidhaa Bora' : 'Top Products'}</TabsTrigger>
        </TabsList>

        <TabsContent value="revenue">
          <Card className="p-6">
            <h3 className="font-semibold mb-4">{language === 'sw' ? 'Mapato Kwa Siku' : 'Revenue Over Time'}</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`} />
                  <Tooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    labelStyle={{ color: 'hsl(var(--foreground))' }}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="orders">
          <Card className="p-6">
            <h3 className="font-semibold mb-4">{language === 'sw' ? 'Maagizo Kwa Siku' : 'Orders Over Time'}</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ordersData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    labelStyle={{ color: 'hsl(var(--foreground))' }}
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="orders" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="products">
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-semibold mb-4">{language === 'sw' ? 'Bidhaa Zinazouza Zaidi' : 'Best Selling Products'}</h3>
              <div className="space-y-4">
                {topProducts.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    {language === 'sw' ? 'Hakuna data bado' : 'No data yet'}
                  </p>
                ) : (
                  topProducts.map((product, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-sm flex items-center justify-center font-medium">
                          {index + 1}
                        </span>
                        <span className="font-medium truncate max-w-[150px]">{product.name}</span>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{formatCurrency(product.revenue)}</p>
                        <p className="text-xs text-muted-foreground">{product.quantity} {language === 'sw' ? 'viliuzwa' : 'sold'}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-semibold mb-4">{language === 'sw' ? 'Hali ya Maagizo' : 'Order Status'}</h3>
              <div className="h-64">
                {orderStatusData.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    {language === 'sw' ? 'Hakuna data bado' : 'No data yet'}
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={orderStatusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {orderStatusData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
