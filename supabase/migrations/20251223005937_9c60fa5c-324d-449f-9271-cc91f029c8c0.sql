-- Create seller subscription plans table
CREATE TABLE public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_sw text NOT NULL,
  price_monthly numeric NOT NULL DEFAULT 0,
  price_yearly numeric NOT NULL DEFAULT 0,
  commission_rate numeric NOT NULL DEFAULT 10, -- percentage
  max_products integer DEFAULT NULL, -- NULL = unlimited
  featured_listings integer DEFAULT 0, -- free featured spots per month
  priority_support boolean DEFAULT false,
  advanced_analytics boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Add subscription to sellers table
ALTER TABLE public.sellers 
ADD COLUMN IF NOT EXISTS subscription_plan_id uuid REFERENCES public.subscription_plans(id),
ADD COLUMN IF NOT EXISTS subscription_expires_at timestamptz,
ADD COLUMN IF NOT EXISTS subscription_status text DEFAULT 'free';

-- Create platform earnings table (tracks all platform revenue)
CREATE TABLE public.platform_earnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.orders(id),
  seller_id uuid REFERENCES public.sellers(id),
  earning_type text NOT NULL, -- 'commission', 'subscription', 'featured', 'transaction_fee'
  amount numeric NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create featured listings table
CREATE TABLE public.featured_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE CASCADE,
  seller_id uuid REFERENCES public.sellers(id),
  position text NOT NULL, -- 'homepage', 'category', 'search'
  price_paid numeric NOT NULL,
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create subscription payments table
CREATE TABLE public.subscription_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid REFERENCES public.sellers(id),
  plan_id uuid REFERENCES public.subscription_plans(id),
  amount numeric NOT NULL,
  payment_method text,
  payment_proof_url text,
  status text DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  period_type text NOT NULL, -- 'monthly', 'yearly'
  reviewed_at timestamptz,
  reviewed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Platform settings for transaction fees
CREATE TABLE public.platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL,
  description text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Insert default platform settings
INSERT INTO public.platform_settings (key, value, description) VALUES
('transaction_fee', '500', 'Fixed transaction fee in TZS per order'),
('default_commission_rate', '10', 'Default commission percentage for free sellers'),
('featured_homepage_price', '10000', 'Daily price for homepage featured spot in TZS'),
('featured_category_price', '5000', 'Daily price for category featured spot in TZS');

-- Insert default subscription plans
INSERT INTO public.subscription_plans (name, name_sw, price_monthly, price_yearly, commission_rate, max_products, featured_listings, priority_support, advanced_analytics) VALUES
('Free', 'Bure', 0, 0, 15, 10, 0, false, false),
('Basic', 'Msingi', 25000, 250000, 10, 50, 2, false, true),
('Pro', 'Kitaalamu', 75000, 750000, 7, 200, 5, true, true),
('Enterprise', 'Biashara', 150000, 1500000, 5, NULL, 10, true, true);

-- Enable RLS
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.featured_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Subscription plans viewable by everyone
CREATE POLICY "Subscription plans are viewable by everyone" ON public.subscription_plans FOR SELECT USING (true);

-- Platform earnings - only admins
CREATE POLICY "Admins can view all platform earnings" ON public.platform_earnings FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert platform earnings" ON public.platform_earnings FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'));

-- Featured listings - public view, sellers can create their own
CREATE POLICY "Featured listings are viewable by everyone" ON public.featured_listings FOR SELECT USING (true);
CREATE POLICY "Sellers can create featured listings" ON public.featured_listings FOR INSERT WITH CHECK (seller_id IN (SELECT id FROM sellers WHERE user_id = auth.uid()));
CREATE POLICY "Admins can manage featured listings" ON public.featured_listings FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Subscription payments - sellers can view/create their own, admins can manage all
CREATE POLICY "Sellers can view their subscription payments" ON public.subscription_payments FOR SELECT USING (seller_id IN (SELECT id FROM sellers WHERE user_id = auth.uid()));
CREATE POLICY "Sellers can create subscription payments" ON public.subscription_payments FOR INSERT WITH CHECK (seller_id IN (SELECT id FROM sellers WHERE user_id = auth.uid()));
CREATE POLICY "Admins can view all subscription payments" ON public.subscription_payments FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update subscription payments" ON public.subscription_payments FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- Platform settings - admins only
CREATE POLICY "Admins can view platform settings" ON public.platform_settings FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update platform settings" ON public.platform_settings FOR UPDATE USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Public can view platform settings" ON public.platform_settings FOR SELECT USING (true);

-- Create indexes for performance
CREATE INDEX idx_platform_earnings_seller ON public.platform_earnings(seller_id);
CREATE INDEX idx_platform_earnings_type ON public.platform_earnings(earning_type);
CREATE INDEX idx_featured_listings_active ON public.featured_listings(is_active, ends_at);
CREATE INDEX idx_subscription_payments_seller ON public.subscription_payments(seller_id);