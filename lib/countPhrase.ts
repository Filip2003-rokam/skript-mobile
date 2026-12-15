type Forms = { one: string; few: string; many: string };

/** „1 beleška“, „3 beleške“, „5 beleški“. Engleski koristi one i many. */
export function countPhrase(count: number, forms: Forms, language: 'sr' | 'en'): string {
  if (language === 'en') return `${count} ${count === 1 ? forms.one : forms.many}`;
  const mod10 = count % 10;
  const mod100 = count % 100;
  const word = mod10 === 1 && mod100 !== 11
    ? forms.one
    : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
      ? forms.few
      : forms.many;
  return `${count} ${word}`;
}
