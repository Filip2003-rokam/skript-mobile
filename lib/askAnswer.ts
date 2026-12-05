export type AskAction = 'agenda' | 'myDay' | 'people' | 'swap' | 'notes';
export type AskTurn = { role: 'user' | 'model'; text: string; actions?: AskAction[] };

const known: AskAction[] = ['agenda', 'myDay', 'people', 'swap', 'notes'];

// Odgovor funkcije pretvara u poruku. Nepoznati ekrani se odbacuju.
export function toAnswer(row: unknown): AskTurn | null {
  const data = row as { answer?: unknown; actions?: unknown } | null;
  const text = typeof data?.answer === 'string' ? data.answer.trim() : '';
  if (!text) return null;
  const actions = Array.isArray(data?.actions) ? data.actions.filter((item): item is AskAction => known.includes(item as AskAction)) : [];
  return { role: 'model', text, actions: [...new Set(actions)].slice(0, 2) };
}

