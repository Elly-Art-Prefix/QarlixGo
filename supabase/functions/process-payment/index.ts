import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PaymentRequest {
  orderId: string;
  amount: number;
  paymentMethod: 'mpesa' | 'tigopesa' | 'cod' | 'test';
  phoneNumber?: string;
  customerName: string;
  customerEmail?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Extract user from JWT token (now required since verify_jwt = true)
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('No authorization header provided');
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create client with user's JWT to verify identity
    const supabaseUser = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      console.error('User verification failed:', userError);
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Authenticated user: ${user.id}`);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { orderId, amount, paymentMethod, phoneNumber, customerName, customerEmail }: PaymentRequest = await req.json();

    // Input validation
    if (!orderId || typeof orderId !== 'string') {
      throw new Error('Invalid order ID');
    }
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      throw new Error('Invalid amount');
    }
    if (!paymentMethod || !['mpesa', 'tigopesa', 'cod', 'test'].includes(paymentMethod)) {
      throw new Error('Invalid payment method');
    }

    console.log(`Processing payment for order ${orderId}, method: ${paymentMethod}, amount: ${amount}`);

    // CRITICAL: Verify the order belongs to the authenticated user
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, buyer_id, total, status')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      console.error('Order not found:', orderError);
      throw new Error('Order not found');
    }

    if (order.buyer_id !== user.id) {
      console.error(`User ${user.id} attempted to pay for order owned by ${order.buyer_id}`);
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized: You cannot pay for this order' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify the amount matches the order total (prevent price manipulation)
    if (Math.abs(order.total - amount) > 1) { // Allow 1 TZS tolerance for rounding
      console.error(`Amount mismatch: requested ${amount}, order total ${order.total}`);
      throw new Error('Payment amount does not match order total');
    }

    // Handle Cash on Delivery
    if (paymentMethod === 'cod') {
      const { error: updateError } = await supabase
        .from('orders')
        .update({ 
          payment_status: 'pending_cod',
          payment_method: 'cod',
          status: 'confirmed'
        })
        .eq('id', orderId);

      if (updateError) {
        console.error('Error updating order for COD:', updateError);
        throw new Error('Failed to process COD order');
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Order confirmed for Cash on Delivery',
          paymentMethod: 'cod'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Handle Test/Simulated Payments (for development)
    if (paymentMethod === 'mpesa' || paymentMethod === 'tigopesa' || paymentMethod === 'test') {
      console.log('Processing simulated mobile money payment...');
      
      // Generate a test transaction reference
      const testReference = `TEST-${Date.now()}-${Math.random().toString(36).substring(7).toUpperCase()}`;
      
      // Simulate payment processing delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Update order with simulated successful payment
      const { error: updateError } = await supabase
        .from('orders')
        .update({ 
          payment_status: 'paid',
          payment_method: paymentMethod,
          status: 'confirmed',
          notes: `Test Payment Reference: ${testReference}`
        })
        .eq('id', orderId);

      if (updateError) {
        console.error('Error updating order:', updateError);
        throw new Error('Failed to update order status');
      }

      // Also update order items status
      const { error: itemsError } = await supabase
        .from('order_items')
        .update({ status: 'confirmed' })
        .eq('order_id', orderId);

      if (itemsError) {
        console.error('Error updating order items:', itemsError);
      }

      console.log(`Simulated payment successful. Reference: ${testReference}`);

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: '✅ Test payment successful! (Simulated - no real charges)',
          paymentMethod,
          reference: testReference,
          isTestMode: true
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    throw new Error('Invalid payment method');

  } catch (error) {
    console.error('Payment processing error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Payment processing failed';
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage 
      }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
