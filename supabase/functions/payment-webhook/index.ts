import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const payload = await req.json();
    console.log('Payment webhook received:', JSON.stringify(payload));

    const { reference, status, transaction_id } = payload;

    if (!reference) {
      console.error('No reference in webhook payload');
      return new Response(
        JSON.stringify({ success: false, error: 'Missing reference' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Map ClickPesa status to our payment status
    let paymentStatus = 'pending';
    let orderStatus = 'pending';

    if (status === 'SUCCESS' || status === 'COMPLETED') {
      paymentStatus = 'paid';
      orderStatus = 'confirmed';
    } else if (status === 'FAILED' || status === 'CANCELLED') {
      paymentStatus = 'failed';
      orderStatus = 'cancelled';
    } else if (status === 'PENDING') {
      paymentStatus = 'processing';
    }

    console.log(`Updating order ${reference} to payment_status: ${paymentStatus}, order_status: ${orderStatus}`);

    // Update order status
    const { error: updateError } = await supabase
      .from('orders')
      .update({ 
        payment_status: paymentStatus,
        status: orderStatus,
        notes: `Transaction ID: ${transaction_id || 'N/A'}`
      })
      .eq('id', reference);

    if (updateError) {
      console.error('Error updating order:', updateError);
      throw new Error('Failed to update order status');
    }

    // If payment successful, update order items status
    if (paymentStatus === 'paid') {
      const { error: itemsError } = await supabase
        .from('order_items')
        .update({ status: 'confirmed' })
        .eq('order_id', reference);

      if (itemsError) {
        console.error('Error updating order items:', itemsError);
      }
    }

    console.log('Order updated successfully');

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Webhook processing error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Webhook processing failed';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
