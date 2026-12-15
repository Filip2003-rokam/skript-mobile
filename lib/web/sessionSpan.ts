// Agenda prikazuje samo dane 1..events.days. Dan van tog opsega nije deo eventa.

export function sessionInSpan(day: number | null | undefined, days: number | null | undefined): boolean {
  const span = days != null && days > 0 ? days : 1;
  const value = day ?? 1;
  return value >= 1 && value <= span;
}
