import { timingSafeEqual } from 'node:crypto';
import { NextRequest } from 'next/server';

// Only the operator can enable paid endpoints. Never send upstream credentials to the browser.
export async function POST(req: NextRequest) {
  const token = process.env.COPILOT_ACCESS_TOKEN;
  const supplied = Buffer.from(req.headers.get('authorization') || '');
  const expected = Buffer.from('Bearer ' + token);
  if (
    !token ||
    token.length < 24 ||
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  )
    return new Response(null, { status: 403 });
  const size = Number(req.headers.get('content-length'));
  if (!size || size > 32000) return new Response(null, { status: 413 });
  const input = await req.json().catch(() => null);
  const prompt = input?.prompt;
  if (
    typeof prompt !== 'string' ||
    !prompt.trim() ||
    prompt.length > 20000 ||
    !['Groq', 'Gemini'].includes(input.provider)
  )
    return new Response(null, { status: 400 });
  const groq = input.provider === 'Groq';
  const key = groq ? process.env.GROQ_API_KEY : process.env.GEMINI_API_KEY;
  if (!key) return new Response(null, { status: 503 });
  const model = encodeURIComponent(
    process.env.GEMINI_MODEL || 'gemini-3.5-flash',
  );
  const url = groq
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : 'https://generativelanguage.googleapis.com/v1beta/models/' +
      model +
      ':generateContent';
  const headers = new Headers({ 'content-type': 'application/json' });
  headers.set(
    groq ? 'authorization' : 'x-goog-api-key',
    groq ? 'Bearer ' + key : key,
  );
  const body = groq
    ? {
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        max_completion_tokens: 2400,
      }
    : {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          maxOutputTokens: 4096,
        },
      };
  try {
    const response = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(body),
      headers,
      signal: AbortSignal.timeout(25000),
      redirect: 'error',
      cache: 'no-store',
    });
    if (!response.ok) throw Error();
    const data = await response.json();
    const result = groq
      ? data.choices?.[0]?.message?.content
      : data.candidates?.[0]?.content?.parts?.at(-1)?.text;
    if (typeof result !== 'string' || result.length > 20000) throw Error();
    return Response.json(
      { result },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return new Response(null, { status: 502 });
  }
}
