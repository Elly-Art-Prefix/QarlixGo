import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Mail } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { z } from 'zod';

interface AdminEmail {
  id: string;
  email: string;
  created_at: string;
}

const emailSchema = z.string().email('Please enter a valid email address');

const AdminEmails: React.FC = () => {
  const [emails, setEmails] = useState<AdminEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [newEmail, setNewEmail] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchEmails();
  }, []);

  const fetchEmails = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_emails')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEmails(data || []);
    } catch (error) {
      console.error('Error fetching admin emails:', error);
      toast.error('Failed to load admin emails');
    } finally {
      setLoading(false);
    }
  };

  const addEmail = async () => {
    const validation = emailSchema.safeParse(newEmail.trim().toLowerCase());
    if (!validation.success) {
      toast.error(validation.error.errors[0].message);
      return;
    }

    setAdding(true);
    try {
      const { data, error } = await supabase
        .from('admin_emails')
        .insert({ email: validation.data })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          toast.error('This email is already in the admin list');
        } else {
          throw error;
        }
        return;
      }

      setEmails(prev => [data, ...prev]);
      setNewEmail('');
      toast.success('Admin email added successfully');
    } catch (error) {
      console.error('Error adding email:', error);
      toast.error('Failed to add admin email');
    } finally {
      setAdding(false);
    }
  };

  const removeEmail = async (id: string, email: string) => {
    if (!confirm(`Are you sure you want to remove ${email} from admin list?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('admin_emails')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setEmails(prev => prev.filter(e => e.id !== id));
      toast.success('Admin email removed');
    } catch (error) {
      console.error('Error removing email:', error);
      toast.error('Failed to remove admin email');
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Admin Email Whitelist</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Add New Admin Email</CardTitle>
          <CardDescription>
            Users who sign up with these emails will automatically receive admin access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="email"
                placeholder="Enter email address..."
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="pl-9"
                onKeyDown={(e) => e.key === 'Enter' && addEmail()}
              />
            </div>
            <Button onClick={addEmail} disabled={adding || !newEmail.trim()}>
              <Plus className="mr-2 h-4 w-4" />
              Add Email
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Whitelisted Emails ({emails.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : emails.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No admin emails configured</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Added On</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {emails.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.email}</TableCell>
                    <TableCell>
                      {new Date(item.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => removeEmail(item.id, item.email)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminEmails;
