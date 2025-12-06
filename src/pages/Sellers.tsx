import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, MapPin, CheckCircle, Package, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import BuyerChatbot from '@/components/chat/BuyerChatbot';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';

interface Seller {
  id: string;
  store_name: string;
  store_slug: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  location: string | null;
  is_verified: boolean;
  rating: number;
  total_reviews: number;
  total_products: number;
  total_sales: number;
}

const Sellers = () => {
  const { language } = useLanguage();
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchSellers();
  }, []);

  const fetchSellers = async () => {
    const { data, error } = await supabase
      .from('sellers')
      .select('*')
      .order('rating', { ascending: false });

    if (data) setSellers(data);
    setLoading(false);
  };

  const filteredSellers = sellers.filter(seller =>
    seller.store_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    seller.location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">
              {language === 'sw' ? 'Wauzaji Wote' : 'All Sellers'}
            </h1>
            <p className="text-muted-foreground">
              {filteredSellers.length} {language === 'sw' ? 'wauzaji wamepatikana' : 'sellers found'}
            </p>
          </div>

          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder={language === 'sw' ? 'Tafuta wauzaji...' : 'Search sellers...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Sellers Grid */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-card rounded-xl border border-border overflow-hidden animate-pulse">
                <div className="h-32 bg-muted" />
                <div className="p-4">
                  <div className="h-6 bg-muted rounded w-1/2 mb-2" />
                  <div className="h-4 bg-muted rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredSellers.length === 0 ? (
          <div className="text-center py-16">
            <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-lg text-muted-foreground">
              {language === 'sw' ? 'Hakuna wauzaji waliopatikana' : 'No sellers found'}
            </p>
            {searchQuery && (
              <Button variant="outline" className="mt-4" onClick={() => setSearchQuery('')}>
                {language === 'sw' ? 'Futa Utafutaji' : 'Clear Search'}
              </Button>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSellers.map((seller) => (
              <Link
                key={seller.id}
                to={`/store/${seller.store_slug}`}
                className="group bg-card rounded-xl border border-border overflow-hidden hover:shadow-lg transition-all duration-300"
              >
                {/* Banner */}
                <div className="relative h-32 bg-gradient-to-r from-primary/20 to-accent/20">
                  {seller.banner_url && (
                    <img
                      src={seller.banner_url}
                      alt={seller.store_name}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-background/60 to-transparent" />
                </div>

                {/* Content */}
                <div className="relative px-4 pb-4">
                  {/* Avatar */}
                  <div className="absolute -top-8 left-4">
                    <div className="w-16 h-16 rounded-xl border-4 border-background bg-muted overflow-hidden">
                      {seller.logo_url ? (
                        <img
                          src={seller.logo_url}
                          alt={seller.store_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-lg">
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
                        <span className="font-medium">{Number(seller.rating || 0).toFixed(1)}</span>
                        <span className="text-muted-foreground">({seller.total_reviews || 0})</span>
                      </div>
                      <div className="text-muted-foreground">
                        {seller.total_products || 0} {language === 'sw' ? 'bidhaa' : 'products'}
                      </div>
                    </div>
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

export default Sellers;
