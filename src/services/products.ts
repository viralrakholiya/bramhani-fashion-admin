import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";
import { sanitizeRichText } from "@/lib/sanitize";
import { slugify } from "@/lib/utils";

export interface ProductListFilters {
  search?: string;
  categoryId?: string;
  status?: "all" | "active" | "inactive" | "new" | "bestseller" | "featured";
  stock?: "all" | "in_stock" | "low_stock" | "out_of_stock";
  page?: number;
  pageSize?: number;
}

export interface ProductListItem {
  id: string;
  title: string;
  slug: string;
  sku: string | null;
  price: number;
  comparePrice: number | null;
  categoryId: string | null;
  categoryName: string | null;
  thumbnail: string | null;
  totalStock: number;
  variantCount: number;
  isNew: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface ProductImageInput {
  id?: string;
  url: string;
  alt?: string | null;
  color?: string | null;
  sortOrder: number;
}

export interface ProductVariantInput {
  id?: string;
  size?: string | null;
  color?: string | null;
  colorHex?: string | null;
  sku?: string | null;
  price?: number | null;
  stock: number;
}

export interface ProductSaveInput {
  title: string;
  slug?: string;
  description?: string | null;
  fabricCare?: string | null;
  categoryId?: string | null;
  price: number;
  comparePrice?: number | null;
  sku?: string | null;
  tags: string[];
  attributes: Record<string, string>;
  isNew: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  isActive: boolean;
  seoTitle?: string | null;
  seoDesc?: string | null;
  collectionIds: string[];
  images: ProductImageInput[];
  variants: ProductVariantInput[];
}

export interface ProductDetail extends ProductSaveInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}

async function ensureUniqueProductSlug(
  baseSlug: string,
  excludeId?: string
): Promise<string> {
  const cleanBase = slugify(baseSlug) || "product";
  let candidate = cleanBase;
  let counter = 2;

  while (true) {
    const existing = await prisma.product.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeId) {
      return candidate;
    }
    candidate = `${cleanBase}-${counter}`;
    counter += 1;
  }
}

async function ensureUniqueProductSku(
  baseSku: string
): Promise<string> {
  let candidate = baseSku;
  let counter = 2;
  while (true) {
    const existing = await prisma.product.findUnique({
      where: { sku: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${baseSku}-${counter}`;
    counter += 1;
  }
}

async function ensureUniqueVariantSku(
  baseSku: string
): Promise<string> {
  let candidate = baseSku;
  let counter = 2;
  while (true) {
    const existing = await prisma.productVariant.findUnique({
      where: { sku: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${baseSku}-${counter}`;
    counter += 1;
  }
}

function buildProductWhere(
  filters: ProductListFilters
): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};

  const q = filters.search?.trim();
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { slug: { contains: q } },
      { sku: { contains: q } },
      {
        variants: {
          some: { sku: { contains: q } },
        },
      },
    ];
  }

  if (filters.categoryId && filters.categoryId !== "all") {
    where.categoryId = filters.categoryId;
  }

  switch (filters.status) {
    case "active":
      where.isActive = true;
      break;
    case "inactive":
      where.isActive = false;
      break;
    case "new":
      where.isNew = true;
      break;
    case "bestseller":
      where.isBestseller = true;
      break;
    case "featured":
      where.isFeatured = true;
      break;
    default:
      break;
  }

  return where;
}

