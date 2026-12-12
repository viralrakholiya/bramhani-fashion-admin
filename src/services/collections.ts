import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";
import { slugify } from "@/lib/utils";

export interface CollectionListItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  banner: string | null;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
}

export interface CollectionDetail {
  id: string;
  name: string;
  slug: string;
  h1Tag: string | null;
  description: string | null;
  seoTitle: string | null;
  seoDesc: string | null;
  banner: string | null;
  isActive: boolean;
  sortOrder: number;
  productIds: string[];
}

export interface PickerProduct {
  id: string;
  title: string;
  sku: string | null;
  price: number;
  isActive: boolean;
  thumbnail: string | null;
}

export interface CollectionInput {
  name: string;
  slug?: string;
  h1Tag?: string | null;
  description?: string | null;
  seoTitle?: string | null;
  seoDesc?: string | null;
  banner?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  productIds: string[];
}

async function ensureUniqueCollectionSlug(
  baseSlug: string,
  excludeId?: string
): Promise<string> {
  const cleanBase = slugify(baseSlug) || "collection";
  let candidate = cleanBase;
  let counter = 2;

  while (true) {
    const existing = await prisma.collection.findUnique({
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

export async function listCollections(): Promise<CollectionListItem[]> {
  const rows = await prisma.collection.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { products: true } },
    },
  });

  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    banner: c.banner,
    isActive: c.isActive,
    sortOrder: c.sortOrder,
    productCount: c._count.products,
  }));
}

export async function getCollectionById(
  id: string
): Promise<CollectionDetail | null> {
  const row = await prisma.collection.findUnique({
    where: { id },
    include: {
      products: { select: { productId: true } },
    },
  });
  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    h1Tag: row.h1Tag,
    description: row.description,
    seoTitle: row.seoTitle,
    seoDesc: row.seoDesc,
    banner: row.banner,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    productIds: row.products.map((p) => p.productId),
  };
}

export async function listCatalogProductsForPicker(): Promise<PickerProduct[]> {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      sku: true,
      price: true,
      isActive: true,
      images: {
        orderBy: { sortOrder: "asc" },
        take: 1,
        select: { url: true },
      },
    },
  });

  return products.map((p) => ({
    id: p.id,
    title: p.title,
    sku: p.sku,
    price: Number(p.price),
    isActive: p.isActive,
    thumbnail: p.images[0]?.url ?? null,
  }));
}

export async function createCollection(input: CollectionInput) {
  const slug = await ensureUniqueCollectionSlug(input.slug || input.name);
  const uniqueProductIds = Array.from(new Set(input.productIds));

  const created = await prisma.collection.create({
    data: {
      name: input.name.trim(),
      slug,
      h1Tag: input.h1Tag?.trim() || null,
      description: input.description?.trim() || null,
      seoTitle: input.seoTitle?.trim() || null,
      seoDesc: input.seoDesc?.trim() || null,
      banner: input.banner?.trim() || null,
      isActive: input.isActive ?? true,
      sortOrder: input.sortOrder ?? 0,
      products:
        uniqueProductIds.length > 0
          ? {
              create: uniqueProductIds.map((productId) => ({ productId })),
            }
          : undefined,
    },
  });

  await revalidateStorefront(["collections", "products"], [`/collections/${slug}`]);
  return created;
}

export async function updateCollection(id: string, input: CollectionInput) {
  const slug = await ensureUniqueCollectionSlug(input.slug || input.name, id);
  const uniqueProductIds = Array.from(new Set(input.productIds));

  const updated = await prisma.$transaction(
    async (tx) => {
      await tx.productCollection.deleteMany({
        where: { collectionId: id },
      });

      return tx.collection.update({
        where: { id },
        data: {
          name: input.name.trim(),
          slug,
          h1Tag: input.h1Tag?.trim() || null,
          description: input.description?.trim() || null,
          seoTitle: input.seoTitle?.trim() || null,
          seoDesc: input.seoDesc?.trim() || null,
          banner: input.banner?.trim() || null,
          isActive: input.isActive ?? true,
          sortOrder: input.sortOrder ?? 0,
          products:
            uniqueProductIds.length > 0
              ? {
                  create: uniqueProductIds.map((productId) => ({ productId })),
                }
              : undefined,
        },
      });
    },
    { maxWait: 10000, timeout: 30000 }
  );

  await revalidateStorefront(["collections", "products"], [`/collections/${slug}`]);
  return updated;
}

export async function toggleCollectionActive(id: string, isActive: boolean) {
  const updated = await prisma.collection.update({
    where: { id },
    data: { isActive },
  });
  await revalidateStorefront(["collections"]);
  return updated;
}

export async function deleteCollection(id: string) {
  await prisma.collection.delete({ where: { id } });
  await revalidateStorefront(["collections", "products"]);
}
