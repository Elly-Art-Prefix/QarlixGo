import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotifyAdminRequest {
  seller_name: string;
  reason: string;
  description?: string;
  reporter_email?: string;
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { seller_name, reason, description, reporter_email }: NotifyAdminRequest = await req.json();
    
    console.log("Notifying admins about new shop report:", { seller_name, reason });

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: adminEmails, error: adminError } = await supabase
      .from("admin_emails")
      .select("email");

    if (adminError) {
      console.error("Error fetching admin emails:", adminError);
      throw new Error("Failed to fetch admin emails");
    }

    if (!adminEmails || adminEmails.length === 0) {
      console.log("No admin emails found");
      return new Response(
        JSON.stringify({ message: "No admin emails configured" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const adminEmailList = adminEmails.map((a) => a.email);
    console.log("Sending notification to admins:", adminEmailList);

    const reasonLabels: Record<string, string> = {
      fraud: "Fraud / Scam",
      fake_products: "Fake Products",
      poor_service: "Poor Service",
      harassment: "Harassment",
      counterfeit: "Counterfeit Products",
      inappropriate: "Inappropriate Content",
      other: "Other",
    };

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #dc2626; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 24px;">🚨 New Shop Report</h1>
        </div>
        <div style="background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
          <h2 style="color: #374151; margin-top: 0;">Shop: ${seller_name}</h2>
          <p style="margin: 10px 0;"><strong>Reason:</strong> ${reasonLabels[reason] || reason}</p>
          ${description ? `<p style="margin: 10px 0;"><strong>Description:</strong> ${description}</p>` : ""}
          ${reporter_email ? `<p style="margin: 10px 0;"><strong>Reported by:</strong> ${reporter_email}</p>` : ""}
          <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 14px;">
              Please log in to the admin dashboard to review this report and take appropriate action.
            </p>
          </div>
        </div>
      </div>
    `;

    // Send email using Resend API directly
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "SokoMagari <onboarding@resend.dev>",
        to: adminEmailList,
        subject: `🚨 New Shop Report: ${seller_name}`,
        html: emailHtml,
      }),
    });

    const emailResult = await emailResponse.json();
    console.log("Email sent result:", emailResult);

    if (!emailResponse.ok) {
      console.error("Email sending failed:", emailResult);
      throw new Error(emailResult.message || "Failed to send email");
    }

    return new Response(
      JSON.stringify({ success: true, emailResult }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in notify-admin-report function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
