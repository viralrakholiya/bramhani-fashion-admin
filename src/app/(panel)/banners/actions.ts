"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActionPermission } from "@/lib/permissions";
import {
  booleanFlagSchema,
  cuidIdSchema,
  optionalSafeImageUrlSchema,
  optionalSafeLinkSchema,
  safeImageUrlSchema,
} from "@/lib/validation";
import { BANNER_PLACEMENTS } from "@/types/storefront";
import {
  createBanner,
  deleteBanner,
  toggleBannerActive,
  updateBanner,
} from "@/services/banners";

const bannerSchema = z.object({
  placement: z.enum(BANNER_PLACEMENTS),
  title: z.string().trim().max(160).nullable().optional(),
  subtitle: z.string().trim().max(300).nullable().optional(),
  image: safeImageUrlSchema,
  mobileImage: optionalSafeImageUrlSchema,
  ctaText: z.string().trim().max(80).nullable().optional(),
  ctaLink: optionalSafeLinkSchema,
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export async function saveBannerAction(
  id: string | null,
  input: z.input<typeof bannerSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "banners" });
    const parsed = bannerSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid banner data",
      };
    }

    if (id !== null) {
      const parsedId = cuidIdSchema.safeParse(id);
      if (!parsedId.success) {
        return { ok: false, error: "Invalid banner ID." };
      }
      await updateBanner(parsedId.data, parsed.data);
    } else {
      await createBanner(parsed.data);
    }

    revalidatePath("/banners");
    revalidatePath("/homepage");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save banner.",
    };
  }
}

export async function toggleBannerActiveAction(
  id: string,
  isActive: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "banners" });
    const parsedId = cuidIdSchema.safeParse(id);
    const parsedFlag = booleanFlagSchema.safeParse(isActive);
    if (!parsedId.success || !parsedFlag.success) {
      return { ok: false, error: "Invalid banner toggle request." };
    }
    await toggleBannerActive(parsedId.data, parsedFlag.data);
    revalidatePath("/banners");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update banner.",
    };
  }
}

export async function deleteBannerAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "banners" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid banner ID." };
    }
    await deleteBanner(parsedId.data);
    revalidatePath("/banners");
    revalidatePath("/homepage");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete banner.",
    };
  }
}
