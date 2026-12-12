export type RevalidateTag =
  | "products"
  | "categories"
  | "collections"
  | "banners"
  | "menus"
  | "homepage"
  | "pages"
  | "testimonials"
  | "settings";

export const ALL_REVALIDATE_TAGS: readonly RevalidateTag[] = [
  "products",
  "categories",
  "collections",
  "banners",
  "menus",
  "homepage",
  "pages",
  "testimonials",
  "settings",
];

const DEFAULT_PATHS_BY_TAG: Record<RevalidateTag, string[]> = {
  products: ["/", "/collections/all"],
  categories: ["/", "/collections/all"],
  collections: ["/", "/collections/all"],
  banners: ["/"],
  menus: ["/"],
  homepage: ["/"],
  pages: ["/"],
  testimonials: ["/"],
  settings: ["/"],
};

/**
 * Triggers storefront cache invalidation via POST `${STORE_URL}/api/revalidate`.
 * Sends `x-revalidate-secret` header and `{ tags, paths }` JSON body.
 * Fails quietly with a warning log if the storefront is unconfigured or offline.
 */
export async function revalidateStorefront(
  tags: RevalidateTag[],
  extraPaths: string[] = []
): Promise<{ ok: boolean; skipped?: boolean; status?: number }> {
  const storeUrl = process.env.STORE_URL?.trim().replace(/\/+$/, "");
  const secret = process.env.REVALIDATE_SECRET?.trim();

  if (!storeUrl || !secret) {
    console.warn(
      "[revalidate] STORE_URL or REVALIDATE_SECRET is not set; skipping storefront revalidation."
    );
    return { ok: false, skipped: true };
  }

  const paths = Array.from(
    new Set([
      ...tags.flatMap((tag) => DEFAULT_PATHS_BY_TAG[tag] ?? []),
      ...extraPaths.filter(Boolean),
    ])
  );

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(`${storeUrl}/api/revalidate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-revalidate-secret": secret,
      },
      body: JSON.stringify({ tags, paths }),
      signal: controller.signal,
    });

    clearTimeout(timer);
    if (!res.ok) {
      console.warn(
        `[revalidate] Storefront responded with HTTP ${res.status} for tags [${tags.join(", ")}].`
      );
    }
    return { ok: res.ok, status: res.status };
  } catch (err) {
    console.warn(
      `[revalidate] Storefront unreachable at ${storeUrl} (${
        err instanceof Error ? err.message : "request failed"
      }).`
    );
    return { ok: false };
  }
}
