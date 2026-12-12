import { Prisma } from "@prisma/client";
import { z } from "zod";
import { parseCsv } from "@/lib/csv";
import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";
import { sanitizeRichText } from "@/lib/sanitize";
import { slugify } from "@/lib/utils";

export const PRODUCT_IMPORT_TEMPLATE_HEADERS = [
  "title",
  "slug",
  "sku",
  "categorySlug",
  "price",
  "comparePrice",
  "stock",
  "size",
  "color",
  "colorHex",
  "tags",
  "attributes",
  "description",
  "fabricCare",
  "isActive",
  "isNew",
  "isBestseller",
  "isFeatured",
  "seoTitle",
  "seoDesc",
] as const;

export function getProductImportTemplateCsv(): string {
  const header = PRODUCT_IMPORT_TEMPLATE_HEADERS.join(",");
  const sampleRow = [
    '"Sample Classic Product"',
    '"sample-classic-product"',
    '"SAMPLE-PRD-001"',
    '"sample-category"',
    '"2499"',
    '"2999"',
    '"25"',
    '"Standard"',
    '"Ivory"',
    '"#f8f5ef"',
    '"sample; essential"',
    '"{""material"":""Cotton"",""edition"":""Standard""}"',
    '"<p>Sample product description for CSV import.</p>"',
    '"Sample material and care instructions."',
    '"true"',
    '"true"',
    '"false"',
    '"false"',
    '"Sample Classic Product"',
    '"Sample product meta description for CSV import."',
  ].join(",");

  return `${header}\n${sampleRow}\n`;
}

export interface CsvImportRowError {
  row: number;
  sku: string;
  title: string;
  message: string;
}

export interface CsvImportResult {
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  errorCount: number;
  errors: CsvImportRowError[];
}

function parseBool(raw: string | undefined, defaultValue: boolean): boolean {
  if (!raw || !raw.trim()) return defaultValue;
  const v = raw.trim().toLowerCase();
  if (v === "true" || v === "yes" || v === "1") return true;
  if (v === "false" || v === "no" || v === "0") return false;
  throw new Error(`Invalid boolean "${raw}" (use true/false or yes/no)`);
}

function parseAttributes(raw: string | undefined): Record<string, string> {
  if (!raw || !raw.trim()) return {};
  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Attributes JSON must be an object of key/value pairs");
    }
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>)
        .map(([k, v]) => [k.trim(), String(v ?? "").trim()] as const)
        .filter(([k, v]) => k && v)
    );
  }

  // Also support "material:Cotton; edition:Standard" syntax
  const result: Record<string, string> = {};
  for (const part of trimmed.split(";")) {
    const [k, ...rest] = part.split(":");
    const key = k?.trim();
    const val = rest.join(":").trim();
    if (key && val) {
      result[key] = val;
    }
  }
  return result;
}

const rowSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z.string().trim().max(220).optional(),
  sku: z.string().trim().max(80).optional(),
  categorySlug: z.string().trim().optional(),
  price: z.coerce.number().min(0, "Price must be >= 0"),
  comparePrice: z
    .string()
    .trim()
    .optional()
    .transform((v) => {
      if (!v) return null;
      const n = Number(v);
      if (Number.isNaN(n) || n < 0) {
        throw new Error("Compare price must be a non-negative number");
      }
      return n;
    }),
  stock: z.coerce
    .number()
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative")
    .default(0),
  size: z.string().trim().max(60).optional(),
  color: z.string().trim().max(80).optional(),
  colorHex: z.string().trim().max(20).optional(),
  tags: z.string().optional(),
  attributes: z.string().optional(),
  description: z.string().optional(),
  fabricCare: z.string().optional(),
  isActive: z.string().optional(),
  isNew: z.string().optional(),
  isBestseller: z.string().optional(),
  isFeatured: z.string().optional(),
  seoTitle: z.string().trim().max(200).optional(),
  seoDesc: z.string().trim().max(400).optional(),
});

async function ensureUniqueSlug(
  base: string,
  excludeId?: string
): Promise<string> {
  const clean = slugify(base) || "product";
  let candidate = clean;
  let counter = 2;
  while (true) {
    const found = await prisma.product.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!found || found.id === excludeId) return candidate;
    candidate = `${clean}-${counter}`;
    counter += 1;
  }
}

