import { useState, useEffect } from 'react';
import { Flag, CheckCircle, XCircle, Clock, Eye, Store, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface ShopReport {
  id: string;
  seller_id: string;
  reporter_id: string;
  reason: string;
  description: string | null;
  status: string;
  admin_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  seller?: {
    store_name: string;
    store_slug: string;
  };
}

const REASON_LABELS: Record<string, string> = {
  fraud: 'Fraud / Scam',
  fake_products: 'Fake Products',
  poor_service: 'Poor Service',
  harassment: 'Harassment',
  other: 'Other',
};

const AdminReports = () => {
  const [reports, setReports] = useState<ShopReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [selectedReport, setSelectedReport] = useState<ShopReport | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [stats, setStats] = useState({ pending: 0, reviewed: 0, dismissed: 0 });

  useEffect(() => {
    fetchReports();
    fetchStats();
  }, [filter]);

  const fetchStats = async () => {
    const { data } = await supabase
      .from('shop_reports')
      .select('status');
    
    if (data) {
      setStats({
        pending: data.filter(r => r.status === 'pending').length,
        reviewed: data.filter(r => r.status === 'reviewed').length,
        dismissed: data.filter(r => r.status === 'dismissed').length,
      });
    }
  };

  const fetchReports = async () => {
    setLoading(true);
    
    let query = supabase
      .from('shop_reports')
      .select(`
        *,
        seller:sellers(store_name, store_slug)
      `)
      .order('created_at', { ascending: false });

    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data, error } = await query;
    
    if (error) {
      console.error('Error fetching reports:', error);
      toast.error('Failed to fetch reports');
    } else {
      setReports(data as unknown as ShopReport[]);
    }
    
    setLoading(false);
  };

  const handleUpdateStatus = async (report: ShopReport, newStatus: string) => {
    setActionLoading(true);

    const { error } = await supabase
      .from('shop_reports')
      .update({
        status: newStatus,
        admin_notes: adminNotes.trim() || null,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', report.id);

    if (error) {
      toast.error('Failed to update report');
    } else {
      toast.success('Report updated');
      fetchReports();
      fetchStats();
      setSelectedReport(null);
      setAdminNotes('');
    }

    setActionLoading(false);
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: 'warning' | 'success' | 'secondary'; icon: React.FC<{ className?: string }> }> = {
      pending: { variant: 'warning', icon: Clock },
      reviewed: { variant: 'success', icon: CheckCircle },
      dismissed: { variant: 'secondary', icon: XCircle },
    };
    const c = config[status] || config.pending;
    const Icon = c.icon;

    return (
      <Badge variant={c.variant} className="flex items-center gap-1 w-fit">
        <Icon className="h-3 w-3" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Flag className="h-6 w-6 text-destructive" />
            Shop Reports
          </h1>
          <p className="text-muted-foreground">Review reports submitted by users</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className={stats.pending > 0 ? 'border-destructive bg-destructive/5' : ''}>
          <CardContent className="p-4 flex items-center gap-4">
            <div className={`p-3 rounded-full ${stats.pending > 0 ? 'bg-destructive/20 text-destructive' : 'bg-amber-100 text-amber-600'}`}>
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className={`text-2xl font-bold ${stats.pending > 0 ? 'text-destructive' : ''}`}>{stats.pending}</p>
              <p className="text-sm text-muted-foreground">Pending Reports</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <CheckCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.reviewed}</p>
              <p className="text-sm text-muted-foreground">Reviewed</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-full bg-gray-100 text-gray-600">
              <XCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.dismissed}</p>
              <p className="text-sm text-muted-foreground">Dismissed</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex justify-end mb-4">
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Reports</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="reviewed">Reviewed</SelectItem>
            <SelectItem value="dismissed">Dismissed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Reports Table */}
      {loading ? (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          </CardContent>
        </Card>
      ) : reports.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Flag className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg mb-2">No reports found</h3>
            <p className="text-muted-foreground">
              {filter === 'pending' ? 'No pending reports to review' : 'No reports in this category'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shop</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id} className={report.status === 'pending' ? 'bg-destructive/5' : ''}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Store className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{report.seller?.store_name || 'Unknown'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{REASON_LABELS[report.reason] || report.reason}</Badge>
                  </TableCell>
                  <TableCell>{getStatusBadge(report.status)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {format(new Date(report.created_at), 'dd/MM/yyyy HH:mm')}
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => setSelectedReport(report)}>
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Report Detail Dialog */}
      <Dialog open={!!selectedReport} onOpenChange={() => { setSelectedReport(null); setAdminNotes(''); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Flag className="h-5 w-5 text-destructive" />
              Report Details
            </DialogTitle>
            <DialogDescription>
              Review this report and take appropriate action
            </DialogDescription>
          </DialogHeader>

          {selectedReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Shop</p>
                  <p className="font-semibold">{selectedReport.seller?.store_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Reason</p>
                  <Badge variant="destructive">{REASON_LABELS[selectedReport.reason] || selectedReport.reason}</Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  {getStatusBadge(selectedReport.status)}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Reported On</p>
                  <p className="text-sm">{format(new Date(selectedReport.created_at), 'dd MMM yyyy, HH:mm')}</p>
                </div>
              </div>

              {selectedReport.description && (
                <div>
                  <p className="text-sm font-medium mb-2">User Description</p>
                  <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                    {selectedReport.description}
                  </p>
                </div>
              )}

              {selectedReport.status === 'pending' && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="space-y-2">
                    <Label>Admin Notes (Optional)</Label>
                    <Textarea
                      placeholder="Add notes about this report..."
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      rows={2}
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      className="flex-1"
                      onClick={() => handleUpdateStatus(selectedReport, 'reviewed')}
                      disabled={actionLoading}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Mark as Reviewed
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleUpdateStatus(selectedReport, 'dismissed')}
                      disabled={actionLoading}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Dismiss
                    </Button>
                  </div>
                </div>
              )}

              {selectedReport.admin_notes && (
                <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400">Admin Notes:</p>
                  <p className="text-sm text-muted-foreground">{selectedReport.admin_notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminReports;