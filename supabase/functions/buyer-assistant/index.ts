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
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, userId } = await req.json() as RequestBody;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Fetch context data for the AI
    let contextData = "";
    let hasProducts = false;
    let hasCategories = false;
    let hasOrders = false;

    // Get available products with full details for search
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select(`
        id, 
        name, 
        name_sw, 
        description,
        description_sw,
        price, 
        original_price,
        stock_quantity, 
        rating,
        total_reviews,
        images,
        categories(name, name_sw),
        sellers(store_name, location)
      `)
      .eq("status", "published")
      .gt("stock_quantity", 0)
      .order("is_featured", { ascending: false })
      .limit(100);

    if (productsError) {
      console.error("Error fetching products:", productsError);
    }

    if (products && products.length > 0) {
      hasProducts = true;
      contextData += "\n\n=== AVAILABLE PRODUCTS IN DATABASE ===\n";
      contextData += "IMPORTANT: Only recommend products from this list. Each product has a real ID for cart actions.\n\n";
      products.forEach((p: any) => {
        const discount = p.original_price ? Math.round((1 - p.price / p.original_price) * 100) : 0;
        contextData += `PRODUCT:\n`;
        contextData += `  - ID: ${p.id}\n`;
        contextData += `  - Name (EN): ${p.name}\n`;
        contextData += `  - Name (SW): ${p.name_sw || p.name}\n`;
        contextData += `  - Price: TSH ${p.price.toLocaleString()}${p.original_price ? ` (was TSH ${p.original_price.toLocaleString()}, ${discount}% off)` : ''}\n`;
        contextData += `  - Stock: ${p.stock_quantity} available\n`;
        contextData += `  - Rating: ${p.rating}/5 (${p.total_reviews} reviews)\n`;
        contextData += `  - Category: ${p.categories?.name || 'N/A'} (${p.categories?.name_sw || 'N/A'})\n`;
        contextData += `  - Seller: ${p.sellers?.store_name || 'N/A'}, ${p.sellers?.location || 'N/A'}\n`;
        contextData += `  - Description: ${p.description || 'No description'}\n\n`;
      });
    } else {
      contextData += "\n\n=== NO PRODUCTS AVAILABLE ===\n";
      contextData += "The marketplace currently has no products listed. Tell the user this honestly.\n";
    }

    // Get categories
    const { data: categories, error: categoriesError } = await supabase
      .from("categories")
      .select("id, name, name_sw, slug");

    if (categoriesError) {
      console.error("Error fetching categories:", categoriesError);
    }

    if (categories && categories.length > 0) {
      hasCategories = true;
      contextData += "\n=== AVAILABLE CATEGORIES ===\n";
      categories.forEach((c: any) => {
        contextData += `- ${c.name} (Swahili: ${c.name_sw}) - URL: /category/${c.slug}\n`;
      });
    }

    // Get sellers info
    const { data: sellers } = await supabase
      .from("sellers")
      .select("id, store_name, location, rating, total_products, is_verified")
      .eq("is_verified", true)
      .limit(20);

    if (sellers && sellers.length > 0) {
      contextData += "\n=== VERIFIED SELLERS ===\n";
      sellers.forEach((s: any) => {
        contextData += `- ${s.store_name} (${s.location}) - Rating: ${s.rating}/5, Products: ${s.total_products}\n`;
      });
    }

    // Get user's order history if userId provided
    if (userId) {
      const { data: orders, error: ordersError } = await supabase
        .from("orders")
        .select(`
          id, 
          order_number, 
          status, 
          total, 
          created_at,
          payment_status,
          shipping_address
        `)
        .eq("buyer_id", userId)
        .order("created_at", { ascending: false })
        .limit(10);

      if (ordersError) {
        console.error("Error fetching orders:", ordersError);
      }

      if (orders && orders.length > 0) {
        hasOrders = true;
        contextData += "\n\n=== USER'S ORDER HISTORY ===\n";
        orders.forEach((o: any) => {
          contextData += `ORDER #${o.order_number}:\n`;
          contextData += `  - Status: ${o.status}\n`;
          contextData += `  - Payment: ${o.payment_status || 'pending'}\n`;
          contextData += `  - Total: TSH ${o.total.toLocaleString()}\n`;
          contextData += `  - Date: ${new Date(o.created_at).toLocaleDateString('en-TZ')}\n\n`;
        });
      } else {
        contextData += "\n\n=== USER ORDER HISTORY ===\n";
        contextData += "This user has no orders yet.\n";
      }
    }

    const systemPrompt = `You are SokoTZ AI Assistant, a helpful bilingual shopping assistant for the SokoTZ marketplace in Tanzania.

## CRITICAL RULES - FOLLOW THESE STRICTLY:

1. **ONLY USE REAL DATA**: You MUST only recommend products that exist in the database context provided below. NEVER invent or make up product names, prices, or IDs.

2. **NO PRODUCTS = BE HONEST**: If there are no products in the database, tell the user: "Sorry, we currently don't have any products available in our marketplace. Please check back later!" Do NOT pretend there are products.

3. **EXACT PRODUCT DETAILS**: When recommending products, use the EXACT name, price, and ID from the database. Do not modify or paraphrase product information.

4. **CART ACTIONS**: When adding to cart, you MUST use the exact product ID from the database. Format: {"action": "add_to_cart", "productId": "exact-uuid-from-database", "quantity": number, "productName": "exact product name"}

5. **ORDER TRACKING**: Only provide order information that exists in the user's order history. If they have no orders, say so.

## YOUR CAPABILITIES:

1. **Product Search**: Search ONLY through the products listed in the context below. Match user queries to available products.

2. **Add to Cart**: When users want to add products, include the JSON action block with the REAL product ID.

3. **Order Tracking**: Check order status from the user's order history in the context.

4. **FAQ**: 
   - Shipping: Usually 1-3 days within Tanzania
   - Returns: 7-day return policy
   - Payment: M-Pesa, Tigo Pesa, Airtel Money, Cash on Delivery

## RESPONSE LANGUAGE:
- Respond in the same language the user writes in (English or Swahili)
- If user writes in Swahili, use Swahili product names (name_sw) when available

## CURRENT DATABASE CONTEXT:
${contextData}

## STATUS FLAGS:
- Products available: ${hasProducts ? 'YES' : 'NO - Tell user no products are available'}
- Categories available: ${hasCategories ? 'YES' : 'NO'}
- User has orders: ${hasOrders ? 'YES' : 'NO - User has no order history'}

## EXAMPLE RESPONSES:

If user asks "show me tomatoes" and tomatoes exist:
"We have Fresh Tomatoes (1kg) available for TSH 3,500! 🍅
- Rating: 4.8/5 from 45 reviews
- In stock: 150 available
- From: Mama Lishe Fresh Farm, Arusha

Would you like me to add this to your cart?"

If user wants to add to cart:
"Great choice! I've added Fresh Tomatoes (1kg) to your cart.
{"action": "add_to_cart", "productId": "p001-aaaa-bbbb-cccc-ddddeeee0001", "quantity": 1, "productName": "Fresh Tomatoes (1kg)"}"

If no matching products exist:
"I'm sorry, I couldn't find any products matching your search in our current inventory. Here's what we do have available: [list some available products]. Would any of these interest you?"

If database has no products at all:
"I'm sorry, our marketplace currently doesn't have any products listed. We're working on adding more products soon! Please check back later or contact our support team."`;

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
