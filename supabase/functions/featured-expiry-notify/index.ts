import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface FeaturedListing {
  id: string;
  product_id: string;
  seller_id: string;
  ends_at: string;
  product: {
    name: string;
  } | null;
  seller: {
    store_name: string;
    user_id: string;
  } | null;
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find featured listings expiring in the next 3 days
    const now = new Date();
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    const { data: expiringListings, error: listingsError } = await supabase
      .from("featured_listings")
      .select(`
        id,
        product_id,
        seller_id,
        ends_at,
        product:products (name),
        seller:sellers (store_name, user_id)
      `)
      .eq("is_active", true)
      .gte("ends_at", now.toISOString())
      .lte("ends_at", threeDaysFromNow.toISOString());

    if (listingsError) {
      console.error("Error fetching listings:", listingsError);
      throw listingsError;
    }

    console.log(`Found ${expiringListings?.length || 0} expiring listings`);

    const emailsSent: string[] = [];

    for (const listing of expiringListings || []) {
      const product = listing.product as any;
      const seller = listing.seller as any;
      
      if (!seller?.user_id) continue;

      // Get seller's email from profiles
      const { data: profile } = await supabase
        .from("profiles")
        .select("email, full_name")
        .eq("id", seller.user_id)
        .maybeSingle();

      if (!profile?.email) continue;

      const daysRemaining = Math.ceil(
        (new Date(listing.ends_at).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      const expiryDate = new Date(listing.ends_at).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });

      const productName = product?.name || "your product";
      const storeName = seller?.store_name || "Store";

      const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); color: white; padding: 30px; text-align: center; border-radius: 12px 12px 0 0; }
            .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
            .product-card { background: #f9fafb; border-radius: 8px; padding: 20px; margin: 20px 0; }
            .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; border-radius: 0 8px 8px 0; margin: 20px 0; }
            .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⏰ Featured Listing Expiring Soon</h1>
            </div>
            <div class="content">
              <p>Hello ${profile.full_name || storeName},</p>
              
              <div class="warning">
                <strong>⚠️ Action Required:</strong> Your featured listing for <strong>"${productName}"</strong> will expire on <strong>${expiryDate}</strong>.
              </div>

              <div class="product-card">
                <h3 style="margin-top: 0;">📦 ${productName}</h3>
                <p><strong>Store:</strong> ${storeName}</p>
                <p><strong>Expires:</strong> ${expiryDate} (${daysRemaining} day${daysRemaining > 1 ? "s" : ""} remaining)</p>
              </div>

              <p>Renew your featured listing to keep your product visible on the homepage.</p>
            </div>
            <div class="footer">
              <p>This is an automated notification from Cart4Univ.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      try {
        const emailResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "Cart4Univ <onboarding@resend.dev>",
            to: [profile.email],
            subject: `⏰ Your featured listing expires in ${daysRemaining} day${daysRemaining > 1 ? "s" : ""}`,
            html: emailHtml,
          }),
        });

        const emailResult = await emailResponse.json();
        console.log(`Email sent to ${profile.email}:`, emailResult);
        
        if (emailResponse.ok) {
          emailsSent.push(profile.email);
        }
      } catch (emailError) {
        console.error(`Failed to send email to ${profile.email}:`, emailError);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Sent ${emailsSent.length} expiry notification emails`,
        emails: emailsSent,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in featured-expiry-notify function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});