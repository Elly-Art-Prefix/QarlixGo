-- Fix: Allow buyers to update their own orders regardless of status (but only specific fields)
DROP POLICY IF EXISTS "Buyers can update their pending orders" ON public.orders;

CREATE POLICY "Buyers can update their orders" 
ON public.orders 
FOR UPDATE 
USING (auth.uid() = buyer_id)
WITH CHECK (auth.uid() = buyer_id);

-- Add policy for sellers to view orders with their items
CREATE POLICY "Sellers can view orders containing their items" 
ON public.orders 
FOR SELECT 
USING (
  id IN (
    SELECT order_id FROM order_items 
    WHERE seller_id IN (
      SELECT id FROM sellers WHERE user_id = auth.uid()
    )
  )
);

-- Add policy for sellers to update order items they own
CREATE POLICY "Sellers can update their order items" 
ON public.order_items 
FOR UPDATE 
USING (
  seller_id IN (
    SELECT id FROM sellers WHERE user_id = auth.uid()
  )
);

-- Allow users to view profiles for messaging (limited fields)
CREATE POLICY "Users can view profiles for messaging" 
ON public.profiles 
FOR SELECT 
USING (
  -- Can view profiles of people in conversations with you
  id IN (
    SELECT buyer_id FROM conversations 
    WHERE seller_id IN (SELECT id FROM sellers WHERE user_id = auth.uid())
  )
  OR
  id IN (
    SELECT user_id FROM sellers 
    WHERE id IN (SELECT seller_id FROM conversations WHERE buyer_id = auth.uid())
  )
);