export async function listProducts(filters: ProductListFilters = {}): Promise<{
  items: ProductListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
  const where = buildProductWhere(filters);

  const rows = await prisma.product.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      sku: true,
      price: true,
      comparePrice: true,
      categoryId: true,
      isNew: true,
      isBestseller: true,
      isFeatured: true,
      isActive: true,
      createdAt: true,
      category: { select: { name: true } },
      images: {
        orderBy: { sortOrder: "asc" },
        take: 1,
        select: { url: true },
      },
      variants: {
        select: { stock: true },
      },
    },
  });

  const mapped: ProductListItem[] = rows.map((p) => {
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      sku: p.sku,
      price: Number(p.price),
      comparePrice: p.comparePrice !== null ? Number(p.comparePrice) : null,
      categoryId: p.categoryId,
      categoryName: p.category?.name ?? null,
      thumbnail: p.images[0]?.url ?? null,
      totalStock,
      variantCount: p.variants.length,
      isNew: p.isNew,
      isBestseller: p.isBestseller,
      isFeatured: p.isFeatured,
      isActive: p.isActive,
      createdAt: p.createdAt.toISOString(),
    };
  });

  const stockFiltered = mapped.filter((item) => {
    switch (filters.stock) {
      case "in_stock":
        return item.totalStock > 5;
      case "low_stock":
        return item.totalStock > 0 && item.totalStock <= 5;
      case "out_of_stock":
        return item.totalStock <= 0;
      default:
        return true;
    }
  });

  const total = stockFiltered.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * pageSize;

  return {
    items: stockFiltered.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    pageCount,
  };
}

