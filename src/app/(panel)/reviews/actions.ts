"use server";

import { revalidatePath } from "next/cache";
import { requireActionPermission } from "@/lib/permissions";
import { booleanFlagSchema, cuidIdSchema } from "@/lib/validation";
import { deleteReview, setReviewApproval } from "@/services/reviews";

export async function setReviewApprovalAction(
  id: string,
  isApproved: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "reviews" });
    const parsedId = cuidIdSchema.safeParse(id);
    const parsedFlag = booleanFlagSchema.safeParse(isApproved);
    if (!parsedId.success || !parsedFlag.success) {
      return { ok: false, error: "Invalid review approval request." };
    }
    await setReviewApproval(parsedId.data, parsedFlag.data);
    revalidatePath("/reviews");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update review.",
    };
  }
}

export async function deleteReviewAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "reviews" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid review ID." };
    }
    await deleteReview(parsedId.data);
    revalidatePath("/reviews");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete review.",
    };
  }
}
