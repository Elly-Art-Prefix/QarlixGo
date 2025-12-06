import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Filter, SlidersHorizontal, Star, Heart, ShoppingCart, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import BuyerChatbot from '@/components/chat/BuyerChatbot';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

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
  category: { name: string; name_sw: string } | null;
}

interface Category {
  id: string;
  name: string;
  name_sw: string;
  slug: string;
}

const Products = () => {
  const { language, formatCurrency, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1000000]);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('newest');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchProducts();
  }, [selectedCategory, sortBy, minRating]);

  const fetchCategories = async () => {
    const { data } = await supabase.from('categories').select('*').order('name');
    if (data) setCategories(data);
  };

  const fetchProducts = async () => {
    setLoading(true);
    let query = supabase
      .from('products')
      .select(`
        id, name, name_sw, price, original_price, images, rating, total_reviews,
        seller:sellers(store_name),
        category:categories(name, name_sw)
      `)
      .eq('status', 'published');

    if (selectedCategory) {
      const cat = categories.find(c => c.slug === selectedCategory);
      if (cat) query = query.eq('category_id', cat.id);
    }

    if (minRating > 0) {
      query = query.gte('rating', minRating);
    }

    if (sortBy === 'price-low') {
      query = query.order('price', { ascending: true });
    } else if (sortBy === 'price-high') {
      query = query.order('price', { ascending: false });
    } else if (sortBy === 'rating') {
      query = query.order('rating', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data } = await query.limit(24);
    if (data) {
      const filtered = data.filter(p => 
        p.price >= priceRange[0] && p.price <= priceRange[1]
      );
      setProducts(filtered as unknown as Product[]);
    }
    setLoading(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams({ q: searchQuery, category: selectedCategory });
    fetchProducts();
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setPriceRange([0, 1000000]);
    setMinRating(0);
    setSortBy('newest');
    setSearchQuery('');
    setSearchParams({});
  };

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="font-semibold mb-3">{language === 'sw' ? 'Makundi' : 'Categories'}</h3>
        <div className="space-y-2">
          {categories.map(cat => (
            <label key={cat.id} className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={selectedCategory === cat.slug}
                onCheckedChange={(checked) => setSelectedCategory(checked ? cat.slug : '')}
              />
              <span className="text-sm">{language === 'sw' ? cat.name_sw : cat.name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="font-semibold mb-3">{language === 'sw' ? 'Bei' : 'Price Range'}</h3>
        <Slider
          value={priceRange}
          onValueChange={(v) => setPriceRange(v as [number, number])}
          max={1000000}
          step={10000}
          className="mb-2"
        />
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>{formatCurrency(priceRange[0])}</span>
          <span>{formatCurrency(priceRange[1])}</span>
        </div>
      </div>

      {/* Rating */}
      <div>
        <h3 className="font-semibold mb-3">{language === 'sw' ? 'Ukadiriaji' : 'Minimum Rating'}</h3>
        <div className="space-y-2">
          {[4, 3, 2, 1].map(rating => (
            <label key={rating} className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={minRating === rating}
                onCheckedChange={(checked) => setMinRating(checked ? rating : 0)}
              />
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < rating ? 'fill-marketplace-amber text-marketplace-amber' : 'text-muted'}`}
                  />
                ))}
                <span className="text-sm ml-1">{language === 'sw' ? '& zaidi' : '& up'}</span>
              </div>
            </label>
          ))}
        </div>
      </div>

      <Button variant="outline" className="w-full" onClick={clearFilters}>
        {language === 'sw' ? 'Futa Vichujio' : 'Clear Filters'}
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">
              {language === 'sw' ? 'Bidhaa Zote' : 'All Products'}
            </h1>
            <p className="text-muted-foreground">
              {products.length} {language === 'sw' ? 'bidhaa zimepatikana' : 'products found'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder={language === 'sw' ? 'Tafuta bidhaa...' : 'Search products...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-64"
              />
            </form>

            {/* Sort */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">{language === 'sw' ? 'Mpya Zaidi' : 'Newest'}</SelectItem>
                <SelectItem value="price-low">{language === 'sw' ? 'Bei: Chini - Juu' : 'Price: Low to High'}</SelectItem>
                <SelectItem value="price-high">{language === 'sw' ? 'Bei: Juu - Chini' : 'Price: High to Low'}</SelectItem>
                <SelectItem value="rating">{language === 'sw' ? 'Ukadiriaji Bora' : 'Top Rated'}</SelectItem>
              </SelectContent>
            </Select>

            {/* Mobile Filter */}
            <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="md:hidden">
                  <SlidersHorizontal className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left">
                <SheetHeader>
                  <SheetTitle>{language === 'sw' ? 'Vichujio' : 'Filters'}</SheetTitle>
                </SheetHeader>
                <div className="mt-6">
                  <FilterContent />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <div className="flex gap-8">
          {/* Desktop Filters */}
          <aside className="hidden md:block w-64 shrink-0">
            <div className="sticky top-24 bg-card rounded-xl border border-border p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  {language === 'sw' ? 'Vichujio' : 'Filters'}
                </h2>
              </div>
              <FilterContent />
            </div>
          </aside>

          {/* Products Grid */}
          <div className="flex-1">
            {loading ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-card rounded-xl border border-border p-4 animate-pulse">
                    <div className="aspect-square bg-muted rounded-lg mb-4" />
                    <div className="h-4 bg-muted rounded mb-2" />
                    <div className="h-4 bg-muted rounded w-2/3" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-muted-foreground text-lg">
                  {language === 'sw' ? 'Hakuna bidhaa zilizopatikana' : 'No products found'}
                </p>
                <Button variant="outline" className="mt-4" onClick={clearFilters}>
                  {language === 'sw' ? 'Futa Vichujio' : 'Clear Filters'}
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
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
                      <button className="absolute top-3 right-3 p-2 rounded-full bg-background/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
                        <Heart className="h-4 w-4" />
                      </button>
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
        </div>
      </div>

      <Footer />
      <BuyerChatbot />
    </div>
  );
};

export default Products;