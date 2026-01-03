-- Fix infinite recursion on orders RLS by moving seller-order lookup into a SECURITY DEFINER
-- function that bypasses RLS on referenced tables.

CREATE OR REPLACE FUNCTION public.is_seller_for_order(_order_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.order_items oi
    JOIN public.sellers s ON s.id = oi.seller_id
    WHERE oi.order_id = _order_id
      AND s.user_id = _user_id
  );
$$;

-- Re-create the seller SELECT policy on orders to use the function (prevents recursion)
DROP POLICY IF EXISTS "Sellers can view orders containing their items" ON public.orders;

CREATE POLICY "Sellers can view orders containing their items"
ON public.orders
FOR SELECT
USING (public.is_seller_for_order(id, auth.uid()));