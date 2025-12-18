import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

interface AnalyticsData {
  revenueByDay: { date: string; revenue: number }[];
  ordersByStatus: { name: string; value: number }[];
  topProducts: { name: string; sales: number }[];
  userGrowth: { date: string; users: number }[];
}

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', '#10B981', '#F59E0B', '#EF4444'];

const AdminAnalytics: React.FC = () => {
  const [data, setData] = useState<AnalyticsData>({
    revenueByDay: [],
    ordersByStatus: [],
    topProducts: [],
    userGrowth: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        // Fetch orders for revenue and status analysis
        const { data: orders } = await supabase
          .from('orders')
          .select('total, status, created_at');

        // Fetch products for top products
        const { data: products } = await supabase
          .from('products')
          .select('name, total_sales')
          .order('total_sales', { ascending: false })
          .limit(5);

        // Fetch profiles for user growth
        const { data: profiles } = await supabase
          .from('profiles')
          .select('created_at');

        // Process revenue by day (last 7 days)
        const revenueMap = new Map<string, number>();
        const now = new Date();
        for (let i = 6; i >= 0; i--) {
          const date = new Date(now);
          date.setDate(date.getDate() - i);
          const dateStr = date.toISOString().split('T')[0];
          revenueMap.set(dateStr, 0);
        }
        
        orders?.forEach(order => {
          const dateStr = order.created_at.split('T')[0];
          if (revenueMap.has(dateStr)) {
            revenueMap.set(dateStr, (revenueMap.get(dateStr) || 0) + Number(order.total));
          }
        });

        const revenueByDay = Array.from(revenueMap.entries()).map(([date, revenue]) => ({
          date: new Date(date).toLocaleDateString('en', { weekday: 'short' }),
          revenue,
        }));

        // Process orders by status
        const statusCount = new Map<string, number>();
        orders?.forEach(order => {
          statusCount.set(order.status, (statusCount.get(order.status) || 0) + 1);
        });
        
        const ordersByStatus = Array.from(statusCount.entries()).map(([name, value]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          value,
        }));

        // Top products
        const topProducts = products?.map(p => ({
          name: p.name.length > 15 ? p.name.substring(0, 15) + '...' : p.name,
          sales: p.total_sales || 0,
        })) || [];

        // User growth (last 7 days)
        const userMap = new Map<string, number>();
        for (let i = 6; i >= 0; i--) {
          const date = new Date(now);
          date.setDate(date.getDate() - i);
          const dateStr = date.toISOString().split('T')[0];
          userMap.set(dateStr, 0);
        }

        profiles?.forEach(profile => {
          const dateStr = profile.created_at.split('T')[0];
          if (userMap.has(dateStr)) {
            userMap.set(dateStr, (userMap.get(dateStr) || 0) + 1);
          }
        });

        const userGrowth = Array.from(userMap.entries()).map(([date, users]) => ({
          date: new Date(date).toLocaleDateString('en', { weekday: 'short' }),
          users,
        }));

        setData({
          revenueByDay,
          ordersByStatus,
          topProducts,
          userGrowth,
        });
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-3xl font-bold mb-6">Analytics & Reports</h1>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-64 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Analytics & Reports</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data.revenueByDay}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => `TZS ${Number(value).toLocaleString()}`} />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Orders by Status */}
        <Card>
          <CardHeader>
            <CardTitle>Orders by Status</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={data.ordersByStatus}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {data.ordersByStatus.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Products */}
        <Card>
          <CardHeader>
            <CardTitle>Top Selling Products</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data.topProducts} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip />
                <Bar dataKey="sales" fill="hsl(var(--secondary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* User Growth */}
        <Card>
          <CardHeader>
            <CardTitle>New Users (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={data.userGrowth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="users" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={{ fill: 'hsl(var(--primary))' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminAnalytics;
