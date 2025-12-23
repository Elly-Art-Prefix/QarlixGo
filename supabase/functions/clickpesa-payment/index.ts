import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PaymentRequest {
  orderId: string;
  amount: number;
  phoneNumber: string;
  paymentMethod: 'mpesa' | 'tigopesa' | 'airtel' | 'halopesa';
  customerName: string;
  customerEmail?: string;
}

interface ClickPesaTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface ClickPesaPaymentResponse {
  success: boolean;
  message: string;
  data?: {
    order_reference: string;
    transaction_reference?: string;
    status: string;
  };
}

// Get ClickPesa auth token
async function getClickPesaToken(): Promise<string> {
  const apiKey = Deno.env.get('CLICKPESA_API_KEY');
  const secretKey = Deno.env.get('CLICKPESA_SECRET_KEY');

  if (!apiKey || !secretKey) {
    throw new Error('ClickPesa API credentials not configured');
  }

  const response = await fetch('https://api.clickpesa.com/v1/auth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: apiKey,
      client_secret: secretKey,
      grant_type: 'client_credentials',
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('ClickPesa auth error:', error);
    throw new Error('Failed to authenticate with ClickPesa');
  }

  const data: ClickPesaTokenResponse = await response.json();
  return data.access_token;
}

// Map payment method to ClickPesa network
function getNetworkCode(method: string): string {
  const networks: Record<string, string> = {
    'mpesa': 'MPESA',
    'tigopesa': 'TIGOPESA',
    'airtel': 'AIRTELMONEY',
    'halopesa': 'HALOPESA',
  };
  return networks[method] || 'MPESA';
}

// Format phone number for Tanzania
function formatPhoneNumber(phone: string): string {
  // Remove any spaces, dashes, or plus signs
  let cleaned = phone.replace(/[\s\-\+]/g, '');
  
  // If starts with 0, replace with 255
  if (cleaned.startsWith('0')) {
    cleaned = '255' + cleaned.substring(1);
  }
  
  // If doesn't start with 255, add it
  if (!cleaned.startsWith('255')) {
    cleaned = '255' + cleaned;
  }
  
  return cleaned;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Verify user authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUser = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { orderId, amount, phoneNumber, paymentMethod, customerName, customerEmail }: PaymentRequest = await req.json();

    // Validate inputs
    if (!orderId || !amount || !phoneNumber || !paymentMethod) {
      throw new Error('Missing required fields');
    }

    console.log(`Processing ClickPesa payment for order ${orderId}, method: ${paymentMethod}, amount: ${amount}`);

    // Verify order belongs to user
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, buyer_id, total, status')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      throw new Error('Order not found');
    }

    if (order.buyer_id !== user.id) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized: You cannot pay for this order' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify amount matches
    if (Math.abs(order.total - amount) > 1) {
      throw new Error('Payment amount does not match order total');
    }

    // Format phone number
    const formattedPhone = formatPhoneNumber(phoneNumber);
    console.log(`Formatted phone: ${formattedPhone}`);

    // Generate unique order reference
    const orderReference = `STZ-${orderId.substring(0, 8)}-${Date.now()}`;

    // Create transaction record
    const { data: transaction, error: txError } = await supabase
      .from('payment_transactions')
      .insert({
        order_id: orderId,
        buyer_id: user.id,
        amount,
        payment_method: paymentMethod,
        phone_number: formattedPhone,
        clickpesa_order_reference: orderReference,
        status: 'pending',
        metadata: { customerName, customerEmail }
      })
      .select()
      .single();

    if (txError) {
      console.error('Transaction record error:', txError);
      throw new Error('Failed to create transaction record');
    }

    // Get ClickPesa token
    const accessToken = await getClickPesaToken();
    console.log('ClickPesa authentication successful');

    // Step 1: Preview/Validate the payment request
    const previewResponse = await fetch('https://api.clickpesa.com/v1/payments/ussd-push/preview', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        amount,
        currency: 'TZS',
        phone_number: formattedPhone,
        network: getNetworkCode(paymentMethod),
        order_reference: orderReference,
        description: `Payment for order ${orderId.substring(0, 8)}`,
      }),
    });

    if (!previewResponse.ok) {
      const previewError = await previewResponse.text();
      console.error('ClickPesa preview error:', previewError);
      
      // Update transaction with error
      await supabase
        .from('payment_transactions')
        .update({ status: 'failed', error_message: previewError })
        .eq('id', transaction.id);

      throw new Error('Payment validation failed. Please check your phone number and try again.');
    }

    // Step 2: Initiate USSD Push
    const initiateResponse = await fetch('https://api.clickpesa.com/v1/payments/ussd-push/initiate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        amount,
        currency: 'TZS',
        phone_number: formattedPhone,
        network: getNetworkCode(paymentMethod),
        order_reference: orderReference,
        description: `Payment for order ${orderId.substring(0, 8)}`,
        callback_url: `${supabaseUrl}/functions/v1/clickpesa-callback`,
      }),
    });

    const initiateData: ClickPesaPaymentResponse = await initiateResponse.json();
    console.log('ClickPesa initiate response:', JSON.stringify(initiateData));

    if (!initiateResponse.ok || !initiateData.success) {
      const errorMsg = initiateData.message || 'Payment initiation failed';
      
      await supabase
        .from('payment_transactions')
        .update({ status: 'failed', error_message: errorMsg })
        .eq('id', transaction.id);

      throw new Error(errorMsg);
    }

    // Update transaction with ClickPesa reference
    await supabase
      .from('payment_transactions')
      .update({ 
        clickpesa_reference: initiateData.data?.transaction_reference,
        status: 'processing'
      })
      .eq('id', transaction.id);

    // Update order status
    await supabase
      .from('orders')
      .update({ 
        payment_status: 'processing',
        payment_method: paymentMethod
      })
      .eq('id', orderId);

    console.log('Payment initiated successfully');

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Payment request sent. Please check your phone and enter your PIN to complete the payment.',
        transactionId: transaction.id,
        orderReference,
        clickpesaReference: initiateData.data?.transaction_reference
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Payment error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Payment processing failed';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
