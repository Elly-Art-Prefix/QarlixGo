-- Add payment information columns to sellers table
ALTER TABLE public.sellers 
ADD COLUMN IF NOT EXISTS mpesa_number text,
ADD COLUMN IF NOT EXISTS bank_name text,
ADD COLUMN IF NOT EXISTS bank_account_number text,
ADD COLUMN IF NOT EXISTS bank_account_name text,
ADD COLUMN IF NOT EXISTS whatsapp_number text,
ADD COLUMN IF NOT EXISTS accepts_pickup boolean DEFAULT false;