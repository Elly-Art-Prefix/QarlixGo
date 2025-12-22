import { useState } from 'react';
import { Flag, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useAuth } from '@/lib/auth/AuthContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ReportShopDialogProps {
  sellerId: string;
  storeName: string;
}

const REPORT_REASONS = [
  { value: 'fraud', labelEn: 'Fraud / Scam', labelSw: 'Ulaghai' },
  { value: 'fake_products', labelEn: 'Fake Products', labelSw: 'Bidhaa Bandia' },
  { value: 'poor_service', labelEn: 'Poor Service', labelSw: 'Huduma Mbaya' },
  { value: 'harassment', labelEn: 'Harassment', labelSw: 'Unyanyasaji' },
  { value: 'other', labelEn: 'Other', labelSw: 'Nyingine' },
];

export const ReportShopDialog = ({ sellerId, storeName }: ReportShopDialogProps) => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!user) {
      toast.error(language === 'sw' ? 'Tafadhali ingia kwanza' : 'Please login first');
      return;
    }

    if (!reason) {
      toast.error(language === 'sw' ? 'Tafadhali chagua sababu' : 'Please select a reason');
      return;
    }

    setSubmitting(true);

    const { error } = await supabase.from('shop_reports').insert({
      seller_id: sellerId,
      reporter_id: user.id,
      reason,
      description: description.trim() || null,
    });

    if (error) {
      console.error('Error submitting report:', error);
      toast.error(language === 'sw' ? 'Imeshindikana kutuma ripoti' : 'Failed to submit report');
    } else {
      // Notify admins via edge function
      try {
        await supabase.functions.invoke('notify-admin-report', {
          body: {
            seller_name: storeName,
            reason,
            description: description.trim() || undefined,
          },
        });
      } catch (notifyError) {
        console.error('Error notifying admins:', notifyError);
        // Don't fail the report submission if notification fails
      }
      
      toast.success(language === 'sw' ? 'Ripoti imetumwa!' : 'Report submitted!');
      setOpen(false);
      setReason('');
      setDescription('');
    }

    setSubmitting(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
          <Flag className="h-4 w-4 mr-1" />
          {language === 'sw' ? 'Ripoti' : 'Report'}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-destructive" />
            {language === 'sw' ? 'Ripoti Duka' : 'Report Shop'}
          </DialogTitle>
          <DialogDescription>
            {language === 'sw' 
              ? `Ripoti shughuli mbaya kutoka "${storeName}"` 
              : `Report inappropriate activity from "${storeName}"`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <Label>{language === 'sw' ? 'Sababu ya Ripoti *' : 'Reason for Report *'}</Label>
            <RadioGroup value={reason} onValueChange={setReason}>
              {REPORT_REASONS.map((r) => (
                <div key={r.value} className="flex items-center space-x-2">
                  <RadioGroupItem value={r.value} id={r.value} />
                  <Label htmlFor={r.value} className="font-normal cursor-pointer">
                    {language === 'sw' ? r.labelSw : r.labelEn}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">
              {language === 'sw' ? 'Maelezo Zaidi (Hiari)' : 'Additional Details (Optional)'}
            </Label>
            <Textarea
              id="description"
              placeholder={language === 'sw' 
                ? 'Eleza tatizo uliloliona...' 
                : 'Describe the issue you experienced...'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right">{description.length}/500</p>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            {language === 'sw' ? 'Ghairi' : 'Cancel'}
          </Button>
          <Button 
            variant="destructive" 
            onClick={handleSubmit}
            disabled={submitting || !reason}
          >
            {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {language === 'sw' ? 'Tuma Ripoti' : 'Submit Report'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReportShopDialog;