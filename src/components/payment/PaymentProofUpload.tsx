import { useState } from 'react';
import { Upload, Image as ImageIcon, Loader2, Check, X, Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/lib/auth/AuthContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface PaymentProofUploadProps {
  orderId: string;
  sellerId: string;
  sellerName: string;
  amount: number;
  onSuccess?: () => void;
}

export const PaymentProofUpload = ({ 
  orderId, 
  sellerId, 
  sellerName, 
  amount,
  onSuccess 
}: PaymentProofUploadProps) => {
  const { user } = useAuth();
  const { language, formatCurrency } = useLanguage();
  
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validate file type
    if (!selectedFile.type.startsWith('image/')) {
      toast.error(language === 'sw' ? 'Tafadhali chagua picha' : 'Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (selectedFile.size > 5 * 1024 * 1024) {
      toast.error(language === 'sw' ? 'Picha ni kubwa sana (max 5MB)' : 'Image too large (max 5MB)');
      return;
    }

    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
  };

  const handleUpload = async () => {
    if (!file || !user) return;

    setUploading(true);

    try {
      // Upload image to storage
      const fileExt = file.name.split('.').pop();
      const timestamp = Date.now();
      const fileName = `${user.id}/${orderId}-${sellerId}-${timestamp}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Get the URL (private bucket, use signed URL or store path)
      const { data: urlData } = await supabase.storage
        .from('payment-proofs')
        .createSignedUrl(fileName, 60 * 60 * 24 * 30); // 30 days

      const imageUrl = urlData?.signedUrl || fileName;

      // Create payment proof record
      const { error: insertError } = await supabase
        .from('payment_proofs')
        .insert({
          order_id: orderId,
          seller_id: sellerId,
          buyer_id: user.id,
          image_url: imageUrl,
          amount,
          notes: notes || null,
          status: 'pending'
        });

      if (insertError) throw insertError;

      setUploaded(true);
      toast.success(language === 'sw' ? 'Ushahidi wa malipo umepakiwa!' : 'Payment proof uploaded!');
      onSuccess?.();
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(language === 'sw' ? 'Imeshindwa kupakia' : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
  };

  if (uploaded) {
    return (
      <div className="flex items-center gap-2 p-4 bg-primary/10 rounded-lg text-primary">
        <Check className="w-5 h-5" />
        <span className="font-medium">
          {language === 'sw' ? 'Ushahidi umepakiwa' : 'Proof uploaded'}
        </span>
      </div>
    );
  }

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">{sellerName}</h4>
        <span className="text-primary font-semibold">{formatCurrency(amount)}</span>
      </div>

      {!preview ? (
        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-muted-foreground/30 rounded-lg cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-colors">
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <Camera className="w-8 h-8 mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {language === 'sw' ? 'Pakia screenshot ya malipo' : 'Upload payment screenshot'}
            </p>
          </div>
          <input 
            type="file" 
            className="hidden" 
            accept="image/*"
            onChange={handleFileChange}
          />
        </label>
      ) : (
        <div className="relative">
          <img 
            src={preview} 
            alt="Payment proof" 
            className="w-full h-48 object-cover rounded-lg"
          />
          <Button
            variant="destructive"
            size="icon"
            className="absolute top-2 right-2 h-8 w-8"
            onClick={clearFile}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}

      {file && (
        <>
          <div className="space-y-2">
            <Label htmlFor={`notes-${sellerId}`}>
              {language === 'sw' ? 'Maelezo (hiari)' : 'Notes (optional)'}
            </Label>
            <Textarea
              id={`notes-${sellerId}`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={language === 'sw' ? 'Kwa mfano: Namba ya muamala' : 'E.g., Transaction reference'}
              rows={2}
            />
          </div>

          <Button 
            onClick={handleUpload} 
            disabled={uploading}
            className="w-full"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {language === 'sw' ? 'Inapakia...' : 'Uploading...'}
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                {language === 'sw' ? 'Tuma Ushahidi' : 'Submit Proof'}
              </>
            )}
          </Button>
        </>
      )}
    </Card>
  );
};
