import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useCart } from "@/lib/cart/CartContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { Star, ShoppingCart, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface PromotedProduct {
  id: string;
  name: string;
  name_sw: string | null;
  price: number;
  original_price: number | null;
  rating: number | null;
  images: string[] | null;
  seller: {
    id: string;
    store_name: string;
  } | null;
}

export const PromotedListingsCarousel = () => {
  const [products, setProducts] = useState<PromotedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const { language, t } = useLanguage();
  const { addItem } = useCart();

  useEffect(() => {
    fetchPromotedProducts();
  }, []);

  const fetchPromotedProducts = async () => {
    try {
      const now = new Date().toISOString();
      
      const { data, error } = await supabase
        .from("featured_listings")
        .select(`
          id,
          product:products (
            id,
            name,
            name_sw,
            price,
            original_price,
            rating,
            images,
            seller:sellers (
              id,
              store_name
            )
          )
        `)
        .eq("is_active", true)
        .lte("starts_at", now)
        .gte("ends_at", now)
        .order("price_paid", { ascending: false });

      if (error) throw error;

      const promotedProducts = data
        ?.filter((item: any) => item.product)
        .map((item: any) => item.product) || [];

      setProducts(promotedProducts);
    } catch (error) {
      console.error("Error fetching promoted products:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (e: React.MouseEvent, product: PromotedProduct) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      productId: product.id,
      productName: language === "sw" && product.name_sw ? product.name_sw : product.name,
      price: product.price,
      image: product.images?.[0] || "/placeholder.svg",
      sellerId: product.seller?.id || "",
      sellerName: product.seller?.store_name || "",
    });
    toast.success(language === "sw" ? "Imeongezwa kwenye kikapu" : "Added to cart");
  };

  if (loading) {
    return (
      <section className="py-12 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2 mb-8">
            <Skeleton className="h-8 w-8" />
            <Skeleton className="h-8 w-48" />
          </div>
          <div className="flex gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-80 w-72 flex-shrink-0" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="py-12 relative overflow-hidden">
      {/* Glassmorphic background */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 backdrop-blur-3xl" />
      <div className="absolute top-0 left-1/4 w-72 h-72 bg-primary/15 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-56 h-56 bg-marketplace-teal/10 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-primary/20 rounded-full backdrop-blur-sm border border-primary/30">
            <Sparkles className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
              {language === "sw" ? "Bidhaa Zinazotangazwa" : "Promoted Products"}
            </h2>
            <p className="text-muted-foreground text-sm">
              {language === "sw" ? "Bidhaa bora kutoka kwa wauzaji wetu" : "Top picks from our sellers"}
            </p>
          </div>
        </div>

        <Carousel
          opts={{
            align: "start",
            loop: true,
          }}
          plugins={[
            Autoplay({
              delay: 4000,
              stopOnInteraction: true,
              stopOnMouseEnter: true,
            }),
          ]}
          className="w-full"
        >
          <CarouselContent className="-ml-4">
            {products.map((product) => (
              <CarouselItem key={product.id} className="pl-4 basis-full sm:basis-1/2 md:basis-1/3 lg:basis-1/4">
                <Link to={`/product/${product.id}`}>
                  <div className="group relative backdrop-blur-lg bg-card/80 rounded-xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 border border-border/50 h-full">
                    {/* Promoted Badge */}
                    <div className="absolute top-3 left-3 z-10">
                      <Badge className="bg-primary/90 text-primary-foreground flex items-center gap-1 backdrop-blur-sm">
                        <Sparkles className="h-3 w-3" />
                        {language === "sw" ? "Tangazwa" : "Promoted"}
                      </Badge>
                    </div>

                    {/* Discount Badge */}
                    {product.original_price && product.original_price > product.price && (
                      <div className="absolute top-3 right-3 z-10">
                        <Badge variant="destructive" className="backdrop-blur-sm">
                          -{Math.round(((product.original_price - product.price) / product.original_price) * 100)}%
                        </Badge>
                      </div>
                    )}

                    {/* Image */}
                    <div className="aspect-square overflow-hidden bg-muted">
                      <img
                        src={product.images?.[0] || "/placeholder.svg"}
                        alt={language === "sw" && product.name_sw ? product.name_sw : product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    {/* Content */}
                    <div className="p-4">
                      <p className="text-xs text-muted-foreground mb-1 font-mono">
                        {product.seller?.store_name}
                      </p>
                      <h3 className="font-semibold text-foreground line-clamp-2 mb-2 group-hover:text-primary transition-colors">
                        {language === "sw" && product.name_sw ? product.name_sw : product.name}
                      </h3>

                      {/* Rating */}
                      <div className="flex items-center gap-1 mb-3">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        <span className="text-sm font-medium font-mono">
                          {product.rating?.toFixed(1) || "0.0"}
                        </span>
                      </div>

                      {/* Price */}
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-lg font-bold text-primary font-mono">
                            TZS {product.price.toLocaleString()}
                          </span>
                          {product.original_price && product.original_price > product.price && (
                            <span className="text-sm text-muted-foreground line-through ml-2 font-mono">
                              TZS {product.original_price.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <Button
                          size="icon"
                          variant="secondary"
                          className="h-9 w-9 backdrop-blur-sm bg-secondary/80"
                          onClick={(e) => handleAddToCart(e, product)}
                        >
                          <ShoppingCart className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </Link>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden md:flex -left-4 backdrop-blur-sm bg-background/80" />
          <CarouselNext className="hidden md:flex -right-4 backdrop-blur-sm bg-background/80" />
        </Carousel>
      </div>
    </section>
  );
};
