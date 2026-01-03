import { Users, Store, Package, ShoppingCart } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const StatsSection = () => {
  const { t } = useLanguage();
  const [stats, setStats] = useState({
    customers: 0,
    sellers: 0,
    products: 0,
    transactions: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      const [sellersResult, productsResult, ordersResult, profilesResult] = await Promise.all([
        supabase.from("sellers").select("id", { count: "exact", head: true }),
        supabase.from("products").select("id", { count: "exact", head: true }).eq("status", "published"),
        supabase.from("orders").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("account_type", "buyer"),
      ]);

      setStats({
        sellers: sellersResult.count || 0,
        products: productsResult.count || 0,
        transactions: ordersResult.count || 0,
        customers: profilesResult.count || 0,
      });
    };

    fetchStats();
  }, []);

  const formatCount = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M+`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K+`;
    return count.toString();
  };

  const statsData = [
    { label: t.stats.customers, value: formatCount(stats.customers), icon: Users },
    { label: t.stats.sellers, value: formatCount(stats.sellers), icon: Store },
    { label: t.stats.products, value: formatCount(stats.products), icon: Package },
    { label: t.stats.transactions, value: formatCount(stats.transactions), icon: ShoppingCart },
  ];

  return (
    <section className="py-16 lg:py-20 hero-gradient relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 25px 25px, white 2px, transparent 0)`,
          backgroundSize: '50px 50px'
        }} />
      </div>

      {/* Glassmorphic floating elements */}
      <div className="absolute top-10 left-20 w-48 h-48 bg-primary/20 rounded-full blur-3xl" />
      <div className="absolute bottom-10 right-20 w-64 h-64 bg-marketplace-teal/15 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl lg:text-4xl font-bold text-primary-foreground mb-4 tracking-tight">
            {t.stats.title}
          </h2>
          <p className="text-primary-foreground/70 max-w-2xl mx-auto">
            {t.stats.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {statsData.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div 
                key={stat.label} 
                className="text-center animate-fade-up backdrop-blur-sm bg-white/5 rounded-2xl p-6 border border-white/10"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="inline-flex p-3 rounded-2xl bg-primary-foreground/10 backdrop-blur-md mb-4 border border-white/10">
                  <Icon className="h-6 w-6 text-marketplace-coral" />
                </div>
                <div className="font-display text-3xl lg:text-4xl font-bold text-primary-foreground mb-1 font-mono tracking-tight">
                  {stat.value}
                </div>
                <div className="text-primary-foreground/60 text-sm">
                  {stat.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
