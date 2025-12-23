-- Create seller_commissions table to track commissions owed by each seller
CREATE TABLE public.seller_commissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  seller_id UUID NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE SET NULL,
  order_total NUMERIC NOT NULL,
  commission_rate NUMERIC NOT NULL DEFAULT 10,
  commission_amount NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  invoice_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  paid_at TIMESTAMP WITH TIME ZONE
);

-- Create commission_invoices table for monthly invoices
CREATE TABLE public.commission_invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  seller_id UUID NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_sales NUMERIC NOT NULL DEFAULT 0,
  total_commission NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  due_date DATE NOT NULL,
  paid_at TIMESTAMP WITH TIME ZONE,
  payment_reference TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create payment_transactions table for ClickPesa payments
CREATE TABLE public.payment_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  buyer_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  currency TEXT NOT NULL DEFAULT 'TZS',
  payment_method TEXT NOT NULL,
  phone_number TEXT,
  clickpesa_reference TEXT,
  clickpesa_order_reference TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  error_message TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.seller_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- RLS policies for seller_commissions
CREATE POLICY "Admins can manage all commissions" 
ON public.seller_commissions 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Sellers can view their commissions" 
ON public.seller_commissions 
FOR SELECT 
USING (seller_id IN (SELECT id FROM sellers WHERE user_id = auth.uid()));

-- RLS policies for commission_invoices
CREATE POLICY "Admins can manage all invoices" 
ON public.commission_invoices 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Sellers can view their invoices" 
ON public.commission_invoices 
FOR SELECT 
USING (seller_id IN (SELECT id FROM sellers WHERE user_id = auth.uid()));

-- RLS policies for payment_transactions
CREATE POLICY "Admins can view all transactions" 
ON public.payment_transactions 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view their transactions" 
ON public.payment_transactions 
FOR SELECT 
USING (auth.uid() = buyer_id);

CREATE POLICY "Users can create transactions" 
ON public.payment_transactions 
FOR INSERT 
WITH CHECK (auth.uid() = buyer_id);

-- Add trigger for updated_at on payment_transactions
CREATE TRIGGER update_payment_transactions_updated_at
BEFORE UPDATE ON public.payment_transactions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add index for faster queries
CREATE INDEX idx_seller_commissions_seller_id ON public.seller_commissions(seller_id);
CREATE INDEX idx_seller_commissions_status ON public.seller_commissions(status);
CREATE INDEX idx_commission_invoices_seller_id ON public.commission_invoices(seller_id);
CREATE INDEX idx_payment_transactions_order_id ON public.payment_transactions(order_id);
CREATE INDEX idx_payment_transactions_clickpesa_ref ON public.payment_transactions(clickpesa_reference);