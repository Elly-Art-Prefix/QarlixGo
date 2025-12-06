import { Link } from "react-router-dom";
import { Heart, Star, ShoppingCart, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/lib/i18n/LanguageContext";

const products = [
  {
    id: 1,
    name: "Mfuko wa Ngozi ya Asili",
    nameEn: "Handcrafted Leather Messenger Bag",
    seller: "Kigoma Crafts",
    price: 185000,
    originalPrice: 245000,
    rating: 4.8,
    reviews: 234,
    image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&h=400&fit=crop",
    badge: "Mauzo Bora",
    badgeEn: "Best Seller",
  },
  {
    id: 2,
    name: "Shuka za Kitanda za Pamba",
    nameEn: "Organic Cotton Sheet Set - Queen",
    seller: "Arusha Home Living",
    price: 125000,
    rating: 4.9,
    reviews: 567,
    image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=400&h=400&fit=crop",
    badge: "Rafiki kwa Mazingira",
    badgeEn: "Eco-Friendly",
  },
  {
    id: 3,
    name: "Vipokea Sauti vya Wireless",
    nameEn: "Wireless Noise-Cancelling Headphones",
    seller: "TechHub Dar",
    price: 289000,
    originalPrice: 365000,
    rating: 4.7,
    reviews: 891,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop",
    badge: "20% Punguzo",
    badgeEn: "20% Off",
  },
  {
    id: 4,
    name: "Seti ya Kutengenezea Kahawa",
    nameEn: "Ceramic Pour-Over Coffee Set",
    seller: "Tanzania Coffee Co.",
    price: 78000,
    rating: 4.9,
    reviews: 123,
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop",
  },
  {
    id: 5,
    name: "Picha za Mimea ya Asili",
    nameEn: "Vintage Botanical Print Collection",
    seller: "Zanzibar Art Gallery",
    price: 112000,
    rating: 4.6,
    reviews: 89,
    image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=400&h=400&fit=crop",
    badge: "Mpya",
    badgeEn: "New",
  },
  {
    id: 6,
    name: "Saa ya Mazoezi ya Kisasa",
    nameEn: "Smart Fitness Tracker Watch",
    seller: "FitLife TZ",
    price: 215000,
    originalPrice: 258000,
    rating: 4.5,
    reviews: 445,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop",
  },
  {
    id: 7,
    name: "Mapambo ya Ukuta ya Makuti",
    nameEn: "Handwoven Macramé Wall Hanging",
    seller: "Mwanza Crafts Studio",
    price: 92000,
    rating: 4.8,
    reviews: 167,
    image: "https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=400&h=400&fit=crop",
  },
  {
    id: 8,
    name: "Kisu cha Jiko la Ubora",
    nameEn: "Premium Kitchen Knife",
    seller: "Chef's Corner DSM",
    price: 275000,
    rating: 4.9,
    reviews: 312,
    image: "https://images.unsplash.com/photo-1593618998160-e34014e67546?w=400&h=400&fit=crop",
    badge: "Bora Zaidi",
    badgeEn: "Top Rated",
  },
];

export const FeaturedProducts = () => {
  const { t, language, formatCurrency } = useLanguage();

  return (
    <section className="py-16 lg:py-24 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-12">
          <div>
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-2">
              {t.featured.title}
            </h2>
            <p className="text-muted-foreground">
              {t.featured.subtitle}
            </p>
          </div>
          <Button variant="outline" className="group" asChild>
            <Link to="/products">
              {t.featured.viewAll}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {products.map((product, index) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              className="group bg-card rounded-2xl border border-border overflow-hidden hover-lift animate-fade-up"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              {/* Image Container */}
              <div className="relative aspect-square overflow-hidden bg-secondary/50">
                <img
                  src={product.image}
                  alt={language === 'sw' ? product.name : product.nameEn}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                {product.badge && (
                  <Badge 
                    variant={product.badge.includes("Punguzo") || product.badge.includes("Off") ? "coral" : product.badge === "Mpya" || product.badge === "New" ? "teal" : "secondary"}
                    className="absolute top-3 left-3"
                  >
                    {language === 'sw' ? product.badge : product.badgeEn}
                  </Badge>
                )}
                <button className="absolute top-3 right-3 p-2 rounded-full bg-background/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background">
                  <Heart className="h-4 w-4 text-foreground" />
                </button>
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="sm" variant="hero" className="w-full">
                    <ShoppingCart className="h-4 w-4 mr-1" />
                    {t.featured.addToCart}
                  </Button>
                </div>
              </div>

              {/* Content */}
              <div className="p-4">
                <p className="text-xs text-muted-foreground mb-1">{product.seller}</p>
                <h3 className="font-medium text-foreground text-sm lg:text-base mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                  {language === 'sw' ? product.name : product.nameEn}
                </h3>
                <div className="flex items-center gap-1 mb-2">
                  <Star className="h-3.5 w-3.5 fill-marketplace-amber text-marketplace-amber" />
                  <span className="text-sm font-medium text-foreground">{product.rating}</span>
                  <span className="text-xs text-muted-foreground">({product.reviews})</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-foreground">{formatCurrency(product.price)}</span>
                  {product.originalPrice && (
                    <span className="text-sm text-muted-foreground line-through">
                      {formatCurrency(product.originalPrice)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};