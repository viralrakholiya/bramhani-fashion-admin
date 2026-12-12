import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";
import { slugify } from "@/lib/utils";

export interface CategoryListItem {
  id: string;
  name: string;
  slug: string;
  h1Tag: string | null;
  description: string | null;
  seoTitle: string | null;
  seoDesc: string | null;
  image: string | null;
  parentId: string | null;
  parentName: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
  childrenCount: number;
  depth: number;
}

export interface CategoryInput {
  name: string;
  slug?: string;
  h1Tag?: string | null;
  description?: string | null;
  seoTitle?: string | null;
  seoDesc?: string | null;
  image?: string | null;
  parentId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

async function ensureUniqueCategorySlug(
  baseSlug: string,
  excludeId?: string
): Promise<string> {
  const cleanBase = slugify(baseSlug) || "category";
  let candidate = cleanBase;
  let counter = 2;

  while (true) {
    const existing = await prisma.category.findUnique({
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

export async function listCategories(search?: string): Promise<CategoryListItem[]> {
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      parent: { select: { name: true } },
      _count: { select: { products: true, children: true } },
    },
  });

  const byParent = new Map<string | null, typeof rows>();
  for (const row of rows) {
    const key = row.parentId ?? null;
    const list = byParent.get(key) ?? [];
    list.push(row);
    byParent.set(key, list);
  }

  const ordered: CategoryListItem[] = [];
  const visited = new Set<string>();

  const walk = (parentId: string | null, depth: number) => {
    const children = byParent.get(parentId) ?? [];
    for (const c of children) {
      if (visited.has(c.id)) continue;
      visited.add(c.id);
      ordered.push({
        id: c.id,
        name: c.name,
        slug: c.slug,
        h1Tag: c.h1Tag,
        description: c.description,
        seoTitle: c.seoTitle,
        seoDesc: c.seoDesc,
        image: c.image,
        parentId: c.parentId,
        parentName: c.parent?.name ?? null,
        sortOrder: c.sortOrder,
        isActive: c.isActive,
        productCount: c._count.products,
        childrenCount: c._count.children,
        depth,
      });
      walk(c.id, depth + 1);
    }
  };

  walk(null, 0);

  for (const c of rows) {
    if (!visited.has(c.id)) {
      ordered.push({
        id: c.id,
        name: c.name,
        slug: c.slug,
        h1Tag: c.h1Tag,
        description: c.description,
        seoTitle: c.seoTitle,
        seoDesc: c.seoDesc,
        image: c.image,
        parentId: c.parentId,
        parentName: c.parent?.name ?? null,
        sortOrder: c.sortOrder,
        isActive: c.isActive,
        productCount: c._count.products,
        childrenCount: c._count.children,
        depth: 0,
      });
    }
  }

  const q = search?.trim().toLowerCase();
  if (!q) return ordered;

  return ordered.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.slug.toLowerCase().includes(q) ||
      (item.parentName?.toLowerCase().includes(q) ?? false)
  );
}

async function wouldCreateCycle(
  categoryId: string,
  proposedParentId: string | null
): Promise<boolean> {
  if (!proposedParentId) return false;
  if (proposedParentId === categoryId) return true;

  let currentId: string | null = proposedParentId;
  const seen = new Set<string>([categoryId]);

  while (currentId) {
    if (seen.has(currentId)) return true;
    seen.add(currentId);
    const parentRow: { parentId: string | null } | null =
      await prisma.category.findUnique({
        where: { id: currentId },
        select: { parentId: true },
      });
    currentId = parentRow?.parentId ?? null;
  }

  return false;
}

export async function createCategory(input: CategoryInput) {
  const slug = await ensureUniqueCategorySlug(input.slug || input.name);

  const created = await prisma.category.create({
    data: {
      name: input.name.trim(),
      slug,
      h1Tag: input.h1Tag?.trim() || null,
      description: input.description?.trim() || null,
      seoTitle: input.seoTitle?.trim() || null,
      seoDesc: input.seoDesc?.trim() || null,
      image: input.image?.trim() || null,
      parentId: input.parentId || null,
      sortOrder: input.sortOrder ?? 0,
      isActive: input.isActive ?? true,
    },
  });

  await revalidateStorefront(["categories"], [`/categories/${slug}`]);
  return created;
}

export async function updateCategory(id: string, input: CategoryInput) {
  const parentId = input.parentId || null;
  if (await wouldCreateCycle(id, parentId)) {
    throw new Error("A category cannot be nested inside itself or its child.");
  }

  const slug = await ensureUniqueCategorySlug(input.slug || input.name, id);

  const updated = await prisma.category.update({
    where: { id },
    data: {
      name: input.name.trim(),
      slug,
      h1Tag: input.h1Tag?.trim() || null,
      description: input.description?.trim() || null,
      seoTitle: input.seoTitle?.trim() || null,
      seoDesc: input.seoDesc?.trim() || null,
      image: input.image?.trim() || null,
      parentId,
      sortOrder: input.sortOrder ?? 0,
      isActive: input.isActive ?? true,
    },
  });

  await revalidateStorefront(["categories"], [`/categories/${slug}`]);
  return updated;
}

export async function toggleCategoryActive(id: string, isActive: boolean) {
  const updated = await prisma.category.update({
    where: { id },
    data: { isActive },
  });
  await revalidateStorefront(["categories"]);
  return updated;
}

export async function deleteCategory(id: string) {
  const existing = await prisma.category.findUnique({
    where: { id },
    select: { id: true, parentId: true },
  });
  if (!existing) {
    throw new Error("Category not found.");
  }

  await prisma.$transaction([
    prisma.category.updateMany({
      where: { parentId: id },
      data: { parentId: existing.parentId },
    }),
    prisma.product.updateMany({
      where: { categoryId: id },
      data: { categoryId: null },
    }),
    prisma.category.delete({ where: { id } }),
  ]);

  await revalidateStorefront(["categories", "products"]);
}
