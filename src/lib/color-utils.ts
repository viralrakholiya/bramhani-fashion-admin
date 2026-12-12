/**
 * Color math & WCAG 2.1 contrast helpers for the storefront theme live preview.
 */

export function normalizeHex(raw: string): string | null {
  const clean = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      "#" +
      clean
        .split("")
        .map((c) => c + c)
        .join("")
        .toLowerCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean.toLowerCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] | null {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  return [r, g, b];
}

function channelLuminance(c: number): number {
  const srgb = c / 255;
  return srgb <= 0.03928
    ? srgb / 12.92
    : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  return (
    0.2126 * channelLuminance(rgb[0]) +
    0.7152 * channelLuminance(rgb[1]) +
    0.0722 * channelLuminance(rgb[2])
  );
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Picks white or dark charcoal foreground for maximum WCAG contrast against bgHex.
 */
export function suggestForegroundHex(bgHex: string): string {
  const whiteContrast = getContrastRatio(bgHex, "#ffffff");
  const darkContrast = getContrastRatio(bgHex, "#181615");
  return whiteContrast >= darkContrast ? "#ffffff" : "#181615";
}

/**
 * Suggests a hover shade: darkens light/medium colors by ~18%, lightens very dark colors.
 */
export function suggestHoverHex(baseHex: string): string {
  const rgb = hexToRgb(baseHex);
  if (!rgb) return baseHex;
  const lum = getRelativeLuminance(baseHex);
  const adjust = lum < 0.08 ? 1.25 : 0.8;

  const next = rgb.map((ch) => {
    if (lum < 0.08) {
      return Math.min(255, Math.round(ch + (255 - ch) * 0.16));
    }
    return Math.max(0, Math.round(ch * adjust));
  });

  return (
    "#" +
    next
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
      .toLowerCase()
  );
}
