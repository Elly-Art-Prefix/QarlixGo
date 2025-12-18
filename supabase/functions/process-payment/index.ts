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

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { orderId, amount, paymentMethod, phoneNumber, customerName, customerEmail }: PaymentRequest = await req.json();

    console.log(`Processing payment for order ${orderId}, method: ${paymentMethod}, amount: ${amount}`);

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
