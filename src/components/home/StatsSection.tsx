import { Users, Store, Package, MapPin } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export const StatsSection = () => {
  const { t } = useLanguage();

  const stats = [
    { label: t.stats.customers, value: "2.5M+", icon: Users },
    { label: t.stats.sellers, value: "10K+", icon: Store },
    { label: t.stats.products, value: "1M+", icon: Package },
    { label: t.stats.transactions, value: "5M+", icon: MapPin },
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

      <div className="container mx-auto px-4 relative">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
            {t.stats.title}
          </h2>
          <p className="text-primary-foreground/70 max-w-2xl mx-auto">
            {t.stats.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div 
                key={stat.label} 
                className="text-center animate-fade-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="inline-flex p-3 rounded-2xl bg-primary-foreground/10 mb-4">
                  <Icon className="h-6 w-6 text-marketplace-coral" />
                </div>
                <div className="font-display text-3xl lg:text-4xl font-bold text-primary-foreground mb-1">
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