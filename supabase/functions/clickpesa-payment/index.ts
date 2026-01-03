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
  success: boolean;
  token: string;
}

interface ClickPesaPaymentResponse {
  id: string;
  status: string;
  channel: string;
  orderReference: string;
  collectedAmount: string;
  collectedCurrency: string;
  createdAt: string;
  clientId: string;
}

// Generate checksum for ClickPesa API
async function generateChecksum(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Get ClickPesa auth token using headers (per official docs)
async function getClickPesaToken(): Promise<string> {
  const clientId = Deno.env.get('CLICKPESA_API_KEY'); // Client ID from dashboard
  const apiKey = Deno.env.get('CLICKPESA_SECRET_KEY'); // API Key from dashboard

  if (!clientId || !apiKey) {
    throw new Error('ClickPesa API credentials not configured');
  }

  console.log('Authenticating with ClickPesa using headers...');

  // Per ClickPesa docs: POST to /third-parties/generate-token with client-id and api-key headers
  const response = await fetch('https://api.clickpesa.com/third-parties/generate-token', {
    method: 'POST',
    headers: {
      'client-id': clientId,
      'api-key': apiKey,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('ClickPesa auth error:', error);
    throw new Error('Failed to authenticate with ClickPesa: ' + error);
  }

  const data: ClickPesaTokenResponse = await response.json();
  
  if (!data.success || !data.token) {
    throw new Error('ClickPesa authentication failed: Invalid response');
  }
  
  console.log('ClickPesa authentication successful');
  return data.token;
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
      // Return 200 so the web client can always read the JSON error body via supabase.functions.invoke
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUser = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      // Return 200 so the web client can always read the JSON error body via supabase.functions.invoke
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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
      // Return 200 so the web client can always read the JSON error body via supabase.functions.invoke
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized: You cannot pay for this order' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify amount matches
    if (Math.abs(order.total - amount) > 1) {
      throw new Error('Payment amount does not match order total');
    }

    // Format phone number
    const formattedPhone = formatPhoneNumber(phoneNumber);
    console.log(`Formatted phone: ${formattedPhone}`);

    // Generate unique order reference (alphanumeric only - ClickPesa requirement)
    const alphanumericOrderId = orderId.replace(/-/g, '').substring(0, 8).toUpperCase();
    const orderReference = `STZ${alphanumericOrderId}${Date.now()}`;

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

    // Generate checksum for the request
    const checksumData = `${Math.round(amount)}TZS${orderReference}${formattedPhone}`;
    const checksum = await generateChecksum(checksumData);

    // Initiate USSD Push payment via ClickPesa API (official endpoint)
    const initiateResponse = await fetch('https://api.clickpesa.com/third-parties/payments/initiate-ussd-push-request', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': accessToken, // Token already includes "Bearer" prefix
      },
      body: JSON.stringify({
        amount: String(Math.round(amount)),
        currency: 'TZS',
        orderReference: orderReference,
        phoneNumber: formattedPhone,
        checksum: checksum,
      }),
    });

    const initiateJson: unknown = await initiateResponse.json();
    console.log('ClickPesa initiate response:', JSON.stringify(initiateJson));

    const initiateData = initiateJson as Partial<ClickPesaPaymentResponse> & { message?: string };

    if (!initiateResponse.ok || initiateData.status === 'FAILED') {
      const errorMsg =
        initiateData.message ||
        (typeof initiateData.status === 'string' ? `Payment ${initiateData.status}` : null) ||
        'Payment initiation failed';

      await supabase
        .from('payment_transactions')
        .update({ status: 'failed', error_message: errorMsg })
        .eq('id', transaction.id);

      throw new Error(errorMsg);
    }
    const clickpesaReference = initiateData.id;
    const clickpesaStatus = initiateData.status;

    if (!clickpesaReference || !clickpesaStatus) {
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
        clickpesa_reference: clickpesaReference,
        status: 'processing',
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
        clickpesaReference,
        status: clickpesaStatus
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Payment error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Payment processing failed';

    // Return 200 so the web client can always read the JSON body via supabase.functions.invoke,
    // while still indicating failure in the payload.
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
