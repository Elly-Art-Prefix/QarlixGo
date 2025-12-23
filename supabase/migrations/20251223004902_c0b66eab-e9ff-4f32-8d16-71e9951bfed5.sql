-- Add images support to product_reviews table
ALTER TABLE public.product_reviews 
ADD COLUMN IF NOT EXISTS images text[] DEFAULT '{}';

-- Add seller_id to product_reviews for easier seller reviews aggregation
ALTER TABLE public.product_reviews 
ADD COLUMN IF NOT EXISTS seller_id uuid REFERENCES public.sellers(id);

-- Create index for faster seller review queries
CREATE INDEX IF NOT EXISTS idx_product_reviews_seller_id ON public.product_reviews(seller_id);

-- Update RLS to allow users to delete their own reviews
CREATE POLICY "Users can delete their reviews" 
ON public.product_reviews 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create storage bucket for review images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('review-images', 'review-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for review images
CREATE POLICY "Anyone can view review images"
ON storage.objects FOR SELECT
USING (bucket_id = 'review-images');

CREATE POLICY "Authenticated users can upload review images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'review-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete their own review images"
ON storage.objects FOR DELETE
USING (bucket_id = 'review-images' AND auth.uid()::text = (storage.foldername(name))[1]);