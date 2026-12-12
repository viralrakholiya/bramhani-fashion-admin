import { z } from "zod";

export const cuidIdSchema = z
  .string()
  .trim()
  .min(1, "ID is required")
  .max(64, "ID is too long");

export const idListSchema = z
  .array(cuidIdSchema)
  .min(1, "At least one ID is required")
  .max(200, "Too many items selected");

export const booleanFlagSchema = z.boolean();

function hasControlChars(value: string): boolean {
  return /[\u0000-\u001f\u007f]/.test(value);
}

/**
 * Validates href / navigation link targets so javascript:, vbscript:, and data: URIs are rejected.
 */
export function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (hasControlChars(trimmed) || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return false;
  }
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    return true;
  }
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("mailto:") ||
    lower.startsWith("tel:")
  ) {
    return true;
  }
  return false;
}

/**
 * Validates image / asset URLs to relative paths or http(s) URLs.
 */
export function isSafeImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (hasControlChars(trimmed) || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return false;
  }
  if (trimmed.startsWith("/")) {
    return true;
  }
  const lower = trimmed.toLowerCase();
  return lower.startsWith("http://") || lower.startsWith("https://");
}

export const safeLinkSchema = z
  .string()
  .trim()
  .max(250)
  .refine(isSafeHref, "Enter a safe URL or relative path (/, #, https://...)");

export const optionalSafeLinkSchema = z
  .string()
  .trim()
  .max(250)
  .refine(isSafeHref, "Enter a safe URL or relative path (/, #, https://...)")
  .nullable()
  .optional();

export const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required")
  .max(500)
  .refine(isSafeImageUrl, "Enter a valid image path (/uploads/...) or http(s) URL");

export const optionalSafeImageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeImageUrl, "Enter a valid image path (/uploads/...) or http(s) URL")
  .nullable()
  .optional();
