import React, { useEffect, useState } from 'react';
import { Search, MoreVertical, CheckCircle, XCircle, Eye, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Seller {
  id: string;
  store_name: string;
  store_slug: string;
  location: string | null;
  phone: string | null;
  is_verified: boolean | null;
  total_products: number | null;
  total_sales: number | null;
  rating: number | null;
  created_at: string;
}

const AdminSellers: React.FC = () => {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchSellers();
  }, []);

  const fetchSellers = async () => {
    try {
      const { data, error } = await supabase
        .from('sellers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSellers(data || []);
    } catch (error) {
      console.error('Error fetching sellers:', error);
      toast.error('Failed to load sellers');
    } finally {
      setLoading(false);
    }
  };

  const toggleVerification = async (sellerId: string, currentStatus: boolean | null) => {
    try {
      const { error } = await supabase
        .from('sellers')
        .update({ is_verified: !currentStatus })
        .eq('id', sellerId);

      if (error) throw error;
      
      setSellers(prev => prev.map(s => 
        s.id === sellerId ? { ...s, is_verified: !currentStatus } : s
      ));
      toast.success(`Seller ${!currentStatus ? 'verified' : 'unverified'} successfully`);
    } catch (error) {
      console.error('Error updating seller:', error);
      toast.error('Failed to update seller');
    }
  };

  const deleteSeller = async (sellerId: string) => {
    if (!confirm('Are you sure you want to delete this seller? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('sellers')
        .delete()
        .eq('id', sellerId);

      if (error) throw error;
      
      setSellers(prev => prev.filter(s => s.id !== sellerId));
      toast.success('Seller deleted successfully');
    } catch (error) {
      console.error('Error deleting seller:', error);
      toast.error('Failed to delete seller');
    }
  };

  const filteredSellers = sellers.filter(seller =>
    seller.store_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    seller.location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Seller Management</h1>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <CardTitle>All Sellers ({sellers.length})</CardTitle>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search sellers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Store Name</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Products</TableHead>
                    <TableHead>Sales</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSellers.map((seller) => (
                    <TableRow key={seller.id}>
                      <TableCell className="font-medium">
                        {seller.store_name}
                      </TableCell>
                      <TableCell>{seller.location || 'N/A'}</TableCell>
                      <TableCell>{seller.total_products || 0}</TableCell>
                      <TableCell>{seller.total_sales || 0}</TableCell>
                      <TableCell>{seller.rating?.toFixed(1) || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge variant={seller.is_verified ? 'default' : 'secondary'}>
                          {seller.is_verified ? 'Verified' : 'Unverified'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Eye className="mr-2 h-4 w-4" />
                              View Store
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toggleVerification(seller.id, seller.is_verified)}>
                              {seller.is_verified ? (
                                <>
                                  <XCircle className="mr-2 h-4 w-4" />
                                  Remove Verification
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="mr-2 h-4 w-4" />
                                  Verify Seller
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="text-destructive"
                              onClick={() => deleteSeller(seller.id)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete Seller
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredSellers.length === 0 && (
                <p className="text-center py-8 text-muted-foreground">No sellers found</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSellers;
