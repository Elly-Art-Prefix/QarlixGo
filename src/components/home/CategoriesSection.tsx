import { Link } from "react-router-dom";
import { Shirt, Home, Smartphone, Dumbbell, Sparkles, Leaf, Gift, Palette } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface CategoryCount {
  [key: string]: number;
}

export const CategoriesSection = () => {
  const { t, language } = useLanguage();
  const [categoryCounts, setCategoryCounts] = useState<CategoryCount>({});

  useEffect(() => {
    const fetchCategoryCounts = async () => {
      const { data: dbCategories } = await supabase
        .from("categories")
        .select("id, slug");

      if (dbCategories) {
        const counts: CategoryCount = {};
        
        await Promise.all(
          dbCategories.map(async (cat) => {
            const { count } = await supabase
              .from("products")
              .select("id", { count: "exact", head: true })
              .eq("category_id", cat.id)
              .eq("status", "published");
            counts[cat.slug] = count || 0;
          })
        );
        
        setCategoryCounts(counts);
      }
    };

    fetchCategoryCounts();
  }, []);

  const formatCount = (count: number) => {
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K+`;
    return count.toString();
  };

  const categories = [
    { name: language === 'sw' ? "Mitindo" : "Fashion", slug: "fashion", icon: Shirt, color: "bg-pink-500/10 text-pink-600" },
    { name: language === 'sw' ? "Nyumba & Maisha" : "Home & Living", slug: "home-living", icon: Home, color: "bg-amber-500/10 text-amber-600" },
    { name: language === 'sw' ? "Vifaa vya Kielektroniki" : "Electronics", slug: "electronics", icon: Smartphone, color: "bg-blue-500/10 text-blue-600" },
    { name: language === 'sw' ? "Michezo" : "Sports", slug: "sports", icon: Dumbbell, color: "bg-green-500/10 text-green-600" },
    { name: language === 'sw' ? "Urembo" : "Beauty", slug: "beauty", icon: Sparkles, color: "bg-purple-500/10 text-purple-600" },
    { name: language === 'sw' ? "Mazao Asilia" : "Organic", slug: "organic", icon: Leaf, color: "bg-emerald-500/10 text-emerald-600" },
    { name: language === 'sw' ? "Zawadi" : "Gifts", slug: "gifts", icon: Gift, color: "bg-red-500/10 text-red-600" },
    { name: language === 'sw' ? "Sanaa & Ufundi" : "Art & Crafts", slug: "art-crafts", icon: Palette, color: "bg-indigo-500/10 text-indigo-600" },
  ];

  return (
    <section className="py-16 lg:py-24 relative overflow-hidden">
      {/* Glassmorphic background elements */}
      <div className="absolute top-10 left-20 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-10 right-20 w-48 h-48 bg-marketplace-teal/10 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-4 tracking-tight">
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
                key={category.slug}
                to={`/category/${category.slug}`}
                className="group relative overflow-hidden rounded-2xl backdrop-blur-lg bg-card/80 border border-border/50 p-6 hover-lift animate-fade-up shadow-lg"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <div className={`inline-flex p-3 rounded-xl ${category.color} mb-4 transition-transform group-hover:scale-110 backdrop-blur-sm`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                  {category.name}
                </h3>
                <p className="text-sm text-muted-foreground font-mono">
                  {formatCount(categoryCounts[category.slug] || 0)} {language === 'sw' ? 'bidhaa' : 'products'}
                </p>
                <div className="absolute inset-0 bg-gradient-to-br from-primary/0 to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};
