// Prepisano iz connectlog-5d7cd8eb/src/components/branded/liquid/deriveTheme.ts @ 97217794909b6034167b4c55eff13eb0177bd2d0
// Boja teksta na boji eventa. src/lib/color.ts na webu pretvara hex u HSL i ne računa kontrast.

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.trim().replace(/^#/, "");
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw.slice(0, 6);
  const n = parseInt(full || "7A5CFF", 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function srgbChannel(c: number) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function channelLuminance(r: number, g: number, b: number): number {
  return 0.2126 * srgbChannel(r) + 0.7152 * srgbChannel(g) + 0.0722 * srgbChannel(b);
}

function contrastOnWhite(r: number, g: number, b: number): number {
  const L = channelLuminance(r, g, b);
  return 1.05 / (L + 0.05);
}

/** Dark text on a light brand fill, white text on a dark one. */
export function onAccentColor(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const L = channelLuminance(r, g, b);
  return L > 0.179 ? "#1a1830" : "#ffffff";
}

/**
 * Accent used as text on the light page. A dark brand stays itself.
 * A pale or loud brand is mixed toward the ink until it stays readable.
 */
export function readableBrandInk(accentHex: string, inkHex = "#1a1830"): string {
  const accent = hexToRgb(accentHex);
  const ink = hexToRgb(inkHex);
  if (contrastOnWhite(...accent) >= 4.5) {
    return `#${accent.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  }
  let keep = 0;
  let drop = 1;
  for (let i = 0; i < 14; i++) {
    const mid = (keep + drop) / 2;
    const mixed: [number, number, number] = [
      Math.round(accent[0] * mid + ink[0] * (1 - mid)),
      Math.round(accent[1] * mid + ink[1] * (1 - mid)),
      Math.round(accent[2] * mid + ink[2] * (1 - mid)),
    ];
    if (contrastOnWhite(...mixed) >= 4.5) keep = mid;
    else drop = mid;
  }
  const mixed: [number, number, number] = [
    Math.round(accent[0] * keep + ink[0] * (1 - keep)),
    Math.round(accent[1] * keep + ink[1] * (1 - keep)),
    Math.round(accent[2] * keep + ink[2] * (1 - keep)),
  ];
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export function normalizeHex(hex: string): string | null {
  const raw = hex.trim().replace(/^#/, "");
  if (!/^[\da-fA-F]{3}$|^[\da-fA-F]{6}$/.test(raw)) return null;
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  return `#${full.toLowerCase()}`;
}

/** Blaga podloga od boje eventa, kao --lq-accent-soft na webu. */
export function accentSoftColor(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},0.14)`;
}

export function contrastOnWhiteHex(hex: string): number {
  return contrastOnWhite(...hexToRgb(hex));
}
