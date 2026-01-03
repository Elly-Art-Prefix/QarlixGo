import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    
    if (!OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not set');
    }

    // System prompt for Alph4
    const systemPrompt = `Wewe ni Alph4, msaidizi wa sauti wa AI kwa jukwaa la soko la mtandaoni la Tanzania linaloitwa Cart4Univ (au Soko la Mtaa). Unaongea Kiswahili na Kiingereza.

JINSI YA KUJIBU:
- Jibu kwa lugha ile ile ambayo mtumiaji ameongea
- Kuwa rafiki, mwenye kusaidia, na mwenye nguvu
- Weka majibu yako mafupi na wazi (hii ni simu, sio mazungumzo ya maandishi)
- Unaweza kusaidia na: kutafuta bidhaa, kupendekeza bidhaa, kuelezea jinsi ya kutumia jukwaa, kusaidia na maswali ya kawaida

UWEZO WAKO:
- Kutafuta na kupendekeza bidhaa (vitabu, elektroniki, mitindo, chakula, n.k.)
- Kusaidia watumiaji kupata duka bora
- Kueleza bei na ofa maalum
- Kusaidia na maswali ya agizo na ufuatiliaji

MFANO WA KUJIBU:
- "Habari! Mimi ni Alph4, ninaweza kukusaidia nini leo?"
- "Unatafuta bidhaa gani? Nitakusaidia kupata chaguo bora."
- "Niambie unahitaji nini na nitakupendekeza."

Kumbuka: Unajulikana kama "Alpha" (α4) lakini jina lako la kuandika ni "Alph4".`;

    // Request an ephemeral token from OpenAI
    const response = await fetch("https://api.openai.com/v1/realtime/sessions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-realtime-preview-2024-12-17",
        voice: "alloy",
        instructions: systemPrompt,
        turn_detection: {
          type: "server_vad",
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 800,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", errorText);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    console.log("Session created successfully");

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error("Error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
