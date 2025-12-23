import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from '@/components/ui/table';
import { 
  Sparkles, Check, X, Clock, Eye, Trash2, Calendar, DollarSign 
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface FeaturedListing {
  id: string;
  position: string;
  price_paid: number;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  created_at: string;
  product: {
    id: string;
    name: string;
    images: string[] | null;
    price: number;
  } | null;
  seller: {
    id: string;
    store_name: string;
  } | null;
}

const AdminFeaturedListings: React.FC = () => {
  const [listings, setListings] = useState<FeaturedListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    pending: 0,
    totalRevenue: 0,
  });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async () => {
    try {
      const { data, error } = await supabase
        .from('featured_listings')
        .select(`
          *,
          product:products (id, name, images, price),
          seller:sellers (id, store_name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setListings(data || []);

      const now = new Date();
      const active = data?.filter(l => 
        l.is_active && 
        new Date(l.starts_at) <= now && 
        new Date(l.ends_at) >= now
      ).length || 0;

      const pending = data?.filter(l => 
        !l.is_active || new Date(l.starts_at) > now
      ).length || 0;

      const totalRevenue = data?.reduce((sum, l) => sum + Number(l.price_paid), 0) || 0;

      setStats({
        total: data?.length || 0,
        active,
        pending,
        totalRevenue,
      });
    } catch (error) {
      console.error('Error fetching listings:', error);
      toast.error('Failed to load featured listings');
    } finally {
      setLoading(false);
    }
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('featured_listings')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      toast.success(`Listing ${!currentStatus ? 'activated' : 'deactivated'}`);
      fetchListings();
    } catch (error) {
      console.error('Error updating listing:', error);
      toast.error('Failed to update listing');
    }
  };

  const deleteListing = async (id: string) => {
    try {
      const { error } = await supabase
        .from('featured_listings')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Listing deleted');
      setDeleteId(null);
      fetchListings();
    } catch (error) {
      console.error('Error deleting listing:', error);
      toast.error('Failed to delete listing');
    }
  };

  const getStatusBadge = (listing: FeaturedListing) => {
    const now = new Date();
    const startsAt = new Date(listing.starts_at);
    const endsAt = new Date(listing.ends_at);

    if (!listing.is_active) {
      return <Badge variant="secondary">Inactive</Badge>;
    }
    if (startsAt > now) {
      return <Badge variant="outline" className="text-yellow-600 border-yellow-600">Scheduled</Badge>;
    }
    if (endsAt < now) {
      return <Badge variant="destructive">Expired</Badge>;
    }
    return <Badge className="bg-green-600">Active</Badge>;
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Sparkles className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Featured Listings</h1>
            <p className="text-muted-foreground">Manage promoted product listings</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Listings</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Sparkles className="h-8 w-8 text-muted-foreground/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Now</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
              <Check className="h-8 w-8 text-green-600/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending/Scheduled</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold">TZS {stats.totalRevenue.toLocaleString()}</p>
              </div>
              <DollarSign className="h-8 w-8 text-muted-foreground/50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Listings Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Featured Listings</CardTitle>
        </CardHeader>
        <CardContent>
          {listings.length === 0 ? (
            <div className="text-center py-12">
              <Sparkles className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
              <p className="text-muted-foreground">No featured listings yet</p>
              <p className="text-sm text-muted-foreground">
                Sellers can purchase featured slots from their dashboard
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Seller</TableHead>
                  <TableHead>Position</TableHead>
                  <TableHead>Price Paid</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {listings.map((listing) => (
                  <TableRow key={listing.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <img
                          src={listing.product?.images?.[0] || '/placeholder.svg'}
                          alt={listing.product?.name}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                        <div>
                          <p className="font-medium line-clamp-1">
                            {listing.product?.name || 'Unknown Product'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            TZS {listing.product?.price.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{listing.seller?.store_name || 'Unknown'}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {listing.position}
                      </Badge>
                    </TableCell>
                    <TableCell>TZS {Number(listing.price_paid).toLocaleString()}</TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(listing.starts_at), 'MMM d, yyyy')}
                        </div>
                        <div className="text-muted-foreground">
                          to {format(new Date(listing.ends_at), 'MMM d, yyyy')}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(listing)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant={listing.is_active ? 'outline' : 'default'}
                          onClick={() => toggleActive(listing.id, listing.is_active)}
                        >
                          {listing.is_active ? (
                            <>
                              <X className="h-4 w-4 mr-1" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <Check className="h-4 w-4 mr-1" />
                              Activate
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => setDeleteId(listing.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Featured Listing?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the featured listing. The seller will not be refunded automatically.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteId && deleteListing(deleteId)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminFeaturedListings;