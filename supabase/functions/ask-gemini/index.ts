// Supabase Edge Function: ask-gemini
// Securely calls Google's Gemini API server-side, so the API key never
// ships inside the mobile app. Grounds answers in real plant data passed
// from the app (instead of letting Gemini answer from general knowledge
// alone) to keep responses accurate to your own sourced content.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
  const GEMINI_MODEL = 'gemini-3.6-flash'; // check aistudio.google.com for current available models
  const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  if (!GEMINI_API_KEY) {
    console.error('Error: GEMINI_API_KEY is not defined in Supabase secrets.');
    return new Response(JSON.stringify({ 
      error: 'GEMINI_API_KEY is missing. Please set it using: supabase secrets set GEMINI_API_KEY=YOUR_API_KEY' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const { question, plantContext } = await req.json();

    if (!question) {
      return new Response(JSON.stringify({ error: 'Missing question' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Build a grounded prompt — instructs Gemini to answer using ONLY the
    // real plant data provided, rather than freely generating medical
    // claims from its general training data. This matters a lot for a
    // health-adjacent app.
    const systemInstruction = `You are a helpful assistant inside a medicinal plant identification app.
Answer the user's question conversationally, in 2-4 sentences, suitable for being read aloud.

RULES:
- If plant data is provided below, base your answer ONLY on that data. Do not add claims not present in it.
- If no plant data is provided, or the question isn't about a plant you have data for, say so honestly and suggest the user ask about a plant the app has identified.
- Never state specific dosage amounts. Instead, encourage consulting a qualified doctor or Ayurvedic practitioner.
- Keep the tone friendly and simple, since this will be spoken aloud via text-to-speech.`;

    const contextBlock = plantContext
      ? `Plant data available:\n${JSON.stringify(plantContext, null, 2)}`
      : 'No specific plant data available for this question.';

    const prompt = `${systemInstruction}\n\n${contextBlock}\n\nUser question: ${question}`;

    const geminiRes = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error('Gemini API error:', errText);
      return new Response(JSON.stringify({ error: 'Gemini request failed', details: errText }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const geminiData = await geminiRes.json();
    const answer = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text
      || "Sorry, I couldn't come up with an answer for that.";

    return new Response(JSON.stringify({ answer }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('ask-gemini error:', err);
    return new Response(JSON.stringify({ error: 'Internal error', details: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
