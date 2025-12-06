-- Create storage bucket for seller assets
INSERT INTO storage.buckets (id, name, public) VALUES ('seller-assets', 'seller-assets', true);

-- Create policies for seller assets bucket
CREATE POLICY "Seller assets are publicly viewable" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'seller-assets');

CREATE POLICY "Sellers can upload their own assets" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'seller-assets' AND auth.uid() IS NOT NULL);

CREATE POLICY "Sellers can update their own assets" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'seller-assets' AND auth.uid() IS NOT NULL);

CREATE POLICY "Sellers can delete their own assets" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'seller-assets' AND auth.uid() IS NOT NULL);