export async function getProductById(
  id: string
): Promise<ProductDetail | null> {
  const row = await prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { id: "asc" } },
      collections: { select: { collectionId: true } },
    },
  });
  if (!row) return null;

  const rawTags = Array.isArray(row.tags)
    ? row.tags.filter((t): t is string => typeof t === "string")
    : [];

  const rawAttrs =
    row.attributes &&
    typeof row.attributes === "object" &&
    !Array.isArray(row.attributes)
      ? Object.fromEntries(
          Object.entries(row.attributes as Record<string, unknown>).map(
            ([k, v]) => [k, String(v ?? "")]
          )
        )
      : {};

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description ?? "",
    fabricCare: row.fabricCare ?? "",
    categoryId: row.categoryId,
    price: Number(row.price),
    comparePrice: row.comparePrice !== null ? Number(row.comparePrice) : null,
    sku: row.sku,
    tags: rawTags,
    attributes: rawAttrs,
    isNew: row.isNew,
    isBestseller: row.isBestseller,
    isFeatured: row.isFeatured,
    isActive: row.isActive,
    seoTitle: row.seoTitle,
    seoDesc: row.seoDesc,
    collectionIds: row.collections.map((c) => c.collectionId),
    images: row.images.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      color: img.color,
      sortOrder: img.sortOrder,
    })),
    variants: row.variants.map((v) => ({
      id: v.id,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      sku: v.sku,
      price: v.price !== null ? Number(v.price) : null,
      stock: v.stock,
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function validateUniqueVariantSkusInPayload(variants: ProductVariantInput[]) {
  const seen = new Set<string>();
  for (const v of variants) {
    const sku = v.sku?.trim();
    if (!sku) continue;
    const upper = sku.toUpperCase();
    if (seen.has(upper)) {
      throw new Error(`Duplicate variant SKU in form: ${sku}`);
    }
    seen.add(upper);
  }
}

export async function createProduct(input: ProductSaveInput) {
  validateUniqueVariantSkusInPayload(input.variants);

  const slug = await ensureUniqueProductSlug(input.slug || input.title);
  const cleanSku = input.sku?.trim() || null;

  if (cleanSku) {
    const dup = await prisma.product.findUnique({
      where: { sku: cleanSku },
      select: { id: true },
    });
    if (dup) {
      throw new Error(`Product SKU "${cleanSku}" is already in use.`);
    }
  }

  const sanitizedDesc = sanitizeRichText(input.description);
  const cleanTags = Array.from(
    new Set(input.tags.map((t) => t.trim()).filter(Boolean))
  );
  const cleanAttributes = Object.fromEntries(
    Object.entries(input.attributes)
      .map(([k, v]) => [k.trim(), v.trim()] as const)
      .filter(([k, v]) => k.length > 0 && v.length > 0)
  );
  const uniqueCollections = Array.from(new Set(input.collectionIds));

  const created = await prisma.product.create({
    data: {
      title: input.title.trim(),
      slug,
      description: sanitizedDesc,
      fabricCare: input.fabricCare?.trim() || null,
      categoryId: input.categoryId || null,
      price: new Prisma.Decimal(input.price),
      comparePrice:
        input.comparePrice !== null && input.comparePrice !== undefined
          ? new Prisma.Decimal(input.comparePrice)
          : null,
      sku: cleanSku,
      tags: cleanTags,
      attributes: cleanAttributes,
      isNew: input.isNew,
      isBestseller: input.isBestseller,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
      seoTitle: input.seoTitle?.trim() || null,
      seoDesc: input.seoDesc?.trim() || null,
      images:
        input.images.length > 0
          ? {
              create: input.images.map((img, idx) => ({
                url: img.url,
                alt: img.alt?.trim() || null,
                color: img.color?.trim() || null,
                sortOrder: idx,
              })),
            }
          : undefined,
      variants:
        input.variants.length > 0
          ? {
              create: input.variants.map((v) => ({
                size: v.size?.trim() || null,
                color: v.color?.trim() || null,
                colorHex: v.colorHex?.trim() || null,
                sku: v.sku?.trim() || null,
                price:
                  v.price !== null && v.price !== undefined
                    ? new Prisma.Decimal(v.price)
                    : null,
                stock: Math.max(0, Math.floor(v.stock)),
              })),
            }
          : undefined,
      collections:
        uniqueCollections.length > 0
          ? {
              create: uniqueCollections.map((collectionId) => ({
                collectionId,
              })),
            }
          : undefined,
    },
  });

  await revalidateStorefront(["products", "collections"]);
  return created;
}

export async function updateProduct(id: string, input: ProductSaveInput) {
  validateUniqueVariantSkusInPayload(input.variants);

  const slug = await ensureUniqueProductSlug(input.slug || input.title, id);
  const cleanSku = input.sku?.trim() || null;

  if (cleanSku) {
    const dup = await prisma.product.findUnique({
      where: { sku: cleanSku },
      select: { id: true },
    });
    if (dup && dup.id !== id) {
      throw new Error(`Product SKU "${cleanSku}" is already in use.`);
    }
  }

  const sanitizedDesc = sanitizeRichText(input.description);
  const cleanTags = Array.from(
    new Set(input.tags.map((t) => t.trim()).filter(Boolean))
  );
  const cleanAttributes = Object.fromEntries(
    Object.entries(input.attributes)
      .map(([k, v]) => [k.trim(), v.trim()] as const)
      .filter(([k, v]) => k.length > 0 && v.length > 0)
  );
  const uniqueCollections = Array.from(new Set(input.collectionIds));

  const updated = await prisma.$transaction(
    async (tx) => {
      await tx.productImage.deleteMany({ where: { productId: id } });
      await tx.productCollection.deleteMany({ where: { productId: id } });

      const existingVariants = await tx.productVariant.findMany({
        where: { productId: id },
        select: {
          id: true,
          size: true,
          color: true,
          colorHex: true,
          sku: true,
          price: true,
          stock: true,
        },
      });
      const existingMap = new Map(existingVariants.map((v) => [v.id, v]));
      const incomingIds = new Set(
        input.variants
          .map((v) => v.id)
          .filter((vid): vid is string => Boolean(vid))
      );

      const toDeleteIds = existingVariants
        .map((v) => v.id)
        .filter((eid) => !incomingIds.has(eid));

      if (toDeleteIds.length > 0) {
        // Preserve order item history before removing variant rows
        await tx.orderItem.updateMany({
          where: { variantId: { in: toDeleteIds } },
          data: { variantId: null },
        });
        await tx.productVariant.deleteMany({
          where: { id: { in: toDeleteIds } },
        });
      }

      const toCreate: Prisma.ProductVariantCreateManyInput[] = [];

      for (const v of input.variants) {
        const size = v.size?.trim() || null;
        const color = v.color?.trim() || null;
        const colorHex = v.colorHex?.trim() || null;
        const sku = v.sku?.trim() || null;
        const priceNum =
          v.price !== null && v.price !== undefined ? Number(v.price) : null;
        const stock = Math.max(0, Math.floor(v.stock));

        const existing = v.id ? existingMap.get(v.id) : undefined;
        if (existing) {
          const existingPriceNum =
            existing.price !== null ? Number(existing.price) : null;
          const unchanged =
            existing.size === size &&
            existing.color === color &&
            existing.colorHex === colorHex &&
            existing.sku === sku &&
            existingPriceNum === priceNum &&
            existing.stock === stock;

          if (!unchanged) {
            await tx.productVariant.update({
              where: { id: existing.id },
              data: {
                size,
                color,
                colorHex,
                sku,
                price:
                  priceNum !== null ? new Prisma.Decimal(priceNum) : null,
                stock,
              },
            });
          }
        } else {
          toCreate.push({
            productId: id,
            size,
            color,
            colorHex,
            sku,
            price: priceNum !== null ? new Prisma.Decimal(priceNum) : null,
            stock,
          });
        }
      }

      if (toCreate.length > 0) {
        await tx.productVariant.createMany({ data: toCreate });
      }

      return tx.product.update({
        where: { id },
        data: {
          title: input.title.trim(),
          slug,
          description: sanitizedDesc,
          fabricCare: input.fabricCare?.trim() || null,
          categoryId: input.categoryId || null,
          price: new Prisma.Decimal(input.price),
          comparePrice:
            input.comparePrice !== null && input.comparePrice !== undefined
              ? new Prisma.Decimal(input.comparePrice)
              : null,
          sku: cleanSku,
          tags: cleanTags,
          attributes: cleanAttributes,
          isNew: input.isNew,
          isBestseller: input.isBestseller,
          isFeatured: input.isFeatured,
          isActive: input.isActive,
          seoTitle: input.seoTitle?.trim() || null,
          seoDesc: input.seoDesc?.trim() || null,
          images:
            input.images.length > 0
              ? {
                  create: input.images.map((img, idx) => ({
                    url: img.url,
                    alt: img.alt?.trim() || null,
                    color: img.color?.trim() || null,
                    sortOrder: idx,
                  })),
                }
              : undefined,
          collections:
            uniqueCollections.length > 0
              ? {
                  create: uniqueCollections.map((collectionId) => ({
                    collectionId,
                  })),
                }
              : undefined,
        },
      });
    },
    { maxWait: 10000, timeout: 30000 }
  );

  await revalidateStorefront(["products", "collections"]);
  return updated;
}

export async function duplicateProduct(id: string) {
  const source = await prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: true,
      collections: true,
    },
  });

  if (!source) {
    throw new Error("Product not found.");
  }

  const slug = await ensureUniqueProductSlug(`${source.slug}-copy`);
  const sku = source.sku
    ? await ensureUniqueProductSku(`${source.sku}-COPY`)
    : null;

  const variantCreates = [];
  for (const v of source.variants) {
    const vSku = v.sku
      ? await ensureUniqueVariantSku(`${v.sku}-COPY`)
      : null;
    variantCreates.push({
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      sku: vSku,
      price: v.price,
      stock: v.stock,
    });
  }

  const duplicated = await prisma.product.create({
    data: {
      title: `${source.title} (Copy)`,
      slug,
      description: source.description,
      fabricCare: source.fabricCare,
      categoryId: source.categoryId,
      price: source.price,
      comparePrice: source.comparePrice,
      sku,
      tags: source.tags ?? undefined,
      attributes: source.attributes ?? undefined,
      isNew: false,
      isBestseller: false,
      isFeatured: false,
      isActive: false,
      seoTitle: source.seoTitle,
      seoDesc: source.seoDesc,
      images:
        source.images.length > 0
          ? {
              create: source.images.map((img, idx) => ({
                url: img.url,
                alt: img.alt,
                color: img.color,
                sortOrder: idx,
              })),
            }
          : undefined,
      variants:
        variantCreates.length > 0 ? { create: variantCreates } : undefined,
      collections:
        source.collections.length > 0
          ? {
              create: source.collections.map((c) => ({
                collectionId: c.collectionId,
              })),
            }
          : undefined,
    },
  });

  await revalidateStorefront(["products", "collections"]);
  return duplicated;
}

