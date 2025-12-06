import { Link } from "react-router-dom";
import { Star, MapPin, CheckCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/lib/i18n/LanguageContext";

const sellers = [
  {
    id: 1,
    name: "Kigoma Crafts",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop",
    cover: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600&h=200&fit=crop",
    location: "Dar es Salaam",
    rating: 4.9,
    reviews: 1234,
    verified: true,
    products: 156,
    category: "Ufundi wa Mikono",
    categoryEn: "Handmade Crafts",
  },
  {
    id: 2,
    name: "Arusha Home Living",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop",
    cover: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600&h=200&fit=crop",
    location: "Arusha",
    rating: 4.8,
    reviews: 892,
    verified: true,
    products: 89,
    category: "Maisha Endelevu",
    categoryEn: "Sustainable Living",
  },
  {
    id: 3,
    name: "TechHub Dar",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
    cover: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=600&h=200&fit=crop",
    location: "Dar es Salaam",
    rating: 4.7,
    reviews: 2156,
    verified: true,
    products: 234,
    category: "Vifaa vya Kielektroniki",
    categoryEn: "Electronics",
  },
];

export const SellerSpotlight = () => {
  const { t, language } = useLanguage();

  return (
    <section className="py-16 lg:py-24">
      <div className="container mx-auto px-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-12">
          <div>
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-2">
              {t.sellers.title}
            </h2>
            <p className="text-muted-foreground">
              {t.sellers.subtitle}
            </p>
          </div>
          <Button variant="outline" className="group" asChild>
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
              to={`/seller/${seller.id}`}
              className="group bg-card rounded-2xl border border-border overflow-hidden hover-lift animate-fade-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Cover Image */}
              <div className="relative h-32 overflow-hidden">
                <img
                  src={seller.cover}
                  alt={`${seller.name} store`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
              </div>

              {/* Seller Info */}
              <div className="relative px-5 pb-5">
                <div className="absolute -top-8 left-5">
                  <div className="relative">
                    <img
                      src={seller.avatar}
                      alt={seller.name}
                      className="w-16 h-16 rounded-xl border-4 border-card object-cover"
                    />
                    {seller.verified && (
                      <div className="absolute -bottom-1 -right-1 p-0.5 bg-card rounded-full">
                        <CheckCircle className="h-5 w-5 text-marketplace-teal fill-marketplace-teal/20" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-10">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                        {seller.name}
                      </h3>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" />
                        {seller.location}
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0">
                      {language === 'sw' ? seller.category : seller.categoryEn}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border mt-3">
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-marketplace-amber text-marketplace-amber" />
                      <span className="font-medium text-foreground">{seller.rating}</span>
                      <span className="text-sm text-muted-foreground">({seller.reviews.toLocaleString()})</span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {seller.products} {t.sellers.products}
                    </span>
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