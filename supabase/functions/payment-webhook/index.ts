import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-signature, x-timestamp',
};

interface WebhookPayload {
  reference: string;
  status: string;
  transaction_id?: string;
  amount?: number;
  phone_number?: string;
}

// Verify webhook signature using HMAC-SHA256
async function verifySignature(payload: string, signature: string | null, secret: string | null): Promise<boolean> {
  // If no secret configured (test mode), skip verification but log warning
  if (!secret) {
    console.warn('⚠️ No webhook secret configured - signature verification skipped (TEST MODE)');
    return true;
  }
  
  // If secret is configured but no signature provided, reject
  if (!signature) {
    console.error('Signature required but not provided');
    return false;
  }
  
  try {
    // Use Web Crypto API for HMAC-SHA256 (Deno compatible)
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    
    const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
    const expectedSignature = Array.from(new Uint8Array(signatureBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    // Constant-time comparison
    if (signature.length !== expectedSignature.length) {
      return false;
    }
    
    let result = 0;
    for (let i = 0; i < signature.length; i++) {
      result |= signature.charCodeAt(i) ^ expectedSignature.charCodeAt(i);
    }
    
    return result === 0;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const webhookSecret = Deno.env.get('PAYMENT_WEBHOOK_SECRET'); // Optional for test mode

    // Get raw body for signature verification
    const rawBody = await req.text();
    
    // Verify signature (if secret is configured)
    const signature = req.headers.get('x-signature');
    const isValid = await verifySignature(rawBody, signature, webhookSecret || null);
    
    if (!isValid) {
      console.error('Invalid webhook signature - request rejected');
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid signature' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const payload: WebhookPayload = JSON.parse(rawBody);
    console.log('Received payment webhook:', JSON.stringify(payload));

    const { reference, status, transaction_id } = payload;

    if (!reference) {
      console.error('No reference in webhook payload');
      return new Response(
        JSON.stringify({ success: false, error: 'Missing reference' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Map payment gateway status to our internal status
    let payment_status: string;
    let order_status: string;

    const statusLower = status?.toLowerCase();
    switch (statusLower) {
      case 'success':
      case 'successful':
      case 'completed':
      case 'paid':
        payment_status = 'paid';
        order_status = 'confirmed';
        break;
      case 'failed':
      case 'rejected':
      case 'cancelled':
        payment_status = 'failed';
        order_status = 'pending'; // Don't cancel order, allow retry
        break;
      case 'pending':
      case 'processing':
        payment_status = 'processing';
        order_status = 'pending';
        break;
      default:
        console.warn(`Unknown payment status: ${status}`);
        payment_status = 'processing';
        order_status = 'pending';
    }

    console.log(`Updating order ${reference} to payment_status=${payment_status}, order_status=${order_status}`);

    // Verify the order exists before updating
    const { data: existingOrder, error: fetchError } = await supabase
      .from('orders')
      .select('id, status')
      .eq('id', reference)
      .single();

    if (fetchError || !existingOrder) {
      console.error('Order not found:', reference);
      return new Response(
        JSON.stringify({ success: false, error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update order
    const { error: updateError } = await supabase
      .from('orders')
      .update({
        payment_status,
        status: order_status,
        notes: transaction_id ? `Transaction ID: ${transaction_id}` : undefined,
        updated_at: new Date().toISOString()
      })
      .eq('id', reference);

    if (updateError) {
      console.error('Error updating order:', updateError);
      throw new Error('Failed to update order');
    }

    // If payment successful, update order items
    if (payment_status === 'paid') {
      const { error: itemsError } = await supabase
        .from('order_items')
        .update({ status: 'confirmed' })
        .eq('order_id', reference);

      if (itemsError) {
        console.error('Error updating order items:', itemsError);
      }
    }

    console.log(`✅ Successfully processed webhook for order ${reference}`);

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Webhook processing error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Webhook processing failed';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
