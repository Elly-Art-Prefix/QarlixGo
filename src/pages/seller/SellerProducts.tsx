import { useState, useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Plus, Search, MoreVertical, Edit, Trash2, Eye, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Product {
  id: string;
  name: string;
  price: number;
  stock_quantity: number;
  status: string;
  images: string[];
  created_at: string;
  category: { name: string; name_sw: string } | null;
}

const SellerProducts = () => {
  const { language, formatCurrency } = useLanguage();
  const { seller } = useOutletContext<{ seller: { id: string } }>();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (seller?.id) fetchProducts();
  }, [seller]);

  const fetchProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select('*, category:categories(name, name_sw)')
      .eq('seller_id', seller.id)
      .order('created_at', { ascending: false });

    if (data) setProducts(data as unknown as Product[]);
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm(language === 'sw' ? 'Una uhakika unataka kufuta bidhaa hii?' : 'Are you sure you want to delete this product?')) {
      return;
    }

    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      toast.error(language === 'sw' ? 'Imeshindikana kufuta' : 'Failed to delete');
    } else {
      toast.success(language === 'sw' ? 'Bidhaa imefutwa' : 'Product deleted');
      fetchProducts();
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    const { error } = await supabase
      .from('products')
      .update({ status })
      .eq('id', id);

    if (error) {
      toast.error(language === 'sw' ? 'Imeshindikana kubadilisha' : 'Failed to update');
    } else {
      toast.success(language === 'sw' ? 'Hali imebadilishwa' : 'Status updated');
      fetchProducts();
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return <Badge variant="success">{language === 'sw' ? 'Imechapishwa' : 'Published'}</Badge>;
      case 'draft':
        return <Badge variant="secondary">{language === 'sw' ? 'Rasimu' : 'Draft'}</Badge>;
      case 'archived':
        return <Badge variant="outline">{language === 'sw' ? 'Imehifadhiwa' : 'Archived'}</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            {language === 'sw' ? 'Bidhaa Zangu' : 'My Products'}
          </h1>
          <p className="text-muted-foreground">
            {products.length} {language === 'sw' ? 'bidhaa' : 'products'}
          </p>
        </div>
        <Button asChild>
          <Link to="/seller/products/new">
            <Plus className="h-4 w-4 mr-2" />
            {language === 'sw' ? 'Ongeza Bidhaa' : 'Add Product'}
          </Link>
        </Button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={language === 'sw' ? 'Tafuta bidhaa...' : 'Search products...'}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 max-w-sm"
        />
      </div>

      {loading ? (
        <div className="bg-card rounded-xl border border-border p-8 text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-card rounded-xl border border-border p-12 text-center">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg mb-2">
            {language === 'sw' ? 'Hakuna bidhaa bado' : 'No products yet'}
          </h3>
          <p className="text-muted-foreground mb-4">
            {language === 'sw' ? 'Ongeza bidhaa yako ya kwanza kuanza kuuza' : 'Add your first product to start selling'}
          </p>
          <Button asChild>
            <Link to="/seller/products/new">
              <Plus className="h-4 w-4 mr-2" />
              {language === 'sw' ? 'Ongeza Bidhaa' : 'Add Product'}
            </Link>
          </Button>
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{language === 'sw' ? 'Bidhaa' : 'Product'}</TableHead>
                <TableHead>{language === 'sw' ? 'Kundi' : 'Category'}</TableHead>
                <TableHead>{language === 'sw' ? 'Bei' : 'Price'}</TableHead>
                <TableHead>{language === 'sw' ? 'Stoki' : 'Stock'}</TableHead>
                <TableHead>{language === 'sw' ? 'Hali' : 'Status'}</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img
                        src={product.images?.[0] || 'https://via.placeholder.com/50'}
                        alt={product.name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                      <span className="font-medium">{product.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {product.category 
                      ? (language === 'sw' ? product.category.name_sw : product.category.name)
                      : '-'}
                  </TableCell>
                  <TableCell>{formatCurrency(product.price)}</TableCell>
                  <TableCell>
                    <span className={product.stock_quantity < 10 ? 'text-destructive' : ''}>
                      {product.stock_quantity}
                    </span>
                  </TableCell>
                  <TableCell>{getStatusBadge(product.status)}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link to={`/product/${product.id}`}>
                            <Eye className="h-4 w-4 mr-2" />
                            {language === 'sw' ? 'Angalia' : 'View'}
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link to={`/seller/products/${product.id}/edit`}>
                            <Edit className="h-4 w-4 mr-2" />
                            {language === 'sw' ? 'Hariri' : 'Edit'}
                          </Link>
                        </DropdownMenuItem>
                        {product.status === 'draft' && (
                          <DropdownMenuItem onClick={() => handleStatusChange(product.id, 'published')}>
                            {language === 'sw' ? 'Chapisha' : 'Publish'}
                          </DropdownMenuItem>
                        )}
                        {product.status === 'published' && (
                          <DropdownMenuItem onClick={() => handleStatusChange(product.id, 'draft')}>
                            {language === 'sw' ? 'Ondoa' : 'Unpublish'}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem 
                          onClick={() => handleDelete(product.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          {language === 'sw' ? 'Futa' : 'Delete'}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default SellerProducts;