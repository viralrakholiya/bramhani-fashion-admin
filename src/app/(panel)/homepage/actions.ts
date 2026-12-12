"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActionPermission } from "@/lib/permissions";
import {
  booleanFlagSchema,
  cuidIdSchema,
  idListSchema,
} from "@/lib/validation";
import { HOME_SECTION_TYPES } from "@/types/storefront";
import {
  createHomeSection,
  deleteHomeSection,
  reorderHomeSections,
  toggleHomeSectionActive,
  updateHomeSectionConfig,
} from "@/services/homepage";

const sectionTypeSchema = z.enum(HOME_SECTION_TYPES);

export async function addHomeSectionAction(
  rawType: string
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "homepage" });
    const parsed = sectionTypeSchema.safeParse(rawType);
    if (!parsed.success) {
      return { ok: false, error: "Invalid section type." };
    }

    const created = await createHomeSection(parsed.data);
    revalidatePath("/homepage");
    return { ok: true, id: created.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to add section.",
    };
  }
}

export async function saveHomeSectionConfigAction(
  id: string,
  rawType: string,
  config: Record<string, unknown>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "homepage" });
    const parsedId = cuidIdSchema.safeParse(id);
    const parsedType = sectionTypeSchema.safeParse(rawType);
    if (!parsedId.success || !parsedType.success) {
      return { ok: false, error: "Invalid section update request." };
    }

    await updateHomeSectionConfig(parsedId.data, parsedType.data, config);
    revalidatePath("/homepage");
    return { ok: true };
  } catch (err) {
    if (err instanceof z.ZodError) {
      return {
        ok: false,
        error: err.issues[0]?.message ?? "Invalid section configuration.",
      };
    }
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to save section configuration.",
    };
  }
}

export async function toggleHomeSectionAction(
  id: string,
  isActive: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "homepage" });
    const parsedId = cuidIdSchema.safeParse(id);
    const parsedFlag = booleanFlagSchema.safeParse(isActive);
    if (!parsedId.success || !parsedFlag.success) {
      return { ok: false, error: "Invalid section toggle request." };
    }
    await toggleHomeSectionActive(parsedId.data, parsedFlag.data);
    revalidatePath("/homepage");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to toggle section.",
    };
  }
}

export async function reorderHomeSectionsAction(
  orderedIds: string[]
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "homepage" });
    const parsedIds = idListSchema.safeParse(orderedIds);
    if (!parsedIds.success) {
      return { ok: false, error: "Invalid section reorder payload." };
    }
    await reorderHomeSections(parsedIds.data);
    revalidatePath("/homepage");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to reorder sections.",
    };
  }
}

export async function deleteHomeSectionAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "homepage" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid section ID." };
    }
    await deleteHomeSection(parsedId.data);
    revalidatePath("/homepage");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete section.",
    };
  }
}
