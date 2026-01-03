import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Star, MapPin, CheckCircle, ArrowRight, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { supabase } from "@/integrations/supabase/client";

interface Seller {
  id: string;
  store_name: string;
  store_slug: string;
  logo_url: string | null;
  banner_url: string | null;
  location: string | null;
  is_verified: boolean;
  rating: number;
  total_reviews: number;
  total_products: number;
}

export const SellerSpotlight = () => {
  const { t, language } = useLanguage();
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSellers();
  }, []);

  const fetchSellers = async () => {
    const { data } = await supabase
      .from('sellers')
      .select('id, store_name, store_slug, logo_url, banner_url, location, is_verified, rating, total_reviews, total_products')
      .order('rating', { ascending: false })
      .limit(3);

    if (data) setSellers(data);
    setLoading(false);
  };

  if (loading) {
    return (
      <section className="py-16 lg:py-24">
        <div className="container mx-auto px-4">
          <Skeleton className="h-10 w-64 mb-8" />
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-64 rounded-2xl" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (sellers.length === 0) {
    return null; // Don't show section if no sellers
  }

  return (
    <section className="py-16 lg:py-24 relative overflow-hidden">
      {/* Glassmorphic background elements */}
      <div className="absolute top-20 left-20 w-64 h-64 bg-marketplace-teal/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-20 w-48 h-48 bg-primary/10 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-12">
          <div>
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-2 tracking-tight">
              {t.sellers.title}
            </h2>
            <p className="text-muted-foreground">
              {t.sellers.subtitle}
            </p>
          </div>
          <Button variant="outline" className="group backdrop-blur-sm bg-card/50" asChild>
            <Link to="/sellers">
              {t.sellers.viewAll}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sellers.map((seller, index) => (
            <Link
              key={seller.id}
              to={`/store/${seller.store_slug}`}
              className="group backdrop-blur-lg bg-card/80 rounded-2xl border border-border/50 overflow-hidden hover-lift animate-fade-up shadow-lg"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Cover Image */}
              <div className="relative h-28 overflow-hidden bg-gradient-to-r from-primary/20 to-accent/20">
                {seller.banner_url ? (
                  <img
                    src={seller.banner_url}
                    alt={seller.store_name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-r from-primary/10 to-primary/5" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent backdrop-blur-[2px]" />
              </div>

              {/* Content */}
              <div className="relative px-4 pb-4">
                {/* Avatar */}
                <div className="absolute -top-8 left-4">
                  <div className="w-16 h-16 rounded-xl border-4 border-background bg-muted overflow-hidden shadow-lg backdrop-blur-sm">
                    {seller.logo_url ? (
                      <img
                        src={seller.logo_url}
                        alt={seller.store_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-xl">
                        {seller.store_name.charAt(0)}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-10">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                      {seller.store_name}
                    </h3>
                    {seller.is_verified && (
                      <CheckCircle className="w-4 h-4 text-primary fill-primary/20" />
                    )}
                  </div>

                  {seller.location && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
                      <MapPin className="w-3 h-3" />
                      {seller.location}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                      <span className="font-medium font-mono">{Number(seller.rating || 0).toFixed(1)}</span>
                      <span className="text-muted-foreground">({seller.total_reviews || 0})</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground font-mono">
                      <Package className="w-3 h-3" />
                      {seller.total_products || 0} {language === 'sw' ? 'bidhaa' : 'products'}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
