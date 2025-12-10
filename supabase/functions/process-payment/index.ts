import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PaymentRequest {
  orderId: string;
  amount: number;
  paymentMethod: 'mpesa' | 'tigopesa' | 'cod';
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
    const clickpesaApiKey = Deno.env.get('CLICKPESA_API_KEY');
    const clickpesaSecretKey = Deno.env.get('CLICKPESA_SECRET_KEY');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { orderId, amount, paymentMethod, phoneNumber, customerName, customerEmail }: PaymentRequest = await req.json();

    console.log(`Processing payment for order ${orderId}, method: ${paymentMethod}, amount: ${amount}`);

    // Handle Cash on Delivery
    if (paymentMethod === 'cod') {
      // Update order payment status to pending (will be paid on delivery)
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

    // Handle Mobile Money (M-Pesa / Tigo Pesa) via ClickPesa
    if (!clickpesaApiKey || !clickpesaSecretKey) {
      console.error('ClickPesa credentials not configured');
      throw new Error('Payment gateway not configured');
    }

    if (!phoneNumber) {
      throw new Error('Phone number required for mobile money payment');
    }

    // Format phone number for ClickPesa (255XXXXXXXXX format)
    const formattedPhone = phoneNumber.replace(/^0/, '255').replace(/^\+/, '');

    // Determine provider based on payment method
    const provider = paymentMethod === 'mpesa' ? 'MPESA' : 'TIGOPESA';

    // Create ClickPesa payment request
    const clickpesaPayload = {
      amount: Math.round(amount),
      currency: 'TZS',
      phone_number: formattedPhone,
      provider: provider,
      reference: orderId,
      description: `Payment for order ${orderId}`,
      callback_url: `${supabaseUrl}/functions/v1/payment-webhook`,
      customer: {
        name: customerName,
        email: customerEmail || undefined
      }
    };

    console.log('Sending payment request to ClickPesa:', JSON.stringify(clickpesaPayload));

    const clickpesaResponse = await fetch('https://api.clickpesa.com/v1/payments/collect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${clickpesaApiKey}`,
        'X-API-Secret': clickpesaSecretKey
      },
      body: JSON.stringify(clickpesaPayload)
    });

    const clickpesaData = await clickpesaResponse.json();
    console.log('ClickPesa response:', JSON.stringify(clickpesaData));

    if (!clickpesaResponse.ok) {
      console.error('ClickPesa error:', clickpesaData);
      throw new Error(clickpesaData.message || 'Payment initiation failed');
    }

    // Update order with payment reference
    const { error: updateError } = await supabase
      .from('orders')
      .update({ 
        payment_status: 'processing',
        payment_method: paymentMethod,
        notes: `ClickPesa Reference: ${clickpesaData.reference || clickpesaData.id}`
      })
      .eq('id', orderId);

    if (updateError) {
      console.error('Error updating order:', updateError);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Payment initiated. Please check your phone to complete the payment.',
        paymentMethod,
        reference: clickpesaData.reference || clickpesaData.id
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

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
