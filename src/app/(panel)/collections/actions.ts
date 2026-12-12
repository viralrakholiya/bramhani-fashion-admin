"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActionPermission } from "@/lib/permissions";
import {
  booleanFlagSchema,
  cuidIdSchema,
  optionalSafeImageUrlSchema,
} from "@/lib/validation";
import {
  createCollection,
  deleteCollection,
  toggleCollectionActive,
  updateCollection,
} from "@/services/collections";

const collectionSchema = z.object({
  name: z.string().trim().min(1, "Collection name is required").max(120),
  slug: z.string().trim().max(140).optional(),
  h1Tag: z.string().trim().max(160).nullable().optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  seoTitle: z.string().trim().max(200).nullable().optional(),
  seoDesc: z.string().trim().max(400).nullable().optional(),
  banner: optionalSafeImageUrlSchema,
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
  productIds: z.array(cuidIdSchema).max(500).default([]),
});

export async function saveCollectionAction(
  id: string | null,
  input: z.input<typeof collectionSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "collections" });
    const parsed = collectionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid collection data",
      };
    }

    let record;
    if (id !== null) {
      const parsedId = cuidIdSchema.safeParse(id);
      if (!parsedId.success) {
        return { ok: false, error: "Invalid collection ID." };
      }
      record = await updateCollection(parsedId.data, parsed.data);
    } else {
      record = await createCollection(parsed.data);
    }

    revalidatePath("/collections");
    revalidatePath("/products");
    return { ok: true, id: record.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save collection.",
    };
  }
}

export async function toggleCollectionActiveAction(
  id: string,
  isActive: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "collections" });
    const parsedId = cuidIdSchema.safeParse(id);
    const parsedFlag = booleanFlagSchema.safeParse(isActive);
    if (!parsedId.success || !parsedFlag.success) {
      return { ok: false, error: "Invalid collection toggle request." };
    }
    await toggleCollectionActive(parsedId.data, parsedFlag.data);
    revalidatePath("/collections");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update collection.",
    };
  }
}

export async function deleteCollectionAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "collections" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid collection ID." };
    }
    await deleteCollection(parsedId.data);
    revalidatePath("/collections");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete collection.",
    };
  }
}
