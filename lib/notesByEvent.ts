// Beleške sa predavanja i beleške o ljudima, grupisane po eventu. Čista funkcija, da se može testirati.
export type NotedContact = { id: string; fullName: string; note: string | null; eventId: string | null; eventName: string | null };
export type NotedSession = { id: string; eventId: string | null; eventName: string | null };

export type NoteGroup<C extends NotedContact, S extends NotedSession> = { key: string; eventName: string | null; sessions: S[]; people: C[] };

// Prvo eventi sa beleškama sa predavanja (redom kojim stižu, najnovija prva), pa ostali po kontaktima.
// Kontakti bez beleške se preskaču, a beleške bez eventa idu na kraj.
export function notesByEvent<C extends NotedContact, S extends NotedSession>(contacts: C[], sessionNotes: S[] = []): NoteGroup<C, S>[] {
  const groups = new Map<string, NoteGroup<C, S>>();
  const groupFor = (eventId: string | null, eventName: string | null) => {
    const key = eventId ?? '';
    const group = groups.get(key) ?? { key, eventName, sessions: [], people: [] };
    if (!group.eventName && eventName) group.eventName = eventName;
    groups.set(key, group);
    return group;
  };
  for (const note of sessionNotes) groupFor(note.eventId, note.eventName).sessions.push(note);
  for (const contact of contacts) {
    if (!contact.note?.trim()) continue;
    groupFor(contact.eventId, contact.eventName).people.push(contact);
  }
  const list = [...groups.values()];
  return [...list.filter((group) => group.key !== ''), ...list.filter((group) => group.key === '')];
}
