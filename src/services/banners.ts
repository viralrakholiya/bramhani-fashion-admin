import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";
import type { BannerPlacement } from "@/types/storefront";

export interface BannerItem {
  id: string;
  placement: string;
  title: string | null;
  subtitle: string | null;
  image: string;
  mobileImage: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface BannerSaveInput {
  placement: BannerPlacement;
  title?: string | null;
  subtitle?: string | null;
  image: string;
  mobileImage?: string | null;
  ctaText?: string | null;
  ctaLink?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export async function listBanners(placement?: string): Promise<BannerItem[]> {
  return prisma.banner.findMany({
    where:
      placement && placement !== "all" ? { placement } : undefined,
    orderBy: [{ placement: "asc" }, { sortOrder: "asc" }, { id: "asc" }],
  });
}

export async function createBanner(input: BannerSaveInput) {
  const created = await prisma.banner.create({
    data: {
      placement: input.placement,
      title: input.title?.trim() || null,
      subtitle: input.subtitle?.trim() || null,
      image: input.image.trim(),
      mobileImage: input.mobileImage?.trim() || null,
      ctaText: input.ctaText?.trim() || null,
      ctaLink: input.ctaLink?.trim() || null,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    },
  });
  await revalidateStorefront(["banners", "homepage"]);
  return created;
}

export async function updateBanner(id: string, input: BannerSaveInput) {
  const updated = await prisma.banner.update({
    where: { id },
    data: {
      placement: input.placement,
      title: input.title?.trim() || null,
      subtitle: input.subtitle?.trim() || null,
      image: input.image.trim(),
      mobileImage: input.mobileImage?.trim() || null,
      ctaText: input.ctaText?.trim() || null,
      ctaLink: input.ctaLink?.trim() || null,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    },
  });
  await revalidateStorefront(["banners", "homepage"]);
  return updated;
}

export async function toggleBannerActive(id: string, isActive: boolean) {
  const updated = await prisma.banner.update({
    where: { id },
    data: { isActive },
  });
  await revalidateStorefront(["banners", "homepage"]);
  return updated;
}

export async function deleteBanner(id: string) {
  await prisma.banner.delete({ where: { id } });
  await revalidateStorefront(["banners", "homepage"]);
}
