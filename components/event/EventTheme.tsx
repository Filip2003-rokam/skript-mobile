import { createContext, useContext, type ReactNode } from 'react';
import { colors } from '../../constants/theme';
import { accentSoftColor, normalizeHex, onAccentColor } from '../../lib/web/color';

export type EventColors = {
  accent: string;
  onAccent: string;
  accentSoft: string;
};

const EventThemeContext = createContext<EventColors | null>(null);

/** Boja eventa. Van provajdera (Moj Skript, Podešavanja) nema je, pa ostaje Skript žuta. */
export function useEventTheme(): EventColors | null {
  return useContext(EventThemeContext);
}

export function themeFromPrimary(primary: string | null | undefined): EventColors {
  const accent = (primary && normalizeHex(primary)) || colors.skriptYellow;
  const own = Boolean(primary && normalizeHex(primary));
  return {
    accent,
    onAccent: own ? onAccentColor(accent) : colors.ink,
    accentSoft: own ? accentSoftColor(accent) : colors.skriptYellowSoft,
  };
}

export function EventThemeProvider({ theme, children }: { theme: EventColors; children: ReactNode }) {
  return <EventThemeContext.Provider value={theme}>{children}</EventThemeContext.Provider>;
}
