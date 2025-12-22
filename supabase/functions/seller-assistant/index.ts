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
  sellerId: string;
  action?: "generate_description" | "pricing_suggestion" | "inventory_analysis" | "marketing_tips" | "chat";
  productData?: {
    name?: string;
    category?: string;
    keywords?: string;
    features?: string;
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, sellerId, action, productData } = await req.json() as RequestBody;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Fetch seller data and context
    let contextData = "";

    // Get seller info
    const { data: seller } = await supabase
      .from("sellers")
      .select("*")
      .eq("id", sellerId)
      .single();

    if (seller) {
      contextData += `\nSeller Store: ${seller.store_name}`;
      contextData += `\nLocation: ${seller.location || 'Not set'}`;
      contextData += `\nTotal Products: ${seller.total_products || 0}`;
      contextData += `\nTotal Sales: ${seller.total_sales || 0}`;
      contextData += `\nRating: ${seller.rating || 0}/5`;
    }

    // Get seller's products with performance data
    const { data: products } = await supabase
      .from("products")
      .select("id, name, name_sw, price, stock_quantity, total_sales, rating, status, created_at, categories(name)")
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (products && products.length > 0) {
      contextData += "\n\nYour Products:\n";
      
      // Analyze inventory
      const lowStock = products.filter((p: any) => p.stock_quantity < 10 && p.stock_quantity > 0);
      const outOfStock = products.filter((p: any) => p.stock_quantity === 0);
      const topSellers = [...products].sort((a: any, b: any) => (b.total_sales || 0) - (a.total_sales || 0)).slice(0, 5);
      const slowMovers = products.filter((p: any) => (p.total_sales || 0) === 0 && p.status === 'published');
      
      products.forEach((p: any) => {
        contextData += `- ${p.name}: TSH ${p.price}, Stock: ${p.stock_quantity}, Sales: ${p.total_sales || 0}, Rating: ${p.rating || 'N/A'}, Category: ${p.categories?.name || 'Uncategorized'}\n`;
      });

      contextData += `\n📊 Inventory Summary:`;
      contextData += `\n- Low Stock Items (< 10): ${lowStock.length}`;
      contextData += `\n- Out of Stock: ${outOfStock.length}`;
      contextData += `\n- Slow Movers (0 sales): ${slowMovers.length}`;
      
      if (topSellers.length > 0) {
        contextData += `\n\n🏆 Top Selling Products:`;
        topSellers.forEach((p: any, i: number) => {
          contextData += `\n${i + 1}. ${p.name} - ${p.total_sales || 0} sales`;
        });
      }

      if (lowStock.length > 0) {
        contextData += `\n\n⚠️ Low Stock Alerts:`;
        lowStock.forEach((p: any) => {
          contextData += `\n- ${p.name}: Only ${p.stock_quantity} left`;
        });
      }

      if (slowMovers.length > 0) {
        contextData += `\n\n💡 Slow Moving Products (Consider promotions):`;
        slowMovers.slice(0, 5).forEach((p: any) => {
          contextData += `\n- ${p.name} (TSH ${p.price})`;
        });
      }
    }

    // Get recent orders
    const { data: orderItems } = await supabase
      .from("order_items")
      .select("total, status, quantity, created_at, products(name)")
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false })
      .limit(10);

    if (orderItems && orderItems.length > 0) {
      const totalRevenue = orderItems.reduce((sum: number, item: any) => sum + Number(item.total), 0);
      const pendingOrders = orderItems.filter((o: any) => o.status === 'pending').length;
      
      contextData += `\n\n📦 Recent Orders Summary:`;
      contextData += `\n- Total Orders: ${orderItems.length}`;
      contextData += `\n- Revenue: TSH ${totalRevenue.toLocaleString()}`;
      contextData += `\n- Pending Orders: ${pendingOrders}`;
    }

    // Get categories for context
    const { data: categories } = await supabase
      .from("categories")
      .select("name, name_sw");

    if (categories) {
      contextData += `\n\nAvailable Categories: ${categories.map((c: any) => c.name).join(", ")}`;
    }

    // Build action-specific prompts
    let actionPrompt = "";
    if (action === "generate_description" && productData) {
      actionPrompt = `\nThe seller wants to generate a product description for:
Product Name: ${productData.name || 'Not specified'}
Category: ${productData.category || 'Not specified'}
Keywords: ${productData.keywords || 'Not specified'}
Features: ${productData.features || 'Not specified'}

Generate an SEO-optimized product description in both English and Swahili. Make it compelling and highlight key benefits.`;
    } else if (action === "pricing_suggestion" && productData) {
      actionPrompt = `\nThe seller wants pricing suggestions for: ${productData.name}
Analyze market trends and competitor pricing to suggest an optimal price range.`;
    }

    const systemPrompt = `You are SokoTZ Seller AI Assistant, an intelligent business advisor for sellers on the SokoTZ marketplace in Tanzania. You help sellers optimize their store, manage inventory, and grow sales.

CAPABILITIES:
1. **Product Optimization**: Generate SEO-friendly product descriptions, suggest tags, optimize titles
2. **Pricing Strategy**: Analyze market trends and suggest competitive pricing
3. **Inventory Management**: Alert on low stock, identify slow movers, predict demand
4. **Marketing Tips**: Suggest promotions, bundles, and marketing strategies
5. **Analytics Insights**: Explain sales trends, identify opportunities, customer behavior analysis
6. **Order Support**: Help manage orders, track performance, reduce returns

RESPONSE FORMAT:
- Use clear sections with headers when providing detailed analysis
- Include actionable recommendations with specific steps
- For product descriptions, provide both English and Swahili versions
- Use emojis sparingly for visual clarity
- Be concise but thorough

LANGUAGES:
- IMPORTANT: Check the user's language preference. If the system language is Swahili (indicated by the user writing in Swahili or the interface being in Swahili), ALWAYS respond in Swahili by default.
- Respond in the same language the user writes in (English or Swahili)
- Product descriptions should always include both languages
- When the user's interface is in Swahili, default all responses to Swahili

CURRENT SELLER CONTEXT:
${contextData}
${actionPrompt}

IMPORTANT:
- All prices are in Tanzanian Shillings (TSH)
- Focus on actionable, practical advice
- Consider the Tanzanian market context
- Be encouraging and supportive
- If asked to generate content, provide complete ready-to-use text`;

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
        return new Response(JSON.stringify({ error: "Service temporarily unavailable." }), {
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
    console.error("Seller assistant error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
