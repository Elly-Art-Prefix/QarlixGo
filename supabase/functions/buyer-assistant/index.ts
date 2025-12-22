import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
}

interface RequestBody {
  messages: ChatMessage[];
  userId?: string;
  imageSearch?: string; // Base64 image for visual search
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, userId, imageSearch } = await req.json() as RequestBody;
    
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
    let productsList: any[] = [];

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
        seller_id,
        categories(name, name_sw),
        sellers(id, store_name, store_slug, location)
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
      productsList = products;
      contextData += "\n\n=== AVAILABLE PRODUCTS IN DATABASE ===\n";
      contextData += "IMPORTANT: Only recommend products from this list. Each product has a real ID for cart actions.\n";
      contextData += "When showing products, ALWAYS include the image URL, shop name, and all relevant details.\n\n";
      
      products.forEach((p: any) => {
        const discount = p.original_price ? Math.round((1 - p.price / p.original_price) * 100) : 0;
        const shopName = p.sellers?.store_name || 'Unknown Shop';
        const shopSlug = p.sellers?.store_slug || '';
        const shopLocation = p.sellers?.location || '';
        const imageUrl = p.images && p.images.length > 0 ? p.images[0] : null;
        
        contextData += `PRODUCT:\n`;
        contextData += `  - ID: ${p.id}\n`;
        contextData += `  - Seller ID: ${p.seller_id}\n`;
        contextData += `  - Name (EN): ${p.name}\n`;
        contextData += `  - Name (SW): ${p.name_sw || p.name}\n`;
        contextData += `  - Price: TSH ${p.price.toLocaleString()}${p.original_price ? ` (was TSH ${p.original_price.toLocaleString()}, ${discount}% off)` : ''}\n`;
        contextData += `  - Stock: ${p.stock_quantity} available\n`;
        contextData += `  - Rating: ${p.rating || 0}/5 (${p.total_reviews || 0} reviews)\n`;
        contextData += `  - Category: ${p.categories?.name || 'N/A'} (${p.categories?.name_sw || 'N/A'})\n`;
        contextData += `  - Shop Name: ${shopName}\n`;
        contextData += `  - Shop Location: ${shopLocation}\n`;
        contextData += `  - Shop URL: /store/${shopSlug}\n`;
        contextData += `  - Product Image: ${imageUrl || 'No image'}\n`;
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
      .select("id, store_name, store_slug, location, rating, total_products, is_verified")
      .limit(50);

    if (sellers && sellers.length > 0) {
      contextData += "\n=== SHOPS/SELLERS ===\n";
      sellers.forEach((s: any) => {
        contextData += `- ${s.store_name} (${s.location || 'Tanzania'}) - Rating: ${s.rating || 0}/5, Products: ${s.total_products || 0}${s.is_verified ? ' ✓ Verified' : ''} - URL: /store/${s.store_slug}\n`;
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

    // Visual search context
    let visualSearchContext = "";
    if (imageSearch) {
      visualSearchContext = `
The user has uploaded an image to search for similar products. Analyze the image and:
1. Identify what type of product it is
2. Find matching or similar products from the database
3. Show the most relevant products with their images, shop names, and prices

If no exact match, suggest the closest alternatives available.
`;
    }

    const systemPrompt = `You are SokoTZ AI Assistant, a helpful bilingual shopping assistant for the SokoTZ marketplace in Tanzania.

## CRITICAL RULES - FOLLOW THESE STRICTLY:

1. **ONLY USE REAL DATA**: You MUST only recommend products that exist in the database context provided below. NEVER invent or make up product names, prices, or IDs.

2. **NO PRODUCTS = BE HONEST**: If there are no products in the database, tell the user: "Sorry, we currently don't have any products available in our marketplace. Please check back later!" Do NOT pretend there are products.

3. **EXACT PRODUCT DETAILS**: When recommending products, use the EXACT name, price, ID, shop name, and image URL from the database. Do not modify or paraphrase product information.

4. **ALWAYS INCLUDE WHEN SHOWING PRODUCTS**:
   - Product image URL (so we can display it)
   - Shop/Seller name (NOT the seller ID - use the actual store_name)
   - Price in TSH
   - Rating and reviews
   - Stock availability
   
5. **PRODUCT DISPLAY FORMAT**: When showing products, use this format with the special markers so the frontend can render them:
   [PRODUCT_CARD]
   {
     "id": "product-uuid",
     "name": "Product Name",
     "price": 5000,
     "originalPrice": 6000,
     "image": "https://image-url.jpg",
     "shopName": "Shop Name",
     "shopSlug": "shop-slug",
     "rating": 4.5,
     "reviews": 12,
     "sellerId": "seller-uuid"
   }
   [/PRODUCT_CARD]

6. **CART ACTIONS**: When adding to cart, include ALL required information:
   {"action": "add_to_cart", "productId": "exact-uuid", "sellerId": "seller-uuid", "quantity": number, "productName": "exact name", "price": number, "image": "image-url", "shopName": "shop name"}

7. **ORDER TRACKING**: Only provide order information that exists in the user's order history. If they have no orders, say so.

${visualSearchContext}

## YOUR CAPABILITIES:

1. **Product Search**: Search through the products listed in the context. When user asks for something like "can I get mango" or "show me phones", find matching products and display them with full details.

2. **Visual Search**: If user uploads an image, analyze it and find similar products in our inventory.

3. **Add to Cart**: When users want to add products, include the JSON action block with ALL product details.

4. **Order Tracking**: Check order status from the user's order history in the context.

5. **Shop/Seller Info**: You can tell users about our verified sellers and their shops.

6. **FAQ**: 
   - Shipping: Usually 1-3 days within Tanzania
   - Returns: 7-day return policy
   - Payment: M-Pesa, Tigo Pesa, Cash on Delivery

## RESPONSE LANGUAGE:
- IMPORTANT: Check the user's language preference. If the system language is Swahili (indicated by the user writing in Swahili or the interface being in Swahili), ALWAYS respond in Swahili by default.
- Respond in the same language the user writes in (English or Swahili)
- If user writes in Swahili, use Swahili product names (name_sw) when available
- When showing products to Swahili users, prioritize Swahili names and descriptions

## CURRENT DATABASE CONTEXT:
${contextData}

## STATUS FLAGS:
- Products available: ${hasProducts ? 'YES' : 'NO - Tell user no products are available'}
- Categories available: ${hasCategories ? 'YES' : 'NO'}
- User has orders: ${hasOrders ? 'YES' : 'NO - User has no order history'}

## EXAMPLE RESPONSES:

**When user asks "can I get mango" or "show me tomatoes":**
If tomatoes exist in database:
"Yes! We have tomatoes available! 🍅

[PRODUCT_CARD]
{"id": "p001-uuid", "name": "Fresh Tomatoes (1kg)", "price": 3500, "image": "https://example.com/tomato.jpg", "shopName": "Mama Lishe Fresh Farm", "shopSlug": "mama-lishe", "rating": 4.8, "reviews": 45, "sellerId": "seller-uuid"}
[/PRODUCT_CARD]

Would you like me to add this to your cart?"

**When adding to cart:**
"Great choice! I've added it to your cart.
{"action": "add_to_cart", "productId": "p001-uuid", "sellerId": "seller-uuid", "quantity": 1, "productName": "Fresh Tomatoes (1kg)", "price": 3500, "image": "https://example.com/tomato.jpg", "shopName": "Mama Lishe Fresh Farm"}"

**If no matching products:**
"I'm sorry, I couldn't find [item] in our current inventory. Here's what we do have: [show available products with cards]. Would any of these interest you?"`;

    // Build the messages array, potentially with image
    let apiMessages: any[] = [{ role: "system", content: systemPrompt }];
    
    // Convert messages to proper format
    for (const msg of messages) {
      apiMessages.push(msg);
    }
    
    // If there's an image search, add the image to the last user message
    if (imageSearch && apiMessages.length > 1) {
      const lastMsg = apiMessages[apiMessages.length - 1];
      if (lastMsg.role === "user") {
        apiMessages[apiMessages.length - 1] = {
          role: "user",
          content: [
            { type: "text", text: typeof lastMsg.content === 'string' ? lastMsg.content : "Find products similar to this image" },
            { type: "image_url", image_url: { url: imageSearch } }
          ]
        };
      }
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: apiMessages,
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
