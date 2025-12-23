import { useState } from 'react';
import { Star, X, Upload, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useAuth } from '@/lib/auth/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ProductReviewFormProps {
  productId: string;
  sellerId: string;
  onReviewSubmitted: () => void;
  onCancel: () => void;
}

export const ProductReviewForm = ({ productId, sellerId, onReviewSubmitted, onCancel }: ProductReviewFormProps) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + images.length > 3) {
      toast.error(language === 'sw' ? 'Picha 3 tu zinakubaliwa' : 'Maximum 3 images allowed');
      return;
    }
    
    setImages(prev => [...prev, ...files]);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreviews(prev => [...prev, e.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast.error(language === 'sw' ? 'Tafadhali ingia kwanza' : 'Please login first');
      return;
    }

    if (rating === 0) {
      toast.error(language === 'sw' ? 'Tafadhali weka kiwango' : 'Please select a rating');
      return;
    }

    setSubmitting(true);

    try {
      // Upload images
      const uploadedImageUrls: string[] = [];
      
      for (const image of images) {
        const fileExt = image.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('review-images')
          .upload(fileName, image);
        
        if (uploadError) throw uploadError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('review-images')
          .getPublicUrl(fileName);
        
        uploadedImageUrls.push(publicUrl);
      }

      // Create review
      const { error } = await supabase
        .from('product_reviews')
        .insert({
          product_id: productId,
          seller_id: sellerId,
          user_id: user.id,
          rating,
          comment: comment.trim() || null,
          images: uploadedImageUrls.length > 0 ? uploadedImageUrls : null
        });

      if (error) throw error;

      toast.success(language === 'sw' ? 'Maoni yamewasilishwa!' : 'Review submitted!');
      onReviewSubmitted();
    } catch (error) {
      console.error('Review submission error:', error);
      toast.error(language === 'sw' ? 'Imeshindikana kuwasilisha' : 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-card border border-border rounded-lg p-6 space-y-4">
      <h3 className="font-semibold">
        {language === 'sw' ? 'Andika Maoni' : 'Write a Review'}
      </h3>

      {/* Star Rating */}
      <div>
        <p className="text-sm text-muted-foreground mb-2">
          {language === 'sw' ? 'Kiwango chako' : 'Your rating'}
        </p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              className="p-1 transition-transform hover:scale-110"
            >
              <Star 
                className={`h-8 w-8 ${
                  star <= (hoverRating || rating) 
                    ? 'fill-marketplace-amber text-marketplace-amber' 
                    : 'text-muted-foreground'
                }`} 
              />
            </button>
          ))}
        </div>
      </div>

      {/* Comment */}
      <div>
        <Textarea
          placeholder={language === 'sw' ? 'Andika maelezo yako hapa...' : 'Write your review here...'}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
        />
      </div>

      {/* Image Upload */}
      <div>
        <p className="text-sm text-muted-foreground mb-2">
          {language === 'sw' ? 'Ongeza picha (hadi 3)' : 'Add photos (up to 3)'}
        </p>
        
        <div className="flex flex-wrap gap-2">
          {imagePreviews.map((preview, index) => (
            <div key={index} className="relative w-20 h-20 rounded-lg overflow-hidden border border-border">
              <img src={preview} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute top-1 right-1 p-1 rounded-full bg-background/80 hover:bg-background"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          
          {images.length < 3 && (
            <label className="w-20 h-20 rounded-lg border-2 border-dashed border-border flex items-center justify-center cursor-pointer hover:border-primary transition-colors">
              <Upload className="h-6 w-6 text-muted-foreground" />
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {language === 'sw' ? 'Wasilisha' : 'Submit'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          {language === 'sw' ? 'Ghairi' : 'Cancel'}
        </Button>
      </div>
    </form>
  );
};
