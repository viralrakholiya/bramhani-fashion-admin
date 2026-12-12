import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listReviews, type ReviewListFilters } from "@/services/reviews";
import { ReviewsClient } from "./ReviewsClient";

export const metadata: Metadata = {
  title: "Reviews",
};

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    status?: string;
    rating?: string;
    page?: string;
  }>;
}) {
  const access = await requireModulePage("reviews");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Reviews" />;
  }

  const sp = await searchParams;
  const parsedRating = Number(sp.rating);
  const filters: ReviewListFilters = {
    search: sp.search ?? "",
    status: (sp.status as ReviewListFilters["status"]) ?? "all",
    rating:
      parsedRating >= 1 && parsedRating <= 5 ? parsedRating : "all",
    page: Math.max(1, Number(sp.page) || 1),
    pageSize: 20,
  };

  const reviewPage = await listReviews(filters);

  return (
    <ReviewsClient
      items={reviewPage.items}
      total={reviewPage.total}
      page={reviewPage.page}
      pageSize={reviewPage.pageSize}
      pageCount={reviewPage.pageCount}
      filters={filters}
    />
  );
}
