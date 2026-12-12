import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";

export interface ReviewListFilters {
  search?: string;
  status?: "all" | "pending" | "approved";
  rating?: number | "all";
  page?: number;
  pageSize?: number;
}

export interface ReviewListItem {
  id: string;
  productId: string;
  productTitle: string;
  productImage: string | null;
  customerId: string | null;
  name: string;
  rating: number;
  title: string | null;
  body: string | null;
  isApproved: boolean;
  createdAt: string;
}

export async function listReviews(filters: ReviewListFilters = {}): Promise<{
  items: ReviewListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
  const where: Prisma.ReviewWhereInput = {};

  const q = filters.search?.trim();
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { title: { contains: q } },
      { body: { contains: q } },
      { product: { title: { contains: q } } },
    ];
  }

  if (filters.status === "pending") {
    where.isApproved = false;
  } else if (filters.status === "approved") {
    where.isApproved = true;
  }

  if (filters.rating && filters.rating !== "all") {
    where.rating = filters.rating;
  }

  const [total, rows] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      orderBy: [{ isApproved: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        product: {
          select: {
            title: true,
            images: {
              orderBy: { sortOrder: "asc" },
              take: 1,
              select: { url: true },
            },
          },
        },
      },
    }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return {
    items: rows.map((r) => ({
      id: r.id,
      productId: r.productId,
      productTitle: r.product.title,
      productImage: r.product.images[0]?.url ?? null,
      customerId: r.customerId,
      name: r.name,
      rating: r.rating,
      title: r.title,
      body: r.body,
      isApproved: r.isApproved,
      createdAt: r.createdAt.toISOString(),
    })),
    total,
    page: Math.min(page, pageCount),
    pageSize,
    pageCount,
  };
}

export async function setReviewApproval(id: string, isApproved: boolean) {
  const updated = await prisma.review.update({
    where: { id },
    data: { isApproved },
  });
  await revalidateStorefront(["products"]);
  return updated;
}

export async function deleteReview(id: string) {
  await prisma.review.delete({ where: { id } });
  await revalidateStorefront(["products"]);
}
