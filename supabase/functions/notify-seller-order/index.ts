import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface OrderNotificationRequest {
  order_id: string;
  seller_id: string;
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { order_id, seller_id }: OrderNotificationRequest = await req.json();
    
    console.log("Sending order notification for order:", order_id, "to seller:", seller_id);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get seller info
    const { data: seller, error: sellerError } = await supabase
      .from("sellers")
      .select("store_name, user_id")
      .eq("id", seller_id)
      .maybeSingle();

    if (sellerError || !seller) {
      console.error("Error fetching seller:", sellerError);
      throw new Error("Seller not found");
    }

    // Get seller's email from profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("email, full_name")
      .eq("id", seller.user_id)
      .maybeSingle();

    if (!profile?.email) {
      console.log("No email found for seller");
      return new Response(
        JSON.stringify({ message: "No email configured for seller" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get order details
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("id", order_id)
      .maybeSingle();

    if (orderError || !order) {
      console.error("Error fetching order:", orderError);
      throw new Error("Order not found");
    }

    // Get order items for this seller
    const { data: orderItems } = await supabase
      .from("order_items")
      .select(`
        quantity,
        price,
        total,
        product:products (name, images)
      `)
      .eq("order_id", order_id)
      .eq("seller_id", seller_id);

    // Get buyer info
    const { data: buyer } = await supabase
      .from("profiles")
      .select("full_name, email, phone")
      .eq("id", order.buyer_id)
      .maybeSingle();

    const shippingAddress = order.shipping_address as any;
    const itemsTotal = orderItems?.reduce((sum, item) => sum + Number(item.total), 0) || 0;

    // Build items HTML
    const itemsHtml = orderItems?.map((item: any) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <img src="${item.product?.images?.[0] || 'https://via.placeholder.com/50'}" alt="${item.product?.name}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover;" />
            <span>${item.product?.name || 'Product'}</span>
          </div>
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">TZS ${Number(item.price).toLocaleString()}</td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600;">TZS ${Number(item.total).toLocaleString()}</td>
      </tr>
    `).join('') || '';

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background: #f3f4f6; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #d4af37 0%, #b8860b 100%); color: white; padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
          .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px; }
          .order-badge { display: inline-block; background: #fef3c7; color: #92400e; padding: 8px 16px; border-radius: 20px; font-weight: 600; margin-bottom: 20px; }
          .info-card { background: #f9fafb; border-radius: 8px; padding: 20px; margin: 20px 0; }
          .info-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th { background: #f9fafb; padding: 12px; text-align: left; font-weight: 600; border-bottom: 2px solid #e5e7eb; }
          .total-row { background: #fef3c7; font-weight: 700; }
          .cta-button { display: inline-block; background: #d4af37; color: white; padding: 14px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 20px; }
          .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 24px;">🎉 New Order Received!</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">You have a new order to process</p>
          </div>
          <div class="content">
            <div class="order-badge">Order #${order.order_number}</div>
            
            <p>Hello ${profile.full_name || seller.store_name},</p>
            <p>Great news! You've received a new order. Here are the details:</p>

            <div class="info-card">
              <h3 style="margin-top: 0;">👤 Customer Information</h3>
              <p><strong>Name:</strong> ${buyer?.full_name || 'Customer'}</p>
              <p><strong>Email:</strong> ${buyer?.email || 'N/A'}</p>
              <p><strong>Phone:</strong> ${buyer?.phone || shippingAddress?.phone || 'N/A'}</p>
            </div>

            <div class="info-card">
              <h3 style="margin-top: 0;">📍 Shipping Address</h3>
              <p>${shippingAddress?.fullName || ''}</p>
              <p>${shippingAddress?.address || ''}</p>
              <p>${shippingAddress?.city || ''}, ${shippingAddress?.region || ''}</p>
              <p>${shippingAddress?.phone || ''}</p>
            </div>

            <h3>📦 Order Items</h3>
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th style="text-align: center;">Qty</th>
                  <th style="text-align: right;">Price</th>
                  <th style="text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
                <tr class="total-row">
                  <td colspan="3" style="padding: 12px; text-align: right;">Your Total:</td>
                  <td style="padding: 12px; text-align: right;">TZS ${itemsTotal.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>

            <div class="info-card" style="background: #fef3c7; border-left: 4px solid #d4af37;">
              <h4 style="margin-top: 0; color: #92400e;">⚡ Next Steps</h4>
              <ol style="margin: 0; padding-left: 20px; color: #92400e;">
                <li>Review the order details above</li>
                <li>Prepare the items for shipping</li>
                <li>Update the order status in your dashboard</li>
                <li>Ship the order and provide tracking info</li>
              </ol>
            </div>

            <div class="footer">
              <p>This is an automated notification from SokoTZ.</p>
              <p>© ${new Date().getFullYear()} SokoTZ Marketplace</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send email
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "SokoTZ <onboarding@resend.dev>",
        to: [profile.email],
        subject: `🎉 New Order #${order.order_number} - ${orderItems?.length || 0} item(s)`,
        html: emailHtml,
      }),
    });

    const emailResult = await emailResponse.json();
    console.log("Email result:", emailResult);

    if (!emailResponse.ok) {
      console.error("Email sending failed:", emailResult);
      throw new Error(emailResult.message || "Failed to send email");
    }

    return new Response(
      JSON.stringify({ success: true, message: "Order notification sent", emailResult }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in notify-seller-order function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});