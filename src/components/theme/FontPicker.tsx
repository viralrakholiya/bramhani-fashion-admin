"use client";

import { Select } from "@/components/ui";

export const GOOGLE_HEADING_FONTS = [
  "Cormorant Garamond",
  "Playfair Display",
  "DM Serif Display",
  "Fraunces",
  "Lora",
  "Libre Baskerville",
  "Plus Jakarta Sans",
  "Inter",
  "Montserrat",
  "Outfit",
  "Syne",
] as const;

export const GOOGLE_BODY_FONTS = [
  "Plus Jakarta Sans",
  "Inter",
  "DM Sans",
  "Manrope",
  "Work Sans",
  "Nunito Sans",
  "Poppins",
  "Lato",
  "Source Sans 3",
] as const;

export function FontPicker({
  label,
  value,
  onChange,
  variant,
}: {
  label: string;
  value: string;
  onChange: (font: string) => void;
  variant: "heading" | "body";
}) {
  const list =
    variant === "heading" ? GOOGLE_HEADING_FONTS : GOOGLE_BODY_FONTS;

  const options = list.includes(value as never)
    ? list.map((f) => ({ label: f, value: f }))
    : [{ label: value, value }, ...list.map((f) => ({ label: f, value: f }))];

  return (
    <Select
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={options}
      hint="Loaded via Google Fonts on the storefront."
    />
  );
}
