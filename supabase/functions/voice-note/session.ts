import { clip, geminiError, writeIn, type Lang } from './gemini.ts';

const geminiTimeoutMs = 40_000;
const defaultModel = 'gemini-3.6-flash';

export type SessionNote = { summary: string; takeaways: string[]; transcript: string };

// Beleška sa predavanja: učesnik kaže šta mu je bilo bitno, model to sredi. Samo ono što je izgovoreno,
// jer telefon nema transkript sale i ne sme da izmišlja šta je govornik rekao.
export async function sessionNoteFromAudio(audio: string, mime: string, title: string, lang: Lang): Promise<SessionNote | null> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) {
    console.error('GEMINI_API_KEY nije podešen.');
    throw new Error('Beleška nije obrađena. Pokušaj ponovo.');
  }
  const model = Deno.env.get('GEMINI_MODEL')?.trim() || defaultModel;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    signal: AbortSignal.timeout(geminiTimeoutMs),
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: sessionPrompt(title, lang) }, { inlineData: { mimeType: mime, data: audio } }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            transcript: { type: 'STRING' },
            summary: { type: 'STRING' },
            takeaways: { type: 'ARRAY', items: { type: 'STRING' } },
          },
          required: ['transcript', 'summary', 'takeaways'],
        },
      },
    }),
  });
  if (!response.ok) {
    console.error(`Gemini je vratio ${response.status}: ${await geminiError(response, key)}`);
    throw new Error('Beleška nije obrađena. Pokušaj ponovo.');
  }
  const payload = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const raw = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
  return parseSessionNote(raw);
}

function sessionPrompt(title: string, lang: Lang): string {
  return [
    `Čuješ glasovnu belešku učesnika konferencije o predavanju „${title || 'bez naslova'}“. ${writeIn(lang)}`,
    'Vrati samo ono što je učesnik izgovorio. Ne dodaj šta je govornik možda rekao, brojke ni imena kojih nema u snimku.',
    'transcript: šta je izgovoreno, očišćeno od poštapalica.',
    'summary: jedna ili dve rečenice, šta je učesniku bilo bitno.',
    'takeaways: do tri kratke stavke koje učesnik želi da zapamti ili uradi. Manje ako ih nema.',
    'Ako se ništa razumljivo ne čuje, summary je prazan string.',
  ].join('\n');
}

export function parseSessionNote(raw: string): SessionNote | null {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    const row = JSON.parse(trimmed) as { transcript?: unknown; summary?: unknown; takeaways?: unknown };
    const summary = clip(row.summary, 600);
    if (!summary) return null;
    const takeaways = Array.isArray(row.takeaways) ? row.takeaways.map((item) => clip(item, 300)).filter(Boolean).slice(0, 3) : [];
    return { summary, takeaways, transcript: clip(row.transcript, 4000) };
  } catch {
    return null;
  }
}
