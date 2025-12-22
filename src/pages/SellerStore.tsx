import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import BuyerChatbot from '@/components/chat/BuyerChatbot';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { MapPin, Phone, Star, Package, ShoppingBag, CheckCircle } from 'lucide-react';
import { ReportShopDialog } from '@/components/shop/ReportShopDialog';
import { ShareButton } from '@/components/share/ShareButton';

const SellerStore = () => {
  const { slug } = useParams<{ slug: string }>();
  const { language, formatCurrency } = useLanguage();

  const { data: seller, isLoading: sellerLoading } = useQuery({
    queryKey: ['seller', slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sellers')
        .select('*')
        .eq('store_slug', slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['seller-products', seller?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, categories(name, name_sw)')
        .eq('seller_id', seller!.id)
        .eq('status', 'published')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!seller?.id,
  });

  if (sellerLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-48 w-full rounded-xl mb-6" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-lg" />
            ))}
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!seller) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">
            {language === 'sw' ? 'Duka halipatikani' : 'Store not found'}
          </h1>
          <Link to="/products" className="text-primary hover:underline">
            {language === 'sw' ? 'Rudi kwenye bidhaa' : 'Back to products'}
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Store Banner */}
      <div className="relative h-48 md:h-64 bg-gradient-to-r from-primary/20 to-accent/20">
        {seller.banner_url && (
          <img
            src={seller.banner_url}
            alt={seller.store_name}
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
      </div>

      <div className="container mx-auto px-4">
        {/* Store Info */}
        <div className="relative -mt-16 mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-end gap-4">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-xl border-4 border-background bg-muted overflow-hidden shadow-lg">
              {seller.logo_url ? (
                <img
                  src={seller.logo_url}
                  alt={seller.store_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-primary/10">
                  <ShoppingBag className="w-12 h-12 text-primary" />
                </div>
              )}
            </div>
            
            <div className="flex-1 pb-2">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                  {seller.store_name}
                </h1>
                {seller.is_verified && (
                  <CheckCircle className="w-6 h-6 text-primary fill-primary/20" />
                )}
              </div>
              
              <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm">
                {seller.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {seller.location}
                  </span>
                )}
                {seller.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-4 h-4" />
                    {seller.phone}
                  </span>
                )}
              </div>
            </div>

            {/* Stats */}
            <div className="flex gap-6 text-center">
              <div>
                <div className="flex items-center justify-center gap-1 text-xl font-bold text-foreground">
                  <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                  {Number(seller.rating || 0).toFixed(1)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {seller.total_reviews} {language === 'sw' ? 'maoni' : 'reviews'}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-center gap-1 text-xl font-bold text-foreground">
                  <Package className="w-5 h-5 text-primary" />
                  {seller.total_products || 0}
                </div>
                <div className="text-xs text-muted-foreground">
                  {language === 'sw' ? 'bidhaa' : 'products'}
                </div>
              </div>
              <div>
                <div className="text-xl font-bold text-foreground">
                  {seller.total_sales || 0}
                </div>
                <div className="text-xs text-muted-foreground">
                  {language === 'sw' ? 'mauzo' : 'sales'}
                </div>
              </div>
            </div>
          </div>

          {seller.description && (
            <p className="mt-4 text-muted-foreground max-w-2xl">
              {language === 'sw' && seller.description_sw ? seller.description_sw : seller.description}
            </p>
          )}

          {/* Share & Report Buttons */}
          <div className="mt-4 flex items-center gap-3">
            <ShareButton 
              url={`/store/${seller.store_slug}`}
              title={seller.store_name}
              text={language === 'sw' 
                ? `Angalia duka la ${seller.store_name} kwenye soko letu!` 
                : `Check out ${seller.store_name}'s store on our marketplace!`}
            />
            <ReportShopDialog sellerId={seller.id} storeName={seller.store_name} />
          </div>
        </div>

        {/* Products */}
        <div className="pb-12">
          <h2 className="text-xl font-semibold text-foreground mb-6">
            {language === 'sw' ? 'Bidhaa zote' : 'All Products'} 
            {products && ` (${products.length})`}
          </h2>

          {productsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <Skeleton key={i} className="h-72 rounded-lg" />
              ))}
            </div>
          ) : products && products.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((product) => (
                <Link key={product.id} to={`/products/${product.id}`}>
                  <Card className="group overflow-hidden hover:shadow-lg transition-all duration-300 border-border/50 hover:border-primary/30">
                    <div className="aspect-square overflow-hidden bg-muted">
                      {product.images && product.images[0] ? (
                        <img
                          src={product.images[0]}
                          alt={language === 'sw' && product.name_sw ? product.name_sw : product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="w-12 h-12 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>
                    <CardContent className="p-3">
                      {product.categories && (
                        <Badge variant="secondary" className="mb-2 text-xs">
                          {language === 'sw' && product.categories.name_sw 
                            ? product.categories.name_sw 
                            : product.categories.name}
                        </Badge>
                      )}
                      <h3 className="font-medium text-foreground line-clamp-2 text-sm mb-2">
                        {language === 'sw' && product.name_sw ? product.name_sw : product.name}
                      </h3>
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-primary">
                            {formatCurrency(Number(product.price))}
                          </span>
                          {product.original_price && Number(product.original_price) > Number(product.price) && (
                            <span className="text-xs text-muted-foreground line-through ml-2">
                              {formatCurrency(Number(product.original_price))}
                            </span>
                          )}
                        </div>
                        {product.rating && Number(product.rating) > 0 && (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                            {Number(product.rating).toFixed(1)}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>{language === 'sw' ? 'Hakuna bidhaa bado' : 'No products yet'}</p>
            </div>
          )}
        </div>
      </div>

      <Footer />
      <BuyerChatbot />
    </div>
  );
};

export default SellerStore;
