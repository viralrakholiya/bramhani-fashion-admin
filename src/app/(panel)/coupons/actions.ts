"use server";

import { revalidatePath } from "next/cache";
import { DiscountType } from "@prisma/client";
import { z } from "zod";
import { requireActionPermission } from "@/lib/permissions";
import { booleanFlagSchema, cuidIdSchema } from "@/lib/validation";
import {
  createCoupon,
  deleteCoupon,
  toggleCouponActive,
  updateCoupon,
} from "@/services/coupons";

const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(2, "Code must be at least 2 characters")
      .max(40, "Code must be 40 characters or fewer")
      .regex(
        /^[A-Z0-9_-]+$/,
        "Code can only contain letters, numbers, hyphens, and underscores"
      ),
    type: z.nativeEnum(DiscountType),
    value: z.coerce.number().positive("Discount value must be greater than 0"),
    minOrder: z.coerce.number().min(0).nullable().optional(),
    maxDiscount: z.coerce.number().min(0).nullable().optional(),
    usageLimit: z.coerce.number().int().min(1).nullable().optional(),
    startsAt: z.string().nullable().optional(),
    expiresAt: z.string().nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.type === DiscountType.PERCENT && data.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Percentage discount cannot exceed 100%",
        path: ["value"],
      });
    }
    if (data.startsAt && data.expiresAt) {
      const start = new Date(data.startsAt);
      const end = new Date(data.expiresAt);
      if (end < start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "End date must be after start date",
          path: ["expiresAt"],
        });
      }
    }
  });

export async function saveCouponAction(
  id: string | null,
  input: z.input<typeof couponSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "coupons" });
    const parsed = couponSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid coupon data",
      };
    }

    if (id !== null) {
      const parsedId = cuidIdSchema.safeParse(id);
      if (!parsedId.success) {
        return { ok: false, error: "Invalid coupon ID." };
      }
      await updateCoupon(parsedId.data, parsed.data);
    } else {
      await createCoupon(parsed.data);
    }

    revalidatePath("/coupons");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save coupon.",
    };
  }
}

export async function toggleCouponActiveAction(
  id: string,
  isActive: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "coupons" });
    const parsedId = cuidIdSchema.safeParse(id);
    const parsedFlag = booleanFlagSchema.safeParse(isActive);
    if (!parsedId.success || !parsedFlag.success) {
      return { ok: false, error: "Invalid coupon toggle request." };
    }
    await toggleCouponActive(parsedId.data, parsedFlag.data);
    revalidatePath("/coupons");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update coupon.",
    };
  }
}

export async function deleteCouponAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "coupons" });
    const parsedId = cuidIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid coupon ID." };
    }
    await deleteCoupon(parsedId.data);
    revalidatePath("/coupons");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete coupon.",
    };
  }
}
