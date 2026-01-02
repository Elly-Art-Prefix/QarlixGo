import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ClickPesa callback payload structure (based on their API)
interface ClickPesaCallback {
  id: string;
  status: 'SUCCESSFUL' | 'FAILED' | 'PENDING' | 'PROCESSING';
  channel: string;
  orderReference: string;
  collectedAmount: string;
  collectedCurrency: string;
  createdAt: string;
  clientId: string;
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

    const callback: ClickPesaCallback = await req.json();
    console.log('ClickPesa callback received:', JSON.stringify(callback));

    const { orderReference, id: transactionId, status, collectedAmount } = callback;
    console.log(`Processing callback - orderRef: ${orderReference}, status: ${status}`);

    if (!orderReference) {
      throw new Error('Missing order reference');
    }

    // Find the transaction by order reference
    const { data: transaction, error: txError } = await supabase
      .from('payment_transactions')
      .select('*, orders(*)')
      .eq('clickpesa_order_reference', orderReference)
      .single();

    if (txError || !transaction) {
      console.error('Transaction not found for reference:', orderReference);
      throw new Error('Transaction not found');
    }

    const orderId = transaction.order_id;
    const isSuccess = status === 'SUCCESSFUL';

    // Update transaction status
    await supabase
      .from('payment_transactions')
      .update({
        clickpesa_reference: transactionId,
        status: isSuccess ? 'completed' : 'failed',
        error_message: !isSuccess ? `Payment ${status}` : null,
        updated_at: new Date().toISOString()
      })
      .eq('id', transaction.id);

    if (isSuccess && orderId) {
      console.log(`Payment successful for order ${orderId}`);

      // Update order status
      await supabase
        .from('orders')
        .update({
          payment_status: 'paid',
          status: 'confirmed',
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      // Update order items status
      await supabase
        .from('order_items')
        .update({ status: 'confirmed' })
        .eq('order_id', orderId);

      // Get order items to calculate commissions
      const { data: orderItems } = await supabase
        .from('order_items')
        .select('*, sellers!inner(subscription_plan_id, subscription_plans(commission_rate))')
        .eq('order_id', orderId);

      if (orderItems && orderItems.length > 0) {
        // Calculate and insert commission for each seller
        const commissions = orderItems.map(item => {
          const commissionRate = item.sellers?.subscription_plans?.commission_rate || 10;
          const commissionAmount = (item.total * commissionRate) / 100;
          
          return {
            seller_id: item.seller_id,
            order_id: orderId,
            order_item_id: item.id,
            order_total: item.total,
            commission_rate: commissionRate,
            commission_amount: commissionAmount,
            status: 'pending'
          };
        });

        const { error: commissionError } = await supabase
          .from('seller_commissions')
          .insert(commissions);

        if (commissionError) {
          console.error('Failed to create commissions:', commissionError);
        } else {
          console.log(`Created ${commissions.length} commission records`);
        }

        // Update platform earnings
        const totalCommission = commissions.reduce((sum, c) => sum + c.commission_amount, 0);
        await supabase
          .from('platform_earnings')
          .insert({
            earning_type: 'order_commission',
            order_id: orderId,
            amount: totalCommission,
            description: `Commission from order ${orderId.substring(0, 8)}`
          });
      }

      // Send confirmation email to buyer (optional)
      try {
        const { data: order } = await supabase
          .from('orders')
          .select('*, profiles!inner(email, full_name)')
          .eq('id', orderId)
          .single();

        // Could trigger email notification here
        console.log('Order confirmed for:', order?.profiles?.email);
      } catch (e) {
        console.error('Error fetching order for notification:', e);
      }

    } else if (!isSuccess) {
      console.log(`Payment failed for order ${orderId}: ${status}`);

      await supabase
        .from('orders')
        .update({
          payment_status: 'failed',
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Callback processed' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Callback error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Callback processing failed';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
