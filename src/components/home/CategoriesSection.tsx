import { Link } from "react-router-dom";
import { Shirt, Home, Smartphone, Dumbbell, Sparkles, Leaf, Gift, Palette } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export const CategoriesSection = () => {
  const { t, language } = useLanguage();

  const categories = [
    { name: language === 'sw' ? "Mitindo" : "Fashion", icon: Shirt, color: "bg-pink-500/10 text-pink-600", count: "12.5K+" },
    { name: language === 'sw' ? "Nyumba & Maisha" : "Home & Living", icon: Home, color: "bg-amber-500/10 text-amber-600", count: "8.2K+" },
    { name: language === 'sw' ? "Vifaa vya Kielektroniki" : "Electronics", icon: Smartphone, color: "bg-blue-500/10 text-blue-600", count: "5.4K+" },
    { name: language === 'sw' ? "Michezo" : "Sports", icon: Dumbbell, color: "bg-green-500/10 text-green-600", count: "3.8K+" },
    { name: language === 'sw' ? "Urembo" : "Beauty", icon: Sparkles, color: "bg-purple-500/10 text-purple-600", count: "6.1K+" },
    { name: language === 'sw' ? "Mazao Asilia" : "Organic", icon: Leaf, color: "bg-emerald-500/10 text-emerald-600", count: "2.9K+" },
    { name: language === 'sw' ? "Zawadi" : "Gifts", icon: Gift, color: "bg-red-500/10 text-red-600", count: "4.7K+" },
    { name: language === 'sw' ? "Sanaa & Ufundi" : "Art & Crafts", icon: Palette, color: "bg-indigo-500/10 text-indigo-600", count: "3.2K+" },
  ];

  return (
    <section className="py-16 lg:py-24">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-4">
            {t.categories.title}
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            {t.categories.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
          {categories.map((category, index) => {
            const Icon = category.icon;
            return (
              <Link
                key={category.name}
                to={`/category/${category.name.toLowerCase().replace(/ & /g, '-')}`}
                className="group relative overflow-hidden rounded-2xl bg-card border border-border p-6 hover-lift animate-fade-up"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <div className={`inline-flex p-3 rounded-xl ${category.color} mb-4 transition-transform group-hover:scale-110`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                  {category.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {category.count} {language === 'sw' ? 'bidhaa' : 'products'}
                </p>
                <div className="absolute inset-0 bg-gradient-to-br from-primary/0 to-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};