export async function deleteProduct(id: string) {
  await prisma.$transaction(
    async (tx) => {
      const variantRows = await tx.productVariant.findMany({
        where: { productId: id },
        select: { id: true },
      });
      const variantIds = variantRows.map((v) => v.id);
      if (variantIds.length > 0) {
        await tx.orderItem.updateMany({
          where: { variantId: { in: variantIds } },
          data: { variantId: null },
        });
      }
      await tx.product.delete({ where: { id } });
    },
    { maxWait: 10000, timeout: 30000 }
  );

  await revalidateStorefront(["products", "collections"]);
}

export type BulkProductActionType =
  | "activate"
  | "deactivate"
  | "delete"
  | "add_to_collection";

export async function bulkUpdateProducts(
  ids: string[],
  action: BulkProductActionType,
  collectionId?: string
) {
  const uniqueIds = Array.from(new Set(ids)).filter(Boolean);
  if (uniqueIds.length === 0) return;

  if (action === "activate") {
    await prisma.product.updateMany({
      where: { id: { in: uniqueIds } },
      data: { isActive: true },
    });
  } else if (action === "deactivate") {
    await prisma.product.updateMany({
      where: { id: { in: uniqueIds } },
      data: { isActive: false },
    });
  } else if (action === "add_to_collection") {
    if (!collectionId) {
      throw new Error("Please select a collection.");
    }
    await prisma.productCollection.createMany({
      data: uniqueIds.map((productId) => ({ productId, collectionId })),
      skipDuplicates: true,
    });
  } else if (action === "delete") {
    await prisma.$transaction(
      async (tx) => {
        const variantRows = await tx.productVariant.findMany({
          where: { productId: { in: uniqueIds } },
          select: { id: true },
        });
        const variantIds = variantRows.map((v) => v.id);
        if (variantIds.length > 0) {
          await tx.orderItem.updateMany({
            where: { variantId: { in: variantIds } },
            data: { variantId: null },
          });
        }
        await tx.product.deleteMany({
          where: { id: { in: uniqueIds } },
        });
      },
      { maxWait: 10000, timeout: 30000 }
    );
  }

  await revalidateStorefront(["products", "collections"]);
}

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export async function exportProductsCsv(
  filters: ProductListFilters = {}
): Promise<string> {
  const where = buildProductWhere(filters);
  const products = await prisma.product.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { name: true } },
      variants: { select: { stock: true } },
      collections: {
        include: { collection: { select: { name: true } } },
      },
    },
  });

  const filtered = products.filter((p) => {
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    switch (filters.stock) {
      case "in_stock":
        return totalStock > 5;
      case "low_stock":
        return totalStock > 0 && totalStock <= 5;
      case "out_of_stock":
        return totalStock <= 0;
      default:
        return true;
    }
  });

  const headers = [
    "ID",
    "Title",
    "Slug",
    "SKU",
    "Category",
    "Price",
    "Compare Price",
    "Total Stock",
    "Variants",
    "Active",
    "New",
    "Bestseller",
    "Featured",
    "Tags",
    "Attributes",
    "Collections",
    "Created At",
  ];

  const rows = filtered.map((p) => {
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    const tags = Array.isArray(p.tags) ? p.tags.join("; ") : "";
    const attrs =
      p.attributes && typeof p.attributes === "object"
        ? JSON.stringify(p.attributes)
        : "";
    const collections = p.collections
      .map((c) => c.collection.name)
      .join("; ");

    return [
      p.id,
      p.title,
      p.slug,
      p.sku ?? "",
      p.category?.name ?? "",
      Number(p.price).toFixed(2),
      p.comparePrice !== null ? Number(p.comparePrice).toFixed(2) : "",
      totalStock,
      p.variants.length,
      p.isActive ? "Yes" : "No",
      p.isNew ? "Yes" : "No",
      p.isBestseller ? "Yes" : "No",
      p.isFeatured ? "Yes" : "No",
      tags,
      attrs,
      collections,
      p.createdAt.toISOString(),
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
}
