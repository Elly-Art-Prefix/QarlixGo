import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, MapPin, Package, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import BuyerChatbot from '@/components/chat/BuyerChatbot';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

interface Category {
  id: string;
  name: string;
  name_sw: string;
  slug: string;
  icon: string;
  color: string;
}

interface Product {
  id: string;
  name: string;
  name_sw: string | null;
  price: number;
  original_price: number | null;
  images: string[];
  rating: number;
  total_reviews: number;
  seller: { store_name: string };
}

const CategoryPage = () => {
  const { slug } = useParams();
  const { language, formatCurrency } = useLanguage();
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (slug) fetchCategoryAndProducts();
  }, [slug]);

  const fetchCategoryAndProducts = async () => {
    // Fetch category
    const { data: catData } = await supabase
      .from('categories')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    
    if (catData) {
      setCategory(catData);
      
      // Fetch products
      const { data: prodData } = await supabase
        .from('products')
        .select(`
          id, name, name_sw, price, original_price, images, rating, total_reviews,
          seller:sellers(store_name)
        `)
        .eq('category_id', catData.id)
        .eq('status', 'published')
        .order('created_at', { ascending: false });
      
      if (prodData) setProducts(prodData as unknown as Product[]);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded w-1/4 mb-8" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-card rounded-xl border border-border p-4">
                  <div className="aspect-square bg-muted rounded-lg mb-4" />
                  <div className="h-4 bg-muted rounded mb-2" />
                  <div className="h-4 bg-muted rounded w-2/3" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">
            {language === 'sw' ? 'Kundi halipatikani' : 'Category not found'}
          </h1>
          <Button asChild>
            <Link to="/products">{language === 'sw' ? 'Rudi kwa Bidhaa' : 'Browse Products'}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
            <Link to="/" className="hover:text-foreground">{language === 'sw' ? 'Nyumbani' : 'Home'}</Link>
            <span>/</span>
            <Link to="/products" className="hover:text-foreground">{language === 'sw' ? 'Bidhaa' : 'Products'}</Link>
            <span>/</span>
            <span className="text-foreground">{language === 'sw' ? category.name_sw : category.name}</span>
          </nav>
          <h1 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-2">
            {language === 'sw' ? category.name_sw : category.name}
          </h1>
          <p className="text-muted-foreground">
            {products.length} {language === 'sw' ? 'bidhaa katika kundi hili' : 'products in this category'}
          </p>
        </div>

        {/* Products Grid */}
        {products.length === 0 ? (
          <div className="text-center py-16">
            <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-lg">
              {language === 'sw' ? 'Hakuna bidhaa katika kundi hili bado' : 'No products in this category yet'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
            {products.map((product) => (
              <Link
                key={product.id}
                to={`/products/${product.id}`}
                className="group bg-card rounded-xl border border-border overflow-hidden hover-lift"
              >
                <div className="relative aspect-square overflow-hidden bg-secondary/50">
                  <img
                    src={product.images?.[0] || 'https://via.placeholder.com/400'}
                    alt={language === 'sw' && product.name_sw ? product.name_sw : product.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  {product.original_price && product.original_price > product.price && (
                    <Badge variant="coral" className="absolute top-3 left-3">
                      {Math.round((1 - product.price / product.original_price) * 100)}% OFF
                    </Badge>
                  )}
                </div>
                <div className="p-4">
                  <p className="text-xs text-muted-foreground mb-1">{product.seller?.store_name}</p>
                  <h3 className="font-medium text-foreground text-sm mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                    {language === 'sw' && product.name_sw ? product.name_sw : product.name}
                  </h3>
                  <div className="flex items-center gap-1 mb-2">
                    <Star className="h-3.5 w-3.5 fill-marketplace-amber text-marketplace-amber" />
                    <span className="text-sm font-medium">{product.rating || 0}</span>
                    <span className="text-xs text-muted-foreground">({product.total_reviews || 0})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground">{formatCurrency(product.price)}</span>
                    {product.original_price && product.original_price > product.price && (
                      <span className="text-sm text-muted-foreground line-through">
                        {formatCurrency(product.original_price)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <Footer />
      <BuyerChatbot />
    </div>
  );
};

export default CategoryPage;