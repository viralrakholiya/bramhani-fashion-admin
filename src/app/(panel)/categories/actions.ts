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
  createCategory,
  deleteCategory,
  toggleCategoryActive,
  updateCategory,
} from "@/services/categories";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(120),
  slug: z.string().trim().max(140).optional(),
  h1Tag: z.string().trim().max(160).nullable().optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  seoTitle: z.string().trim().max(200).nullable().optional(),
  seoDesc: z.string().trim().max(400).nullable().optional(),
  image: optionalSafeImageUrlSchema,
  parentId: cuidIdSchema.nullable().optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export async function saveCategoryAction(
  id: string | null,
  input: z.input<typeof categorySchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "categories" });
    const parsed = categorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid category data",
      };
    }

    if (id !== null) {
      const parsedId = cuidIdSchema.safeParse(id);
      if (!parsedId.success) {
        return { ok: false, error: "Invalid category ID." };
      }
      await updateCategory(parsedId.data, parsed.data);
    } else {
      await createCategory(parsed.data);
    }

    revalidatePath("/categories");
    revalidatePath("/products");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save category.",
    };
  }
}

export async function toggleCategoryActiveAction(
  id: string,
  isActive: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "categories" });
    const parsedId = cuidIdSchema.safeParse(id);
    const parsedFlag = booleanFlagSchema.safeParse(isActive);
    if (!parsedId.success || !parsedFlag.success) {
      return { ok: false, error: "Invalid category toggle request." };
    }
    await toggleCategoryActive(parsedId.data, parsedFlag.data);
    revalidatePath("/categories");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update category.",
    };
  }
}

export async function deleteCategoryAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "categories" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid category ID." };
    }
    await deleteCategory(parsedId.data);
    revalidatePath("/categories");
    revalidatePath("/products");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete category.",
    };
  }
}
