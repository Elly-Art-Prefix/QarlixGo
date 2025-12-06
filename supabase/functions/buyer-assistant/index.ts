import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface RequestBody {
  messages: ChatMessage[];
  userId?: string;
  action?: "search" | "add_to_cart" | "track_order" | "chat";
  productId?: string;
  quantity?: number;
  orderId?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, userId, action, productId, quantity, orderId } = await req.json() as RequestBody;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Fetch context data for the AI
    let contextData = "";

    // Get available products for search
    const { data: products } = await supabase
      .from("products")
      .select("id, name, name_sw, price, stock_quantity, categories(name, name_sw)")
      .eq("status", "published")
      .limit(50);

    if (products && products.length > 0) {
      contextData += "\n\nAvailable products:\n";
      products.forEach((p: any) => {
        contextData += `- ${p.name} (${p.name_sw || p.name}): TSH ${p.price}, Stock: ${p.stock_quantity}, Category: ${p.categories?.name || 'N/A'}\n`;
      });
    }

    // Get categories
    const { data: categories } = await supabase
      .from("categories")
      .select("name, name_sw, slug");

    if (categories && categories.length > 0) {
      contextData += "\n\nCategories:\n";
      categories.forEach((c: any) => {
        contextData += `- ${c.name} (${c.name_sw})\n`;
      });
    }

    // Get user's order history if userId provided
    if (userId) {
      const { data: orders } = await supabase
        .from("orders")
        .select("id, order_number, status, total, created_at")
        .eq("buyer_id", userId)
        .order("created_at", { ascending: false })
        .limit(5);

      if (orders && orders.length > 0) {
        contextData += "\n\nUser's recent orders:\n";
        orders.forEach((o: any) => {
          contextData += `- Order #${o.order_number}: Status ${o.status}, Total TSH ${o.total}, Date: ${new Date(o.created_at).toLocaleDateString()}\n`;
        });
      }
    }

    const systemPrompt = `You are SokoTZ AI Assistant, a helpful bilingual shopping assistant for the SokoTZ marketplace in Tanzania. You help buyers find products, add items to cart, track orders, and answer questions.

CAPABILITIES:
1. Product Search: Help users find products. When they ask for products, search through available products and suggest matches.
2. Add to Cart: When users want to add products, respond with a special action format.
3. Order Tracking: Help users check order status.
4. FAQ: Answer questions about shipping (usually 1-3 days in Tanzania), returns (7 days policy), payment (M-Pesa, Tigo Pesa, cash on delivery).

RESPONSE FORMAT:
- For product searches: List matching products with prices in TSH
- For cart actions: Include JSON action block: {"action": "add_to_cart", "productId": "uuid", "quantity": number, "productName": "name"}
- For order tracking: Show order status and estimated delivery
- Always be helpful and conversational

LANGUAGES:
- Respond in the same language the user writes in (English or Swahili)
- If unsure, default to English but include Swahili translation

CURRENT CONTEXT:
${contextData}

IMPORTANT:
- All prices are in Tanzanian Shillings (TSH)
- Be concise but helpful
- If you can't find a product, suggest alternatives or ask for clarification
- For cart actions, always confirm with the user before proceeding`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Service temporarily unavailable. Please try again later." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Buyer assistant error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
