// Da li izgovoreno ime liči na kontakt koji već postoji. Čista funkcija, da se može testirati.
export type NamedContact = { id: string; fullName: string; eventId: string | null };

// Mala slova, bez kvačica: „Ilić“ i „Ilic“ su isto, jer Gemini ne piše uvek dijakritike.
export function normalizeName(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((part) => part.length >= 2);
}

// Svaka izgovorena reč mora da postoji u imenu kontakta. Prvo kontakti sa istog eventa, pa oni sa više poklopljenih reči.
export function similarContacts<T extends NamedContact>(spoken: string, contacts: T[], eventId: string | null, limit = 3): T[] {
  const words = normalizeName(spoken);
  if (words.length === 0) return [];
  return contacts
    .map((contact) => ({ contact, parts: normalizeName(contact.fullName) }))
    .filter(({ parts }) => words.every((word) => parts.includes(word)))
    .sort((a, b) => {
      const sameA = a.contact.eventId === eventId ? 1 : 0;
      const sameB = b.contact.eventId === eventId ? 1 : 0;
      return sameB - sameA || a.parts.length - b.parts.length;
    })
    .slice(0, limit)
    .map(({ contact }) => contact);
}
