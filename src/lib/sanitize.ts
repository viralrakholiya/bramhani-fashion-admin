/**
 * Server-side HTML sanitizer for rich-text fields (descriptions, pages).
 * Strips dangerous elements, event handlers, and unsafe URI schemes while
 * preserving clean editorial formatting tags.
 */

const STRIP_BLOCK_TAGS =
  /<(script|style|iframe|object|embed|form|input|button|textarea|select|svg|math|meta|link|base)[^>]*>[\s\S]*?<\/\1>/gi;

const STRIP_SELF_CLOSING_DANGEROUS =
  /<(script|style|iframe|object|embed|form|input|button|textarea|select|svg|math|meta|link|base)[^>]*\/?>/gi;

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
  "hr",
]);

function isSafeHref(href: string): boolean {
  const trimmed = href.trim().toLowerCase();
  if (!trimmed) return false;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:")
  ) {
    return true;
  }
  return false;
}

export function sanitizeRichText(html: string | null | undefined): string | null {
  if (!html) return null;
  const trimmed = html.trim();
  if (!trimmed) return null;

  const withoutDangerousBlocks = trimmed
    .replace(STRIP_BLOCK_TAGS, "")
    .replace(STRIP_SELF_CLOSING_DANGEROUS, "");

  const cleaned = withoutDangerousBlocks.replace(
    /<\/?([a-zA-Z0-9-]+)([^>]*)>/g,
    (fullMatch, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        return "";
      }

      const isClosing = fullMatch.startsWith("</");
      if (isClosing) {
        return `</${tag}>`;
      }

      if (tag === "br" || tag === "hr") {
        return `<${tag} />`;
      }

      if (tag === "a") {
        const hrefMatch = rawAttrs.match(
          /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
        );
        const href = hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? "";
        if (!isSafeHref(href)) {
          return "<a>";
        }
        const safeHref = href.replace(/"/g, "&quot;");
        const isExternal =
          safeHref.startsWith("http://") || safeHref.startsWith("https://");
        return isExternal
          ? `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">`
          : `<a href="${safeHref}">`;
      }

      return `<${tag}>`;
    }
  );

  const plainCheck = cleaned.replace(/<[^>]+>/g, "").trim();
  if (!plainCheck) return null;

  return cleaned;
}
