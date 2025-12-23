import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { DollarSign, TrendingUp, Store, Package, Settings, Save, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { format, subDays } from 'date-fns';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--marketplace-teal))', 'hsl(var(--marketplace-amber))', 'hsl(var(--marketplace-coral))'];

const AdminEarnings = () => {
  const { language, formatCurrency } = useLanguage();
  const [period, setPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  
  const [earnings, setEarnings] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalEarnings: 0,
    commissionEarnings: 0,
    subscriptionEarnings: 0,
    featuredEarnings: 0,
    transactionFees: 0
  });
  const [dailyData, setDailyData] = useState<any[]>([]);
  const [typeDistribution, setTypeDistribution] = useState<any[]>([]);
  
  const [settings, setSettings] = useState({
    transaction_fee: '500',
    default_commission_rate: '10',
    featured_homepage_price: '10000',
    featured_category_price: '5000'
  });

  useEffect(() => {
    fetchEarnings();
    fetchSettings();
  }, [period]);

  const fetchSettings = async () => {
    const { data } = await supabase
      .from('platform_settings')
      .select('*');
    
    if (data) {
      const settingsObj: any = {};
      data.forEach(s => {
        settingsObj[s.key] = s.value;
      });
      setSettings(prev => ({ ...prev, ...settingsObj }));
    }
  };

  const saveSettings = async () => {
    setSavingSettings(true);
    try {
      for (const [key, value] of Object.entries(settings)) {
        await supabase
          .from('platform_settings')
          .update({ value, updated_at: new Date().toISOString() })
          .eq('key', key);
      }
      toast.success(language === 'sw' ? 'Mipangilio imehifadhiwa' : 'Settings saved');
    } catch (error) {
      toast.error(language === 'sw' ? 'Imeshindikana kuhifadhi' : 'Failed to save');
    } finally {
      setSavingSettings(false);
    }
  };

  const fetchEarnings = async () => {
    setLoading(true);
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    const startDate = subDays(new Date(), days).toISOString();

    const { data } = await supabase
      .from('platform_earnings')
      .select('*')
      .gte('created_at', startDate)
      .order('created_at', { ascending: false });

    if (data) {
      setEarnings(data);

      // Calculate stats
      const commission = data.filter(e => e.earning_type === 'commission').reduce((sum, e) => sum + Number(e.amount), 0);
      const subscription = data.filter(e => e.earning_type === 'subscription').reduce((sum, e) => sum + Number(e.amount), 0);
      const featured = data.filter(e => e.earning_type === 'featured').reduce((sum, e) => sum + Number(e.amount), 0);
      const transaction = data.filter(e => e.earning_type === 'transaction_fee').reduce((sum, e) => sum + Number(e.amount), 0);

      setStats({
        totalEarnings: commission + subscription + featured + transaction,
        commissionEarnings: commission,
        subscriptionEarnings: subscription,
        featuredEarnings: featured,
        transactionFees: transaction
      });

      // Daily data
      const dailyMap: Record<string, number> = {};
      for (let i = 0; i < days; i++) {
        const date = format(subDays(new Date(), days - 1 - i), 'yyyy-MM-dd');
        dailyMap[date] = 0;
      }
      data.forEach(e => {
        const date = format(new Date(e.created_at), 'yyyy-MM-dd');
        if (dailyMap[date] !== undefined) {
          dailyMap[date] += Number(e.amount);
        }
      });
      setDailyData(Object.entries(dailyMap).map(([date, amount]) => ({
        date: format(new Date(date), 'MMM d'),
        amount
      })));

      // Type distribution
      setTypeDistribution([
        { name: language === 'sw' ? 'Kamisheni' : 'Commission', value: commission },
        { name: language === 'sw' ? 'Usajili' : 'Subscription', value: subscription },
        { name: language === 'sw' ? 'Matangazo' : 'Featured', value: featured },
        { name: language === 'sw' ? 'Ada' : 'Fees', value: transaction }
      ].filter(t => t.value > 0));
    }

    setLoading(false);
  };

  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <Card className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold mt-1">{formatCurrency(value)}</p>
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
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-32 bg-muted animate-pulse rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{language === 'sw' ? 'Mapato ya Jukwaa' : 'Platform Earnings'}</h1>
          <p className="text-muted-foreground">{language === 'sw' ? 'Fuatilia mapato yako yote' : 'Track all your platform revenue'}</p>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">{language === 'sw' ? 'Siku 7' : 'Last 7 days'}</SelectItem>
            <SelectItem value="30d">{language === 'sw' ? 'Siku 30' : 'Last 30 days'}</SelectItem>
            <SelectItem value="90d">{language === 'sw' ? 'Siku 90' : 'Last 90 days'}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title={language === 'sw' ? 'Jumla ya Mapato' : 'Total Earnings'} value={stats.totalEarnings} icon={DollarSign} color="bg-green-500/10 text-green-600" />
        <StatCard title={language === 'sw' ? 'Kamisheni' : 'Commission'} value={stats.commissionEarnings} icon={TrendingUp} color="bg-blue-500/10 text-blue-600" />
        <StatCard title={language === 'sw' ? 'Usajili' : 'Subscriptions'} value={stats.subscriptionEarnings} icon={Store} color="bg-purple-500/10 text-purple-600" />
        <StatCard title={language === 'sw' ? 'Matangazo' : 'Featured'} value={stats.featuredEarnings} icon={Package} color="bg-amber-500/10 text-amber-600" />
        <StatCard title={language === 'sw' ? 'Ada za Manunuzi' : 'Transaction Fees'} value={stats.transactionFees} icon={DollarSign} color="bg-red-500/10 text-red-600" />
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">{language === 'sw' ? 'Muhtasari' : 'Overview'}</TabsTrigger>
          <TabsTrigger value="transactions">{language === 'sw' ? 'Miamala' : 'Transactions'}</TabsTrigger>
          <TabsTrigger value="settings">{language === 'sw' ? 'Mipangilio' : 'Settings'}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-semibold mb-4">{language === 'sw' ? 'Mapato kwa Siku' : 'Daily Earnings'}</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" className="text-xs" />
                    <YAxis className="text-xs" tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    <Line type="monotone" dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-semibold mb-4">{language === 'sw' ? 'Mgawanyo wa Mapato' : 'Earnings Distribution'}</h3>
              <div className="h-64">
                {typeDistribution.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={typeDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {typeDistribution.map((_, index) => (
                          <Cell key={index} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    {language === 'sw' ? 'Hakuna data' : 'No data yet'}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="transactions">
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-4 font-medium">{language === 'sw' ? 'Tarehe' : 'Date'}</th>
                    <th className="text-left p-4 font-medium">{language === 'sw' ? 'Aina' : 'Type'}</th>
                    <th className="text-left p-4 font-medium">{language === 'sw' ? 'Maelezo' : 'Description'}</th>
                    <th className="text-right p-4 font-medium">{language === 'sw' ? 'Kiasi' : 'Amount'}</th>
                  </tr>
                </thead>
                <tbody>
                  {earnings.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center p-8 text-muted-foreground">
                        {language === 'sw' ? 'Hakuna mapato bado' : 'No earnings yet'}
                      </td>
                    </tr>
                  ) : (
                    earnings.map(earning => (
                      <tr key={earning.id} className="border-t border-border">
                        <td className="p-4">{format(new Date(earning.created_at), 'MMM d, yyyy')}</td>
                        <td className="p-4">
                          <Badge variant={
                            earning.earning_type === 'commission' ? 'default' :
                            earning.earning_type === 'subscription' ? 'secondary' :
                            earning.earning_type === 'featured' ? 'outline' : 'destructive'
                          }>
                            {earning.earning_type}
                          </Badge>
                        </td>
                        <td className="p-4 text-muted-foreground">{earning.description || '-'}</td>
                        <td className="p-4 text-right font-medium text-green-600">+{formatCurrency(earning.amount)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card className="p-6 space-y-6">
            <h3 className="font-semibold flex items-center gap-2">
              <Settings className="h-5 w-5" />
              {language === 'sw' ? 'Mipangilio ya Mapato' : 'Revenue Settings'}
            </h3>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">{language === 'sw' ? 'Ada ya Manunuzi (TZS)' : 'Transaction Fee (TZS)'}</label>
                <Input
                  type="number"
                  value={settings.transaction_fee}
                  onChange={(e) => setSettings(s => ({ ...s, transaction_fee: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">{language === 'sw' ? 'Ada ya kila agizo' : 'Fee charged per order'}</p>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">{language === 'sw' ? 'Kamisheni ya Kawaida (%)' : 'Default Commission Rate (%)'}</label>
                <Input
                  type="number"
                  value={settings.default_commission_rate}
                  onChange={(e) => setSettings(s => ({ ...s, default_commission_rate: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">{language === 'sw' ? 'Kwa wauzaji bila usajili' : 'For sellers without subscription'}</p>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">{language === 'sw' ? 'Bei ya Tangazo Nyumbani (TZS/siku)' : 'Homepage Featured Price (TZS/day)'}</label>
                <Input
                  type="number"
                  value={settings.featured_homepage_price}
                  onChange={(e) => setSettings(s => ({ ...s, featured_homepage_price: e.target.value }))}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">{language === 'sw' ? 'Bei ya Tangazo Kategoria (TZS/siku)' : 'Category Featured Price (TZS/day)'}</label>
                <Input
                  type="number"
                  value={settings.featured_category_price}
                  onChange={(e) => setSettings(s => ({ ...s, featured_category_price: e.target.value }))}
                />
              </div>
            </div>

            <Button onClick={saveSettings} disabled={savingSettings}>
              {savingSettings && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <Save className="h-4 w-4 mr-2" />
              {language === 'sw' ? 'Hifadhi Mipangilio' : 'Save Settings'}
            </Button>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminEarnings;
