import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, Heart, ShoppingCart, Minus, Plus, ChevronLeft, ChevronRight, Truck, Shield, RefreshCw, Store as StoreIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import BuyerChatbot from '@/components/chat/BuyerChatbot';
import { ProductReviewList } from '@/components/reviews/ProductReviewList';
import { ContactSellerButton } from '@/components/messaging/ContactSellerButton';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useCart } from '@/lib/cart/CartContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Product {
  id: string;
  name: string;
  name_sw: string | null;
  description: string | null;
  description_sw: string | null;
  price: number;
  original_price: number | null;
  stock_quantity: number;
  images: string[];
  rating: number;
  total_reviews: number;
  seller: {
    id: string;
    store_name: string;
    store_slug: string;
    location: string;
    rating: number;
    is_verified: boolean;
  };
  category: { name: string; name_sw: string } | null;
}

const ProductDetail = () => {
  const { id } = useParams();
  const { language, formatCurrency } = useLanguage();
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    if (id) fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        seller:sellers(id, store_name, store_slug, location, rating, is_verified),
        category:categories(name, name_sw)
      `)
      .eq('id', id)
      .eq('status', 'published')
      .maybeSingle();

    if (data) setProduct(data as unknown as Product);
    setLoading(false);
  };

  const handleAddToCart = () => {
    if (!product) return;
    
    addItem({
      productId: product.id,
      productName: language === 'sw' && product.name_sw ? product.name_sw : product.name,
      price: product.price,
      quantity,
      image: product.images?.[0],
      sellerId: product.seller.id,
      sellerName: product.seller.store_name
    });
    
    toast.success(language === 'sw' ? 'Imeongezwa kwenye kikapu!' : 'Added to cart!');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse grid md:grid-cols-2 gap-8">
            <div className="aspect-square bg-muted rounded-xl" />
            <div className="space-y-4">
              <div className="h-8 bg-muted rounded w-3/4" />
              <div className="h-4 bg-muted rounded w-1/2" />
              <div className="h-6 bg-muted rounded w-1/4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">
            {language === 'sw' ? 'Bidhaa haipatikani' : 'Product not found'}
          </h1>
          <Button asChild>
            <Link to="/products">{language === 'sw' ? 'Rudi kwa Bidhaa' : 'Back to Products'}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const images = product.images?.length > 0 ? product.images : ['https://via.placeholder.com/600'];
  const discountPercent = product.original_price && product.original_price > product.price
    ? Math.round((1 - product.price / product.original_price) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <Link to="/" className="hover:text-foreground">{language === 'sw' ? 'Nyumbani' : 'Home'}</Link>
          <span>/</span>
          <Link to="/products" className="hover:text-foreground">{language === 'sw' ? 'Bidhaa' : 'Products'}</Link>
          <span>/</span>
          <span className="text-foreground">{language === 'sw' && product.name_sw ? product.name_sw : product.name}</span>
        </nav>

        <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
          {/* Image Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-secondary/50">
              <img
                src={images[selectedImage]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
              {discountPercent > 0 && (
                <Badge variant="coral" className="absolute top-4 left-4 text-lg px-3 py-1">
                  {discountPercent}% OFF
                </Badge>
              )}
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setSelectedImage(i => i > 0 ? i - 1 : images.length - 1)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setSelectedImage(i => i < images.length - 1 ? i + 1 : 0)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={`shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 ${
                      selectedImage === i ? 'border-primary' : 'border-transparent'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Category & Rating */}
            <div className="flex items-center gap-4">
              {product.category && (
                <Badge variant="secondary">
                  {language === 'sw' ? product.category.name_sw : product.category.name}
                </Badge>
              )}
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-marketplace-amber text-marketplace-amber" />
                <span className="font-medium">{product.rating || 0}</span>
                <span className="text-muted-foreground">({product.total_reviews || 0} {language === 'sw' ? 'maoni' : 'reviews'})</span>
              </div>
            </div>

            {/* Title */}
            <h1 className="font-display text-3xl lg:text-4xl font-bold text-foreground">
              {language === 'sw' && product.name_sw ? product.name_sw : product.name}
            </h1>

            {/* Seller */}
            <Link 
              to={`/store/${product.seller.store_slug}`}
              className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            >
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                <StoreIcon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-medium flex items-center gap-2">
                  {product.seller.store_name}
                  {product.seller.is_verified && (
                    <Badge variant="teal" className="text-xs">{language === 'sw' ? 'Imethibitishwa' : 'Verified'}</Badge>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">{product.seller.location}</p>
              </div>
            </Link>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="font-display text-4xl font-bold text-foreground">
                {formatCurrency(product.price)}
              </span>
              {product.original_price && product.original_price > product.price && (
                <span className="text-xl text-muted-foreground line-through">
                  {formatCurrency(product.original_price)}
                </span>
              )}
            </div>

            {/* Stock */}
            <p className={`text-sm ${product.stock_quantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {product.stock_quantity > 0 
                ? `${product.stock_quantity} ${language === 'sw' ? 'zinapatikana' : 'in stock'}`
                : language === 'sw' ? 'Hazipatikani' : 'Out of stock'}
            </p>

            {/* Quantity & Add to Cart */}
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-border rounded-lg">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="p-3 hover:bg-secondary"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-12 text-center font-medium">{quantity}</span>
                <button
                  onClick={() => setQuantity(q => Math.min(product.stock_quantity, q + 1))}
                  className="p-3 hover:bg-secondary"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <Button 
                size="lg" 
                className="flex-1" 
                disabled={product.stock_quantity === 0}
                onClick={handleAddToCart}
              >
                <ShoppingCart className="h-5 w-5 mr-2" />
                {language === 'sw' ? 'Ongeza Kwenye Kikapu' : 'Add to Cart'}
              </Button>
              <Button size="lg" variant="outline">
                <Heart className="h-5 w-5" />
              </Button>
            </div>

            {/* Contact Seller Button */}
            <ContactSellerButton
              sellerId={product.seller.id}
              productId={product.id}
              sellerName={product.seller.store_name}
              variant="outline"
              className="w-full"
            />

            {/* Trust Badges */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
              <div className="text-center">
                <Truck className="h-6 w-6 mx-auto mb-2 text-marketplace-teal" />
                <p className="text-xs text-muted-foreground">
                  {language === 'sw' ? 'Usafirishaji wa Haraka' : 'Fast Delivery'}
                </p>
              </div>
              <div className="text-center">
                <Shield className="h-6 w-6 mx-auto mb-2 text-marketplace-teal" />
                <p className="text-xs text-muted-foreground">
                  {language === 'sw' ? 'Malipo Salama' : 'Secure Payment'}
                </p>
              </div>
              <div className="text-center">
                <RefreshCw className="h-6 w-6 mx-auto mb-2 text-marketplace-teal" />
                <p className="text-xs text-muted-foreground">
                  {language === 'sw' ? 'Urudishaji Rahisi' : 'Easy Returns'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Description Tabs */}
        <Tabs defaultValue="description" className="mt-12">
          <TabsList>
            <TabsTrigger value="description">{language === 'sw' ? 'Maelezo' : 'Description'}</TabsTrigger>
            <TabsTrigger value="reviews">{language === 'sw' ? 'Maoni' : 'Reviews'} ({product.total_reviews || 0})</TabsTrigger>
          </TabsList>
          <TabsContent value="description" className="mt-6">
            <div className="prose prose-slate max-w-none">
              <p className="text-muted-foreground">
                {language === 'sw' && product.description_sw 
                  ? product.description_sw 
                  : product.description || (language === 'sw' ? 'Hakuna maelezo' : 'No description available')}
              </p>
            </div>
          </TabsContent>
          <TabsContent value="reviews" className="mt-6">
            <ProductReviewList productId={product.id} sellerId={product.seller.id} />
          </TabsContent>
        </Tabs>
      </div>

      <Footer />
      <BuyerChatbot />
    </div>
  );
};

export default ProductDetail;