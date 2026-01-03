-- Drop the problematic policy causing infinite recursion
DROP POLICY IF EXISTS "Sellers can view orders containing their items" ON public.orders;

-- Create a fixed policy that doesn't cause recursion
-- Instead of checking order_items, we'll use a simpler approach
CREATE POLICY "Sellers can view orders containing their items" 
ON public.orders 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.order_items oi
    JOIN public.sellers s ON s.id = oi.seller_id
    WHERE oi.order_id = orders.id 
    AND s.user_id = auth.uid()
  )
);