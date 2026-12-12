import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";
import { sanitizeRichText } from "@/lib/sanitize";
import { slugify } from "@/lib/utils";

export interface StaticPageItem {
  id: string;
  title: string;
  slug: string;
  h1Tag: string | null;
  content: string;
  seoTitle: string | null;
  seoDesc: string | null;
  isActive: boolean;
}

export interface PageSaveInput {
  title: string;
  slug?: string;
  h1Tag?: string | null;
  content: string;
  seoTitle?: string | null;
  seoDesc?: string | null;
  isActive: boolean;
}

async function ensureUniquePageSlug(
  baseSlug: string,
  excludeId?: string
): Promise<string> {
  const cleanBase = slugify(baseSlug) || "page";
  let candidate = cleanBase;
  let counter = 2;

  while (true) {
    const existing = await prisma.page.findUnique({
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

export async function listPages(): Promise<StaticPageItem[]> {
  return prisma.page.findMany({
    orderBy: [{ slug: "asc" }],
  });
}

export async function getPageById(id: string): Promise<StaticPageItem | null> {
  return prisma.page.findUnique({ where: { id } });
}

export async function createPage(input: PageSaveInput) {
  const slug = await ensureUniquePageSlug(input.slug || input.title);
  const sanitized = sanitizeRichText(input.content) ?? "";

  const created = await prisma.page.create({
    data: {
      title: input.title.trim(),
      slug,
      h1Tag: input.h1Tag?.trim() || null,
      content: sanitized,
      seoTitle: input.seoTitle?.trim() || null,
      seoDesc: input.seoDesc?.trim() || null,
      isActive: input.isActive,
    },
  });

  await revalidateStorefront(["pages"], [`/pages/${slug}`]);
  return created;
}

export async function updatePage(id: string, input: PageSaveInput) {
  const slug = await ensureUniquePageSlug(input.slug || input.title, id);
  const sanitized = sanitizeRichText(input.content) ?? "";

  const updated = await prisma.page.update({
    where: { id },
    data: {
      title: input.title.trim(),
      slug,
      h1Tag: input.h1Tag?.trim() || null,
      content: sanitized,
      seoTitle: input.seoTitle?.trim() || null,
      seoDesc: input.seoDesc?.trim() || null,
      isActive: input.isActive,
    },
  });

  await revalidateStorefront(["pages"], [`/pages/${slug}`]);
  return updated;
}

export async function togglePageActive(id: string, isActive: boolean) {
  const updated = await prisma.page.update({
    where: { id },
    data: { isActive },
  });
  await revalidateStorefront(["pages"], [`/pages/${updated.slug}`]);
  return updated;
}

export async function deletePage(id: string) {
  const deleted = await prisma.page.delete({ where: { id } });
  await revalidateStorefront(["pages"], [`/pages/${deleted.slug}`]);
}