export async function importProductsFromCsv(
  csvText: string,
  updateExistingBySku: boolean
): Promise<CsvImportResult> {
  const matrix = parseCsv(csvText);
  if (matrix.length < 2) {
    throw new Error(
      "CSV must include a header row and at least one product row."
    );
  }

  if (matrix.length - 1 > 2000) {
    throw new Error("CSV exceeds the maximum limit of 2,000 rows per import.");
  }

  const headers = matrix[0].map((h) => h.trim());
  if (!headers.includes("title") || !headers.includes("price")) {
    throw new Error(
      'CSV header must include at least "title" and "price" columns.'
    );
  }

  const categories = await prisma.category.findMany({
    select: { id: true, slug: true, name: true },
  });
  const categoryBySlug = new Map<string, string>();
  for (const c of categories) {
    categoryBySlug.set(c.slug.toLowerCase(), c.id);
    categoryBySlug.set(c.name.toLowerCase(), c.id);
  }

  const errors: CsvImportRowError[] = [];
  let createdCount = 0;
  let updatedCount = 0;

  for (let i = 1; i < matrix.length; i++) {
    const rowNumber = i + 1;
    const cells = matrix[i];
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = cells[idx] ?? "";
    });

    const rawSku = record.sku?.trim() || "";
    const rawTitle = record.title?.trim() || "";

    try {
      const parsed = rowSchema.parse(record);
      const isActive = parseBool(parsed.isActive, true);
      const isNew = parseBool(parsed.isNew, false);
      const isBestseller = parseBool(parsed.isBestseller, false);
      const isFeatured = parseBool(parsed.isFeatured, false);
      const attributes = parseAttributes(parsed.attributes);
      const tags = (parsed.tags ?? "")
        .split(";")
        .map((t) => t.trim())
        .filter(Boolean);

      let categoryId: string | null = null;
      if (parsed.categorySlug) {
        categoryId =
          categoryBySlug.get(parsed.categorySlug.toLowerCase()) ?? null;
        if (!categoryId) {
          throw new Error(
            `Unknown category "${parsed.categorySlug}" (create the category first or leave blank)`
          );
        }
      }

      const cleanSku = parsed.sku || null;
      const existingBySku = cleanSku
        ? await prisma.product.findUnique({
            where: { sku: cleanSku },
            select: { id: true },
          })
        : null;

      if (existingBySku && !updateExistingBySku) {
        throw new Error(
          `Product with SKU "${cleanSku}" already exists (enable "Update existing products by SKU" to overwrite)`
        );
      }

      const sanitizedDesc = sanitizeRichText(parsed.description);

      if (existingBySku && updateExistingBySku) {
        const slug = parsed.slug
          ? await ensureUniqueSlug(parsed.slug, existingBySku.id)
          : undefined;

        await prisma.product.update({
          where: { id: existingBySku.id },
          data: {
            title: parsed.title,
            ...(slug ? { slug } : {}),
            description: sanitizedDesc,
            fabricCare: parsed.fabricCare?.trim() || null,
            categoryId,
            price: new Prisma.Decimal(parsed.price.toFixed(2)),
            comparePrice:
              parsed.comparePrice !== null
                ? new Prisma.Decimal(parsed.comparePrice.toFixed(2))
                : null,
            tags,
            attributes,
            isActive,
            isNew,
            isBestseller,
            isFeatured,
            seoTitle: parsed.seoTitle || null,
            seoDesc: parsed.seoDesc || null,
          },
        });

        if (parsed.stock > 0 || parsed.size || parsed.color) {
          const existingVariants = await prisma.productVariant.findMany({
            where: { productId: existingBySku.id },
            orderBy: { id: "asc" },
            take: 1,
          });
          if (existingVariants.length === 0) {
            await prisma.productVariant.create({
              data: {
                productId: existingBySku.id,
                size: parsed.size || null,
                color: parsed.color || null,
                colorHex: parsed.colorHex || null,
                stock: parsed.stock,
              },
            });
          } else {
            await prisma.productVariant.update({
              where: { id: existingVariants[0].id },
              data: {
                ...(parsed.size ? { size: parsed.size } : {}),
                ...(parsed.color ? { color: parsed.color } : {}),
                ...(parsed.colorHex ? { colorHex: parsed.colorHex } : {}),
                stock: parsed.stock,
              },
            });
          }
        }

        updatedCount += 1;
      } else {
        const slug = await ensureUniqueSlug(parsed.slug || parsed.title);
        await prisma.product.create({
          data: {
            title: parsed.title,
            slug,
            sku: cleanSku,
            description: sanitizedDesc,
            fabricCare: parsed.fabricCare?.trim() || null,
            categoryId,
            price: new Prisma.Decimal(parsed.price.toFixed(2)),
            comparePrice:
              parsed.comparePrice !== null
                ? new Prisma.Decimal(parsed.comparePrice.toFixed(2))
                : null,
            tags,
            attributes,
            isActive,
            isNew,
            isBestseller,
            isFeatured,
            seoTitle: parsed.seoTitle || null,
            seoDesc: parsed.seoDesc || null,
            variants: {
              create: {
                size: parsed.size || null,
                color: parsed.color || null,
                colorHex: parsed.colorHex || null,
                stock: parsed.stock,
              },
            },
          },
        });

        createdCount += 1;
      }
    } catch (err) {
      let message = "Invalid row";
      if (err instanceof z.ZodError) {
        message = err.issues[0]?.message ?? "Validation failed";
      } else if (err instanceof Error) {
        message = err.message;
      }
      errors.push({
        row: rowNumber,
        sku: rawSku,
        title: rawTitle,
        message,
      });
    }
  }

  if (createdCount > 0 || updatedCount > 0) {
    await revalidateStorefront(["products", "collections"]);
  }

  return {
    totalRows: matrix.length - 1,
    createdCount,
    updatedCount,
    errorCount: errors.length,
    errors,
  };
}
