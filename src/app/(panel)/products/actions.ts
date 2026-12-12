"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActionPermission } from "@/lib/permissions";
import {
  importProductsFromCsv,
  type CsvImportResult,
} from "@/services/product-import";
import {
  booleanFlagSchema,
  cuidIdSchema,
  safeImageUrlSchema,
} from "@/lib/validation";
import {
  bulkUpdateProducts,
  createProduct,
  deleteProduct,
  duplicateProduct,
  updateProduct,
  type BulkProductActionType,
} from "@/services/products";

const imageSchema = z.object({
  id: z.string().optional(),
  url: safeImageUrlSchema,
  alt: z.string().trim().max(200).nullable().optional(),
  color: z.string().trim().max(80).nullable().optional(),
  sortOrder: z.number().int().min(0),
});

const variantSchema = z.object({
  id: z.string().optional(),
  size: z.string().trim().max(60).nullable().optional(),
  color: z.string().trim().max(80).nullable().optional(),
  colorHex: z.string().trim().max(20).nullable().optional(),
  sku: z.string().trim().max(80).nullable().optional(),
  price: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0).max(999999),
});

const productSchema = z.object({
  title: z.string().trim().min(1, "Product title is required").max(200),
  slug: z.string().trim().max(220).optional(),
  description: z.string().max(50000).nullable().optional(),
  fabricCare: z.string().max(4000).nullable().optional(),
  categoryId: cuidIdSchema.nullable().optional().or(z.literal("")),
  price: z.coerce.number().min(0, "Price must be 0 or greater").max(9999999),
  comparePrice: z.coerce.number().min(0).max(9999999).nullable().optional(),
  sku: z.string().trim().max(80).nullable().optional(),
  tags: z.array(z.string().trim().max(60)).max(50).default([]),
  attributes: z.record(z.string().trim().max(80), z.string().trim().max(200)).default({}),
  isNew: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  seoTitle: z.string().trim().max(200).nullable().optional(),
  seoDesc: z.string().trim().max(400).nullable().optional(),
  collectionIds: z.array(cuidIdSchema).max(100).default([]),
  images: z.array(imageSchema).max(50).default([]),
  variants: z.array(variantSchema).max(300).default([]),
});

function formatPrismaError(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code?: string }).code;
    if (code === "P2002") {
      return "A product or variant with that slug or SKU already exists.";
    }
  }
  return err instanceof Error ? err.message : "Failed to save product.";
}

export async function saveProductAction(
  id: string | null,
  input: z.input<typeof productSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "products" });
    const parsed = productSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid product data",
      };
    }

    let record;
    if (id !== null) {
      const parsedId = cuidIdSchema.safeParse(id);
      if (!parsedId.success) {
        return { ok: false, error: "Invalid product ID." };
      }
      record = await updateProduct(parsedId.data, parsed.data);
    } else {
      record = await createProduct(parsed.data);
    }

    revalidatePath("/products");
    revalidatePath("/collections");
    revalidatePath("/");
    return { ok: true, id: record.id };
  } catch (err) {
    return { ok: false, error: formatPrismaError(err) };
  }
}

export async function duplicateProductAction(
  id: string
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "products" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid product ID." };
    }
    const created = await duplicateProduct(parsedId.data);
    revalidatePath("/products");
    return { ok: true, id: created.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to duplicate product.",
    };
  }
}

export async function deleteProductAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "products" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid product ID." };
    }
    await deleteProduct(parsedId.data);
    revalidatePath("/products");
    revalidatePath("/collections");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete product.",
    };
  }
}

const bulkProductSchema = z.object({
  ids: z.array(z.string().trim().min(1).max(64)).min(1).max(200),
  action: z.enum(["activate", "deactivate", "delete", "add_to_collection"]),
  collectionId: z.string().trim().max(64).optional(),
});

export async function bulkProductAction(
  ids: string[],
  action: BulkProductActionType,
  collectionId?: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "products" });
    const parsed = bulkProductSchema.safeParse({ ids, action, collectionId });
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid bulk action request.",
      };
    }
    await bulkUpdateProducts(
      parsed.data.ids,
      parsed.data.action,
      parsed.data.collectionId
    );
    revalidatePath("/products");
    revalidatePath("/collections");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Bulk action failed.",
    };
  }
}

export async function importProductsCsvAction(input: {
  csvText: string;
  updateExistingBySku: boolean;
}): Promise<
  { ok: true; result: CsvImportResult } | { ok: false; error: string }
> {
  try {
    await requireActionPermission({ module: "products" });
    if (!input.csvText.trim()) {
      return { ok: false, error: "CSV file is empty." };
    }
    if (input.csvText.length > 5 * 1024 * 1024) {
      return { ok: false, error: "CSV file exceeds 5 MB limit." };
    }

    const result = await importProductsFromCsv(
      input.csvText,
      booleanFlagSchema.parse(Boolean(input.updateExistingBySku))
    );
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true, result };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to import CSV.",
    };
  }
}
