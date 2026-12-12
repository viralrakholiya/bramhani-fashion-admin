import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";
import {
  HOME_SECTION_TYPES,
  getDefaultSectionConfig,
  validateHomeSectionConfig,
  type HomeSectionType,
} from "@/types/storefront";

export interface HomeSectionItem {
  id: string;
  type: HomeSectionType;
  config: Record<string, unknown>;
  sortOrder: number;
  isActive: boolean;
}

export interface HomepageBuilderReferences {
  banners: Array<{
    id: string;
    placement: string;
    title: string | null;
    image: string;
  }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  collections: Array<{ id: string; name: string; slug: string }>;
  products: Array<{ id: string; title: string; slug: string }>;
}

function normalizeSectionType(raw: string): HomeSectionType {
  if ((HOME_SECTION_TYPES as readonly string[]).includes(raw)) {
    return raw as HomeSectionType;
  }
  return "carousel";
}

export async function listHomeSections(): Promise<HomeSectionItem[]> {
  const rows = await prisma.homeSection.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    type: normalizeSectionType(row.type),
    config:
      row.config && typeof row.config === "object" && !Array.isArray(row.config)
        ? (row.config as Record<string, unknown>)
        : {},
    sortOrder: row.sortOrder,
    isActive: row.isActive,
  }));
}

export async function getHomepageBuilderReferences(): Promise<HomepageBuilderReferences> {
  const [banners, categories, collections, products] = await Promise.all([
    prisma.banner.findMany({
      orderBy: [{ placement: "asc" }, { sortOrder: "asc" }],
      select: { id: true, placement: true, title: true, image: true },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    prisma.collection.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      take: 250,
      select: { id: true, title: true, slug: true },
    }),
  ]);

  return { banners, categories, collections, products };
}

export async function createHomeSection(type: HomeSectionType) {
  const count = await prisma.homeSection.count();
  const defaultConfig = getDefaultSectionConfig(type);

  const created = await prisma.homeSection.create({
    data: {
      type,
      config: defaultConfig as Prisma.InputJsonValue,
      sortOrder: count,
      isActive: true,
    },
  });

  await revalidateStorefront(["homepage"]);
  return created;
}

export async function updateHomeSectionConfig(
  id: string,
  type: HomeSectionType,
  rawConfig: Record<string, unknown>
) {
  const validated = validateHomeSectionConfig(type, rawConfig);

  const updated = await prisma.homeSection.update({
    where: { id },
    data: {
      type,
      config: validated as Prisma.InputJsonValue,
    },
  });

  await revalidateStorefront(["homepage"]);
  return updated;
}

export async function toggleHomeSectionActive(id: string, isActive: boolean) {
  const updated = await prisma.homeSection.update({
    where: { id },
    data: { isActive },
  });
  await revalidateStorefront(["homepage"]);
  return updated;
}

export async function reorderHomeSections(orderedIds: string[]) {
  await prisma.$transaction(
    orderedIds.map((id, idx) =>
      prisma.homeSection.update({
        where: { id },
        data: { sortOrder: idx },
      })
    )
  );
  await revalidateStorefront(["homepage"]);
}

export async function deleteHomeSection(id: string) {
  await prisma.homeSection.delete({ where: { id } });
  await revalidateStorefront(["homepage"]);
}
