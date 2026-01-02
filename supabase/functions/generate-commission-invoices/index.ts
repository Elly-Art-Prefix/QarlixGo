import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Resend } from 'https://esm.sh/resend@4.0.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

interface SellerCommissionSummary {
  seller_id: string;
  store_name: string;
  email: string;
  total_sales: number;
  total_commission: number;
  commission_count: number;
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

    // Calculate period (previous month)
    const now = new Date();
    const periodEnd = new Date(now.getFullYear(), now.getMonth(), 0); // Last day of previous month
    const periodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1); // First day of previous month

    const periodStartStr = periodStart.toISOString().split('T')[0];
    const periodEndStr = periodEnd.toISOString().split('T')[0];

    console.log(`Generating invoices for period: ${periodStartStr} to ${periodEndStr}`);

    // Get all pending commissions for the period
    const { data: commissions, error: commError } = await supabase
      .from('seller_commissions')
      .select(`
        id,
        seller_id,
        order_total,
        commission_amount,
        sellers!inner(store_name, user_id, profiles!inner(email))
      `)
      .eq('status', 'pending')
      .is('invoice_id', null)
      .gte('created_at', periodStartStr)
      .lte('created_at', periodEndStr + 'T23:59:59Z');

    if (commError) {
      console.error('Error fetching commissions:', commError);
      throw new Error('Failed to fetch commissions');
    }

    if (!commissions || commissions.length === 0) {
      console.log('No pending commissions found for the period');
      return new Response(
        JSON.stringify({ success: true, message: 'No invoices to generate', invoicesCreated: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Group commissions by seller
    const sellerSummaries = new Map<string, SellerCommissionSummary>();

    commissions.forEach(comm => {
      const sellerId = comm.seller_id;
      const existing = sellerSummaries.get(sellerId);
      
      if (existing) {
        existing.total_sales += Number(comm.order_total);
        existing.total_commission += Number(comm.commission_amount);
        existing.commission_count += 1;
      } else {
        sellerSummaries.set(sellerId, {
          seller_id: sellerId,
          store_name: (comm.sellers as any)?.store_name || 'Unknown',
          email: (comm.sellers as any)?.profiles?.email || '',
          total_sales: Number(comm.order_total),
          total_commission: Number(comm.commission_amount),
          commission_count: 1
        });
      }
    });

    console.log(`Found ${sellerSummaries.size} sellers with pending commissions`);

    const invoicesCreated: string[] = [];
    const monthYear = periodStart.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

    // Create invoice for each seller
    for (const [sellerId, summary] of sellerSummaries) {
      // Generate invoice number
      const invoiceNumber = `INV-${periodStart.getFullYear()}${String(periodStart.getMonth() + 1).padStart(2, '0')}-${sellerId.substring(0, 6).toUpperCase()}`;
      
      // Due date is 14 days from now
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 14);

      // Create invoice
      const { data: invoice, error: invoiceError } = await supabase
        .from('commission_invoices')
        .insert({
          seller_id: sellerId,
          invoice_number: invoiceNumber,
          period_start: periodStartStr,
          period_end: periodEndStr,
          total_sales: summary.total_sales,
          total_commission: summary.total_commission,
          status: 'pending',
          due_date: dueDate.toISOString().split('T')[0]
        })
        .select()
        .single();

      if (invoiceError) {
        console.error(`Failed to create invoice for seller ${sellerId}:`, invoiceError);
        continue;
      }

      // Update commission records with invoice ID
      const sellerCommissionIds = commissions
        .filter(c => c.seller_id === sellerId)
        .map(c => c.id);

      await supabase
        .from('seller_commissions')
        .update({ invoice_id: invoice.id, status: 'invoiced' })
        .in('id', sellerCommissionIds);

      invoicesCreated.push(invoiceNumber);

      // Send email notification
      if (summary.email) {
        try {
          const formatPrice = (price: number) => {
            return new Intl.NumberFormat('en-TZ', {
              style: 'currency',
              currency: 'TZS',
              minimumFractionDigits: 0,
            }).format(price);
          };

          await resend.emails.send({
            from: 'Cart4Univ <noreply@resend.dev>',
            to: [summary.email],
            subject: `Commission Invoice for ${monthYear} - ${invoiceNumber}`,
            html: `
              <!DOCTYPE html>
              <html>
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
              </head>
              <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="background: linear-gradient(135deg, #16a34a 0%, #15803d 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 24px;">📋 Commission Invoice</h1>
                  <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">${monthYear}</p>
                </div>
                
                <div style="background: #f8fafc; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #e2e8f0; border-top: none;">
                  <p style="margin-top: 0;">Dear <strong>${summary.store_name}</strong>,</p>
                  
                  <p>Here is your commission invoice for the period <strong>${periodStartStr}</strong> to <strong>${periodEndStr}</strong>:</p>
                  
                  <div style="background: white; border-radius: 8px; padding: 20px; margin: 20px 0; border: 1px solid #e2e8f0;">
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #e2e8f0; color: #64748b;">Invoice Number</td>
                        <td style="padding: 10px 0; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">${invoiceNumber}</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #e2e8f0; color: #64748b;">Total Orders</td>
                        <td style="padding: 10px 0; border-bottom: 1px solid #e2e8f0; text-align: right;">${summary.commission_count}</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 0; border-bottom: 1px solid #e2e8f0; color: #64748b;">Total Sales</td>
                        <td style="padding: 10px 0; border-bottom: 1px solid #e2e8f0; text-align: right;">${formatPrice(summary.total_sales)}</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 0; color: #16a34a; font-weight: bold;">Commission Due</td>
                        <td style="padding: 10px 0; text-align: right; font-size: 20px; font-weight: bold; color: #16a34a;">${formatPrice(summary.total_commission)}</td>
                      </tr>
                    </table>
                  </div>
                  
                  <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; border-radius: 4px; margin: 20px 0;">
                    <p style="margin: 0; color: #92400e;">
                      <strong>⚠️ Due Date:</strong> ${dueDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                  </div>
                  
                  <p>Please make the payment to our platform account:</p>
                  
                  <div style="background: #f1f5f9; border-radius: 8px; padding: 15px; margin: 15px 0;">
                    <p style="margin: 5px 0;"><strong>M-Pesa:</strong> 0712 XXX XXX (Cart4Univ Platform)</p>
                    <p style="margin: 5px 0;"><strong>Reference:</strong> ${invoiceNumber}</p>
                  </div>
                  
                  <p style="color: #64748b; font-size: 14px;">
                    After payment, please upload your payment proof in your seller dashboard.
                  </p>
                  
                  <p>Thank you for selling with Cart4Univ!</p>
                  
                  <p style="color: #64748b; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
                    This is an automated email from Cart4Univ. Please do not reply directly to this email.
                  </p>
                </div>
              </body>
              </html>
            `,
          });
          console.log(`Invoice email sent to ${summary.email}`);
        } catch (emailError) {
          console.error(`Failed to send invoice email to ${summary.email}:`, emailError);
        }
      }
    }

    console.log(`Created ${invoicesCreated.length} invoices`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Generated ${invoicesCreated.length} invoices`,
        invoicesCreated,
        period: { start: periodStartStr, end: periodEndStr }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Invoice generation error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Invoice generation failed';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
