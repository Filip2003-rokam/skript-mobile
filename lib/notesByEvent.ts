// Beleške o ljudima, grupisane po eventu. Čista funkcija, da se može testirati.
export type NotedContact = { id: string; fullName: string; note: string | null; eventId: string | null; eventName: string | null };

export type NoteGroup<T extends NotedContact> = { key: string; eventName: string | null; items: T[] };

// Samo kontakti sa beleškom. Grupe idu redom kojim stižu kontakti, a kontakti bez eventa su na kraju.
export function notesByEvent<T extends NotedContact>(contacts: T[]): NoteGroup<T>[] {
  const groups = new Map<string, NoteGroup<T>>();
  for (const contact of contacts) {
    if (!contact.note?.trim()) continue;
    const key = contact.eventId ?? '';
    const group = groups.get(key) ?? { key, eventName: contact.eventName, items: [] };
    group.items.push(contact);
    groups.set(key, group);
  }
  const list = [...groups.values()];
  return [...list.filter((group) => group.key !== ''), ...list.filter((group) => group.key === '')];
}
