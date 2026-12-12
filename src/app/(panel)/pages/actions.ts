"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActionPermission } from "@/lib/permissions";
import { booleanFlagSchema, cuidIdSchema } from "@/lib/validation";
import {
  createPage,
  deletePage,
  togglePageActive,
  updatePage,
} from "@/services/pages";

const pageSchema = z.object({
  title: z.string().trim().min(1, "Page title is required").max(160),
  slug: z.string().trim().max(180).optional(),
  h1Tag: z.string().trim().max(160).nullable().optional(),
  content: z.string().min(1, "Page content is required").max(100000),
  seoTitle: z.string().trim().max(200).nullable().optional(),
  seoDesc: z.string().trim().max(400).nullable().optional(),
  isActive: z.boolean().default(true),
});

export async function savePageAction(
  id: string | null,
  input: z.input<typeof pageSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "pages" });
    const parsed = pageSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid page data",
      };
    }

    let record;
    if (id !== null) {
      const parsedId = cuidIdSchema.safeParse(id);
      if (!parsedId.success) {
        return { ok: false, error: "Invalid page ID." };
      }
      record = await updatePage(parsedId.data, parsed.data);
    } else {
      record = await createPage(parsed.data);
    }

    revalidatePath("/pages");
    return { ok: true, id: record.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save page.",
    };
  }
}

export async function togglePageActiveAction(
  id: string,
  isActive: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "pages" });
    const parsedId = cuidIdSchema.safeParse(id);
    const parsedFlag = booleanFlagSchema.safeParse(isActive);
    if (!parsedId.success || !parsedFlag.success) {
      return { ok: false, error: "Invalid page toggle request." };
    }
    await togglePageActive(parsedId.data, parsedFlag.data);
    revalidatePath("/pages");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update page.",
    };
  }
}

export async function deletePageAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "pages" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid page ID." };
    }
    await deletePage(parsedId.data);
    revalidatePath("/pages");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete page.",
    };
  }
}
