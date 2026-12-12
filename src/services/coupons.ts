import { DiscountType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface CouponListItem {
  id: string;
  code: string;
  type: DiscountType;
  value: number;
  minOrder: number | null;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  ordersCount: number;
}

export interface CouponSaveInput {
  code: string;
  type: DiscountType;
  value: number;
  minOrder?: number | null;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
}

export async function listCoupons(): Promise<CouponListItem[]> {
  const rows = await prisma.coupon.findMany({
    orderBy: [{ isActive: "desc" }, { code: "asc" }],
    include: {
      _count: { select: { orders: true } },
    },
  });

  return rows.map((c) => ({
    id: c.id,
    code: c.code,
    type: c.type,
    value: Number(c.value),
    minOrder: c.minOrder !== null ? Number(c.minOrder) : null,
    maxDiscount: c.maxDiscount !== null ? Number(c.maxDiscount) : null,
    usageLimit: c.usageLimit,
    usedCount: c.usedCount,
    startsAt: c.startsAt ? c.startsAt.toISOString() : null,
    expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    isActive: c.isActive,
    ordersCount: c._count.orders,
  }));
}

export async function createCoupon(input: CouponSaveInput) {
  const code = input.code.trim().toUpperCase();
  const existing = await prisma.coupon.findUnique({
    where: { code },
    select: { id: true },
  });
  if (existing) {
    throw new Error(`Coupon code "${code}" already exists.`);
  }

  return prisma.coupon.create({
    data: {
      code,
      type: input.type,
      value: new Prisma.Decimal(input.value.toFixed(2)),
      minOrder:
        input.minOrder !== null && input.minOrder !== undefined
          ? new Prisma.Decimal(input.minOrder.toFixed(2))
          : null,
      maxDiscount:
        input.maxDiscount !== null && input.maxDiscount !== undefined
          ? new Prisma.Decimal(input.maxDiscount.toFixed(2))
          : null,
      usageLimit: input.usageLimit ?? null,
      startsAt: input.startsAt ? new Date(input.startsAt) : null,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      isActive: input.isActive,
    },
  });
}

export async function updateCoupon(id: string, input: CouponSaveInput) {
  const code = input.code.trim().toUpperCase();
  const existing = await prisma.coupon.findUnique({
    where: { code },
    select: { id: true },
  });
  if (existing && existing.id !== id) {
    throw new Error(`Coupon code "${code}" is already in use.`);
  }

  return prisma.coupon.update({
    where: { id },
    data: {
      code,
      type: input.type,
      value: new Prisma.Decimal(input.value.toFixed(2)),
      minOrder:
        input.minOrder !== null && input.minOrder !== undefined
          ? new Prisma.Decimal(input.minOrder.toFixed(2))
          : null,
      maxDiscount:
        input.maxDiscount !== null && input.maxDiscount !== undefined
          ? new Prisma.Decimal(input.maxDiscount.toFixed(2))
          : null,
      usageLimit: input.usageLimit ?? null,
      startsAt: input.startsAt ? new Date(input.startsAt) : null,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      isActive: input.isActive,
    },
  });
}

export async function toggleCouponActive(id: string, isActive: boolean) {
  return prisma.coupon.update({
    where: { id },
    data: { isActive },
  });
}

export async function deleteCoupon(id: string) {
  return prisma.$transaction(
    async (tx) => {
      await tx.order.updateMany({
        where: { couponId: id },
        data: { couponId: null },
      });
      await tx.coupon.delete({ where: { id } });
    },
    { maxWait: 10000, timeout: 30000 }
  );
}
