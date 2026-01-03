import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, Star, ShoppingCart, ArrowRight, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useCart } from "@/lib/cart/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Product {
  id: string;
  name: string;
  name_sw: string | null;
  price: number;
  original_price: number | null;
  rating: number;
  total_reviews: number;
  images: string[];
  is_featured: boolean;
  seller_id: string;
  seller: { id: string; store_name: string } | null;
}

export const FeaturedProducts = () => {
  const { t, language, formatCurrency } = useLanguage();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select(`
        id, name, name_sw, price, original_price, rating, total_reviews, images, is_featured, seller_id,
        seller:sellers(id, store_name)
      `)
      .eq('status', 'published')
      .order('total_sales', { ascending: false })
      .limit(8);

    if (data) setProducts(data as unknown as Product[]);
    setLoading(false);
  };

  const handleAddToCart = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    
    addItem({
      productId: product.id,
      productName: language === 'sw' && product.name_sw ? product.name_sw : product.name,
      price: product.price,
      image: product.images?.[0],
      sellerId: product.seller?.id || product.seller_id,
      sellerName: product.seller?.store_name || 'Unknown Seller'
    });
    
    toast.success(language === 'sw' ? 'Imeongezwa kwenye kikapu!' : 'Added to cart!');
  };

  if (loading) {
    return (
      <section className="py-16 lg:py-24 bg-secondary/30">
        <div className="container mx-auto px-4">
          <Skeleton className="h-10 w-64 mb-8" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-80 rounded-2xl" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return (
      <section className="py-16 lg:py-24 bg-secondary/30">
        <div className="container mx-auto px-4">
          <div className="text-center py-12">
            <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="font-display text-2xl font-bold text-foreground mb-2">
              {language === 'sw' ? 'Hakuna bidhaa bado' : 'No products yet'}
            </h2>
            <p className="text-muted-foreground mb-6">
              {language === 'sw' 
                ? 'Wauzaji wataanza kuongeza bidhaa hivi karibuni' 
                : 'Sellers will start adding products soon'}
            </p>
            <Button asChild>
              <Link to="/seller/setup">
                {language === 'sw' ? 'Kuwa Muuzaji' : 'Become a Seller'}
              </Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 lg:py-24 relative overflow-hidden">
      {/* Glassmorphic background */}
      <div className="absolute inset-0 bg-secondary/20 backdrop-blur-3xl" />
      <div className="absolute top-20 right-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-10 w-56 h-56 bg-marketplace-warning/10 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-12">
          <div>
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-2 tracking-tight">
              {t.featured.title}
            </h2>
            <p className="text-muted-foreground">
              {t.featured.subtitle}
            </p>
          </div>
          <Button variant="outline" className="group backdrop-blur-sm bg-card/50" asChild>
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
              to={`/products/${product.id}`}
              className="group backdrop-blur-lg bg-card/80 rounded-2xl border border-border/50 overflow-hidden hover-lift animate-fade-up shadow-lg"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              {/* Image Container */}
              <div className="relative aspect-square overflow-hidden bg-secondary/50">
                {product.images && product.images[0] ? (
                  <img
                    src={product.images[0]}
                    alt={language === 'sw' && product.name_sw ? product.name_sw : product.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="h-12 w-12 text-muted-foreground/50" />
                  </div>
                )}
                {product.original_price && product.original_price > product.price && (
                  <Badge variant="coral" className="absolute top-3 left-3 backdrop-blur-sm">
                    {Math.round((1 - product.price / product.original_price) * 100)}% OFF
                  </Badge>
                )}
                {product.is_featured && (
                  <Badge variant="teal" className="absolute top-3 left-3 backdrop-blur-sm">
                    {language === 'sw' ? 'Maarufu' : 'Featured'}
                  </Badge>
                )}
                <button className="absolute top-3 right-3 p-2 rounded-full bg-background/60 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background/80">
                  <Heart className="h-4 w-4 text-foreground" />
                </button>
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="sm" variant="hero" className="w-full backdrop-blur-sm" onClick={(e) => handleAddToCart(e, product)}>
                    <ShoppingCart className="h-4 w-4 mr-1" />
                    {t.featured.addToCart}
                  </Button>
                </div>
              </div>

              {/* Content */}
              <div className="p-4">
                <p className="text-xs text-muted-foreground mb-1 font-mono">
                  {product.seller?.store_name || 'Unknown Seller'}
                </p>
                <h3 className="font-medium text-foreground text-sm lg:text-base mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                  {language === 'sw' && product.name_sw ? product.name_sw : product.name}
                </h3>
                <div className="flex items-center gap-1 mb-2">
                  <Star className="h-3.5 w-3.5 fill-marketplace-amber text-marketplace-amber" />
                  <span className="text-sm font-medium text-foreground font-mono">{Number(product.rating || 0).toFixed(1)}</span>
                  <span className="text-xs text-muted-foreground">({product.total_reviews || 0})</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-foreground font-mono">{formatCurrency(product.price)}</span>
                  {product.original_price && product.original_price > product.price && (
                    <span className="text-sm text-muted-foreground line-through font-mono">
                      {formatCurrency(product.original_price)}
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
