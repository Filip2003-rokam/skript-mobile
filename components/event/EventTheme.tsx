import { createContext, useContext, type ReactNode } from 'react';
import { colors } from '../../constants/theme';
import { accentSoftColor, normalizeHex, onAccentColor, readableBrandInk } from '../../lib/web/color';

// Isto kao resolveGuestThemeVars na webu (components/branded/liquid/deriveTheme.ts):
// accent je boja eventa, eventInk je ta boja kao čitljiv tekst, eventSoft je podloga pločice govornika.
export type EventColors = {
  accent: string;
  onAccent: string;
  accentSoft: string;
  eventInk: string;
  eventSoft: string;
};

const EventThemeContext = createContext<EventColors | null>(null);

/** Boja eventa. Van provajdera (Moj Skript, Podešavanja) nema je, pa ostaje Skript žuta. */
export function useEventTheme(): EventColors | null {
  return useContext(EventThemeContext);
}

function rgba(hex: string, alpha: number): string {
  const raw = hex.replace('#', '');
  const n = parseInt(raw, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export function themeFromPrimary(primary: string | null | undefined): EventColors {
  const own = primary ? normalizeHex(primary) : null;
  if (!own) {
    return { accent: colors.skriptYellow, onAccent: colors.ink, accentSoft: colors.skriptYellowSoft, eventInk: colors.ink, eventSoft: colors.skriptYellowSoft };
  }
  return {
    accent: own,
    onAccent: onAccentColor(own),
    accentSoft: accentSoftColor(own),
    eventInk: readableBrandInk(own, colors.ink),
    eventSoft: rgba(own, 0.12),
  };
}

/** Providna verzija boje, za sjaj u pozadini event režima. */
export function accentAlpha(theme: EventColors, alpha: number): string {
  return theme.accent.startsWith('#') ? rgba(theme.accent, alpha) : theme.accent;
}

export function EventThemeProvider({ theme, children }: { theme: EventColors; children: ReactNode }) {
  return <EventThemeContext.Provider value={theme}>{children}</EventThemeContext.Provider>;
}
