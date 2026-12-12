import { cn } from "@/lib/utils";

export function SeoPreviewCard({
  title,
  fallbackTitle,
  slugPath,
  description,
  fallbackDescription,
}: {
  title?: string | null;
  fallbackTitle: string;
  slugPath: string;
  description?: string | null;
  fallbackDescription?: string | null;
}) {
  const effectiveTitle = (title?.trim() || fallbackTitle || "Page Title").trim();
  const effectiveDesc = (
    description?.trim() ||
    fallbackDescription?.trim() ||
    "Add a concise meta description (140–160 characters) to improve storefront search click-through rates."
  ).trim();

  const titleLen = (title?.trim() || "").length;
  const descLen = (description?.trim() || "").length;

  return (
    <div className="rounded-admin-lg border border-admin-border bg-admin-surface-muted/40 p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-admin-fg-subtle">
          Search Engine Preview
        </span>
        <div className="flex items-center gap-3 text-[11px]">
          <span
            className={cn(
              titleLen > 60 ? "text-admin-warning font-medium" : "text-admin-fg-muted"
            )}
          >
            Title: {titleLen}/60
          </span>
          <span
            className={cn(
              descLen > 160 ? "text-admin-warning font-medium" : "text-admin-fg-muted"
            )}
          >
            Desc: {descLen}/160
          </span>
        </div>
      </div>

      <div className="space-y-0.5">
        <p className="text-sm font-medium text-admin-info truncate">
          {effectiveTitle}
        </p>
        <p className="text-xs text-admin-success truncate">{slugPath}</p>
        <p className="text-xs text-admin-fg-muted line-clamp-2">
          {effectiveDesc}
        </p>
      </div>
    </div>
  );
}
