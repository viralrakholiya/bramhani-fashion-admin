/**
 * Admin Panel Design Tokens
 *
 * Neutral white/grey Polaris-inspired palette with restrained brand accents.
 * Components must reference Tailwind theme tokens mapped to these CSS variables
 * rather than hardcoding hex values.
 */

export type AdminThemeMode = "light" | "dark";

export interface AdminColorTokens {
  bg: string;
  surface: string;
  surfaceMuted: string;
  surfaceHover: string;
  sidebarBg: string;
  sidebarActiveBg: string;
  fg: string;
  fgMuted: string;
  fgSubtle: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryHover: string;
  primaryFg: string;
  primarySoft: string;
  accent: string;
  accentFg: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerHover: string;
  dangerBg: string;
  info: string;
  infoBg: string;
  ring: string;
  overlay: string;
}

export const adminTheme = {
  brand: {
    name: "Storefront Admin",
    shortName: "Admin",
  },
  radius: {
    sm: "0.375rem",
    md: "0.5rem",
    lg: "0.75rem",
    xl: "1rem",
    full: "9999px",
  },
  shadows: {
    sm: "0 1px 2px 0 rgb(0 0 0 / 0.04)",
    md: "0 4px 12px -2px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.04)",
    lg: "0 16px 32px -8px rgb(0 0 0 / 0.14), 0 4px 12px -4px rgb(0 0 0 / 0.06)",
  },
  colors: {
    light: {
      bg: "#f6f6f7",
      surface: "#ffffff",
      surfaceMuted: "#f1f2f4",
      surfaceHover: "#f4f5f7",
      sidebarBg: "#f9fafb",
      sidebarActiveBg: "#eceef2",
      fg: "#1a1c1e",
      fgMuted: "#5c6166",
      fgSubtle: "#8c9196",
      border: "#e3e5e8",
      borderStrong: "#c9cdd2",
      primary: "#18181b",
      primaryHover: "#27272a",
      primaryFg: "#ffffff",
      primarySoft: "#f4f4f5",
      accent: "#9f4a2e",
      accentFg: "#ffffff",
      success: "#166534",
      successBg: "#dcfce7",
      warning: "#92400e",
      warningBg: "#fef3c7",
      danger: "#b91c1c",
      dangerHover: "#991b1b",
      dangerBg: "#fee2e2",
      info: "#1d4ed8",
      infoBg: "#dbeafe",
      ring: "#18181b",
      overlay: "rgb(15 23 42 / 0.45)",
    } satisfies AdminColorTokens,
    dark: {
      bg: "#0f1012",
      surface: "#18191c",
      surfaceMuted: "#222428",
      surfaceHover: "#27292e",
      sidebarBg: "#131417",
      sidebarActiveBg: "#25272c",
      fg: "#f4f4f5",
      fgMuted: "#a1a1aa",
      fgSubtle: "#71717a",
      border: "#2a2c32",
      borderStrong: "#3f424a",
      primary: "#f4f4f5",
      primaryHover: "#e4e4e7",
      primaryFg: "#18181b",
      primarySoft: "#27272a",
      accent: "#d97757",
      accentFg: "#18181b",
      success: "#4ade80",
      successBg: "rgb(22 101 52 / 0.25)",
      warning: "#fbbf24",
      warningBg: "rgb(146 64 14 / 0.25)",
      danger: "#f87171",
      dangerHover: "#ef4444",
      dangerBg: "rgb(153 27 27 / 0.28)",
      info: "#60a5fa",
      infoBg: "rgb(29 78 216 / 0.25)",
      ring: "#e4e4e7",
      overlay: "rgb(0 0 0 / 0.65)",
    } satisfies AdminColorTokens,
  },
} as const;
