-- Create payment_proofs table
CREATE TABLE public.payment_proofs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL,
  image_url TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.payment_proofs ENABLE ROW LEVEL SECURITY;

-- Buyers can upload payment proofs for their orders
CREATE POLICY "Buyers can create payment proofs" 
ON public.payment_proofs 
FOR INSERT 
WITH CHECK (auth.uid() = buyer_id);

-- Buyers can view their payment proofs
CREATE POLICY "Buyers can view their payment proofs" 
ON public.payment_proofs 
FOR SELECT 
USING (auth.uid() = buyer_id);

-- Sellers can view payment proofs for their orders
CREATE POLICY "Sellers can view payment proofs for their orders" 
ON public.payment_proofs 
FOR SELECT 
USING (seller_id IN (SELECT id FROM sellers WHERE user_id = auth.uid()));

-- Sellers can update payment proof status
CREATE POLICY "Sellers can update payment proof status" 
ON public.payment_proofs 
FOR UPDATE 
USING (seller_id IN (SELECT id FROM sellers WHERE user_id = auth.uid()));

-- Admins can view all payment proofs
CREATE POLICY "Admins can view all payment proofs" 
ON public.payment_proofs 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create storage bucket for payment proofs
INSERT INTO storage.buckets (id, name, public) 
VALUES ('payment-proofs', 'payment-proofs', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for payment proofs
CREATE POLICY "Buyers can upload payment proofs" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'payment-proofs' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Buyers can view their payment proofs" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'payment-proofs' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Sellers can view payment proofs" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'payment-proofs');

-- Add mobile money columns to sellers table
ALTER TABLE public.sellers 
ADD COLUMN IF NOT EXISTS tigopesa_number TEXT,
ADD COLUMN IF NOT EXISTS airtel_number TEXT,
ADD COLUMN IF NOT EXISTS halopesa_number TEXT;