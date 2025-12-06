import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import BuyerChatbot from '@/components/chat/BuyerChatbot';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Shirt, Home, Smartphone, Dumbbell, Sparkles, Leaf, Gift, Palette, Car, ChevronRight } from 'lucide-react';

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  Shirt, Home, Smartphone, Dumbbell, Sparkles, Leaf, Gift, Palette, Car
};

interface Category {
  id: string;
  name: string;
  name_sw: string;
  slug: string;
  icon: string;
  color: string;
  product_count?: number;
}

const Categories = () => {
  const { language } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    const { data } = await supabase.from('categories').select('*').order('name');
    if (data) {
      // Get product counts
      const categoriesWithCounts = await Promise.all(
        data.map(async (cat) => {
          const { count } = await supabase
            .from('products')
            .select('*', { count: 'exact', head: true })
            .eq('category_id', cat.id)
            .eq('status', 'published');
          return { ...cat, product_count: count || 0 };
        })
      );
      setCategories(categoriesWithCounts);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-2">
            {language === 'sw' ? 'Makundi Yote' : 'All Categories'}
          </h1>
          <p className="text-muted-foreground">
            {language === 'sw' ? 'Vinjari bidhaa kwa makundi' : 'Browse products by category'}
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-card rounded-xl border border-border p-6 animate-pulse">
                <div className="h-12 w-12 bg-muted rounded-xl mb-4" />
                <div className="h-5 bg-muted rounded w-3/4 mb-2" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
            {categories.map((category) => {
              const Icon = iconMap[category.icon] || Sparkles;
              return (
                <Link
                  key={category.id}
                  to={`/category/${category.slug}`}
                  className="group bg-card rounded-2xl border border-border p-6 hover-lift"
                >
                  <div className={`inline-flex p-3 rounded-xl ${category.color} mb-4 transition-transform group-hover:scale-110`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-1 group-hover:text-primary transition-colors flex items-center justify-between">
                    {language === 'sw' ? category.name_sw : category.name}
                    <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {category.product_count} {language === 'sw' ? 'bidhaa' : 'products'}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <Footer />
      <BuyerChatbot />
    </div>
  );
};

export default Categories;