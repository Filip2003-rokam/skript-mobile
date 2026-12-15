const timeoutMs = 40_000;
const defaultModel = 'gemini-3.6-flash';

export async function geminiJson(prompt: string, schema: Record<string, unknown>): Promise<{ json: Record<string, unknown>; model: string } | null> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) {
    console.error('GEMINI_API_KEY nije podešen.');
    return null;
  }
  const model = Deno.env.get('GEMINI_MODEL')?.trim() || defaultModel;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: schema },
    }),
  });
  if (!response.ok) {
    console.error(`Gemini je vratio ${response.status}`);
    return null;
  }
  const body = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    return parsed && typeof parsed === 'object' ? { json: parsed, model } : null;
  } catch {
    return null;
  }
}

export const sheetSchema = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    overview: { type: 'STRING' },
    topics: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          summary: { type: 'STRING' },
          claims: { type: 'ARRAY', items: { type: 'STRING' } },
          advice: { type: 'ARRAY', items: { type: 'STRING' } },
          examples: { type: 'ARRAY', items: { type: 'STRING' } },
          quotes: { type: 'ARRAY', items: { type: 'OBJECT', properties: { speaker: { type: 'STRING' }, text: { type: 'STRING' } } } },
        },
        required: ['name', 'summary'],
      },
    },
    speakers: { type: 'ARRAY', items: { type: 'OBJECT', properties: { label: { type: 'STRING' }, points: { type: 'ARRAY', items: { type: 'STRING' } } } } },
  },
  required: ['title', 'overview', 'topics'],
};

export const summarySchema = {
  type: 'OBJECT',
  properties: {
    topic_covered: { type: 'BOOLEAN' },
    summary: { type: 'STRING' },
    for_you: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['topic_covered', 'summary', 'for_you'],
};
