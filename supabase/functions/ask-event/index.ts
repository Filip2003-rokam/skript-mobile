import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { buildContext } from './context.ts';

const dailyLimit = 40;
const zone = 'Europe/Belgrade';
const timeoutMs = 30_000;
const defaultModel = 'gemini-3.6-flash';
const actionKinds = ['agenda', 'myDay', 'people', 'swap', 'notes'] as const;
type Lang = 'sr' | 'en';
type Turn = { role: 'user' | 'model'; text: string };

const messages: Record<Lang, Record<string, string>> = {
  sr: {
    signedOut: 'Nisi prijavljen.',
    noQuestion: 'Napiši pitanje pa pošalji.',
    notAttendee: 'Prvo uđi na ovaj event, pa pitaj.',
    limit: 'Danas si postavio dovoljno pitanja. Pokušaj ponovo sutra.',
    failed: 'Odgovor nije stigao. Pokušaj ponovo.',
  },
  en: {
    signedOut: 'You are not signed in.',
    noQuestion: 'Write a question, then send it.',
    notAttendee: 'Join this event first, then ask.',
    limit: 'You have asked enough for today. Try again tomorrow.',
    failed: 'The answer did not arrive. Try again.',
  },
};

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Pitaj Skript: odgovor samo iz podataka eventa i podataka prijavljenog korisnika. Razgovor se ne čuva.
Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  let lang: Lang = 'sr';
  try {
    const body = (await request.json().catch(() => ({}))) as { slug?: unknown; turns?: unknown; lang?: unknown };
    lang = body.lang === 'en' ? 'en' : 'sr';
    const m = messages[lang];
    const admin = serviceClient();
    const userId = await callerId(admin, request);
    if (!userId) return json({ error: m.signedOut }, 401);

    const turns = readTurns(body.turns);
    const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
    if (!slug || turns.length === 0 || turns[turns.length - 1].role !== 'user') return json({ error: m.noQuestion }, 400);

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await admin.from('ask_runs').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('created_at', since);
    if (countError) throw countError;
    if ((count ?? 0) >= dailyLimit) return json({ error: m.limit }, 429);

    const now = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, dateStyle: 'short', timeStyle: 'short' }).format(new Date());
    const context = await buildContext(admin, userId, slug, now);
    if (!context) return json({ error: m.notAttendee }, 403);

    const { error: runError } = await admin.from('ask_runs').insert({ user_id: userId });
    if (runError) throw runError;

    const reply = await askGemini(context.text, turns, lang);
    if (!reply) return json({ error: m.failed }, 502);
    return json(reply);
  } catch (cause) {
    console.error(cause instanceof Error ? cause.message : cause);
    return json({ error: messages[lang].failed }, 500);
  }
});

function readTurns(value: unknown): Turn[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(-10)
    .map((item) => item as { role?: unknown; text?: unknown })
    .filter((item) => (item.role === 'user' || item.role === 'model') && typeof item.text === 'string' && item.text.trim())
    .map((item) => ({ role: item.role as Turn['role'], text: String(item.text).trim().slice(0, 1000) }));
}

function instructions(context: string, lang: Lang): string {
  return [
    'Ti si Skript, pomoćnik učesnika na poslovnoj konferenciji.',
    'Odgovaraj samo na osnovu PODATAKA ispod. Ako odgovora nema u podacima, reci to kratko i predloži gde u aplikaciji da pogleda. Ne izmišljaj ljude, sesije, vremena ni firme.',
    'Odgovor je kratak: najviše 4 rečenice ili 5 kratkih stavki. Vremena piši kao 14:30.',
    'Mejl i telefon drugih ljudi nemaš i ne pominješ ih.',
    `U polje actions stavi najviše dva ekrana koji pomažu, samo iz liste: ${actionKinds.join(', ')}. agenda je cela agenda, myDay su moje sesije i sastanci, people su predlozi ljudi, swap je razmena kontakta uživo, notes su moje beleške i kontakti.`,
    lang === 'en' ? 'Answer in English.' : 'Odgovaraj na srpskom, latinicom, na ti.',
    '',
    'PODACI:',
    context,
  ].join('\n');
}

async function askGemini(context: string, turns: Turn[], lang: Lang): Promise<{ answer: string; actions: string[] } | null> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw new Error('GEMINI_API_KEY nije podešen.');
  const model = Deno.env.get('GEMINI_MODEL')?.trim() || defaultModel;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instructions(context, lang) }] },
      contents: turns.map((turn) => ({ role: turn.role, parts: [{ text: turn.text }] })),
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: { answer: { type: 'STRING' }, actions: { type: 'ARRAY', items: { type: 'STRING', enum: [...actionKinds] } } },
          required: ['answer'],
        },
      },
    }),
  });
  if (!response.ok) {
    console.error(`Gemini ${response.status}: ${(await response.text()).slice(0, 300)}`);
    return null;
  }
  const data = await response.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof raw !== 'string') return null;
  const parsed = JSON.parse(raw) as { answer?: unknown; actions?: unknown };
  const answer = typeof parsed.answer === 'string' ? parsed.answer.trim() : '';
  if (!answer) return null;
  const actions = Array.isArray(parsed.actions)
    ? [...new Set(parsed.actions.filter((item): item is string => typeof item === 'string' && (actionKinds as readonly string[]).includes(item)))].slice(0, 2)
    : [];
  return { answer, actions };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

function serviceClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Service role klijent nije podešen.');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function callerId(admin: SupabaseClient, request: Request): Promise<string | null> {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error || !data.user ? null : data.user.id;
}
