import crypto from "node:crypto";
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

const STOCK_DEDUCTED_STATUSES = new Set<OrderStatus>([
  OrderStatus.CONFIRMED,
  OrderStatus.PACKED,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
]);

export interface ShippingAddressShape {
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderListFilters {
  search?: string;
  status?: OrderStatus | "all";
  paymentStatus?: PaymentStatus | "all";
  paymentMethod?: PaymentMethod | "all";
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface OrderListItem {
  id: string;
  orderNumber: string;
  customerId: string | null;
  customerName: string;
  email: string | null;
  phone: string;
  itemCount: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  trackingId: string | null;
  courier: string | null;
  createdAt: string;
}

export interface OrderDetailItem {
  id: string;
  variantId: string | null;
  productSlug: string | null;
  title: string;
  image: string | null;
  size: string | null;
  color: string | null;
  sku: string | null;
  price: number;
  quantity: number;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  customerId: string | null;
  customerName: string;
  email: string | null;
  phone: string;
  shippingAddr: ShippingAddressShape;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  couponCode: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  paymentRef: string | null;
  trackingId: string | null;
  courier: string | null;
  note: string | null;
  items: OrderDetailItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ManualOrderVariantOption {
  id: string;
  productId: string;
  productTitle: string;
  size: string | null;
  color: string | null;
  sku: string | null;
  price: number;
  stock: number;
  image: string | null;
}

export interface ManualOrderCustomerOption {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  addresses: Array<{
    id: string;
    name: string;
    phone: string;
    line1: string;
    line2: string | null;
    city: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  }>;
}

export interface CreateManualOrderInput {
  customerId?: string | null;
  email?: string | null;
  phone: string;
  shippingAddr: ShippingAddressShape;
  items: Array<{
    variantId?: string | null;
    title: string;
    image?: string | null;
    size?: string | null;
    color?: string | null;
    price: number;
    quantity: number;
  }>;
  couponCode?: string | null;
  discount: number;
  shippingFee: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string | null;
  status: OrderStatus;
  note?: string | null;
}

function parseShippingAddr(raw: unknown, fallbackPhone: string): ShippingAddressShape {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    name: String(obj.name ?? "Customer"),
    phone: String(obj.phone ?? fallbackPhone),
    line1: String(obj.line1 ?? ""),
    line2: obj.line2 ? String(obj.line2) : undefined,
    city: String(obj.city ?? ""),
    state: String(obj.state ?? ""),
    pincode: String(obj.pincode ?? ""),
  };
}

function buildOrderWhere(filters: OrderListFilters): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {};

  const q = filters.search?.trim();
  if (q) {
    where.OR = [
      { orderNumber: { contains: q } },
      { phone: { contains: q } },
      { email: { contains: q } },
      { customer: { name: { contains: q } } },
    ];
  }

  if (filters.status && filters.status !== "all") {
    where.status = filters.status;
  }

  if (filters.paymentStatus && filters.paymentStatus !== "all") {
    where.paymentStatus = filters.paymentStatus;
  }

  if (filters.paymentMethod && filters.paymentMethod !== "all") {
    where.paymentMethod = filters.paymentMethod;
  }

  if (filters.dateFrom || filters.dateTo) {
    const createdAt: Prisma.DateTimeFilter = {};
    if (filters.dateFrom) {
      const from = new Date(`${filters.dateFrom}T00:00:00.000Z`);
      if (!Number.isNaN(from.getTime())) createdAt.gte = from;
    }
    if (filters.dateTo) {
      const to = new Date(`${filters.dateTo}T23:59:59.999Z`);
      if (!Number.isNaN(to.getTime())) createdAt.lte = to;
    }
    if (createdAt.gte || createdAt.lte) {
      where.createdAt = createdAt;
    }
  }

  return where;
}

export async function listOrders(filters: OrderListFilters = {}): Promise<{
  items: OrderListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
  const where = buildOrderWhere(filters);

  const [total, rows] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        orderNumber: true,
        customerId: true,
        email: true,
        phone: true,
        shippingAddr: true,
        total: true,
        status: true,
        paymentStatus: true,
        paymentMethod: true,
        trackingId: true,
        courier: true,
        createdAt: true,
        customer: { select: { name: true } },
        items: { select: { quantity: true } },
      },
    }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return {
    items: rows.map((o) => {
      const addr = parseShippingAddr(o.shippingAddr, o.phone);
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        customerId: o.customerId,
        customerName: o.customer?.name ?? addr.name,
        email: o.email,
        phone: o.phone,
        itemCount: o.items.reduce((sum, item) => sum + item.quantity, 0),
        total: Number(o.total),
        status: o.status,
        paymentStatus: o.paymentStatus,
        paymentMethod: o.paymentMethod,
        trackingId: o.trackingId,
        courier: o.courier,
        createdAt: o.createdAt.toISOString(),
      };
    }),
    total,
    page: Math.min(page, pageCount),
    pageSize,
    pageCount,
  };
}

export async function getOrderById(id: string): Promise<OrderDetail | null> {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: { select: { name: true } },
      coupon: { select: { code: true } },
      items: {
        include: {
          variant: {
            select: {
              sku: true,
              product: { select: { slug: true } },
            },
          },
        },
      },
    },
  });

  if (!order) return null;
  const addr = parseShippingAddr(order.shippingAddr, order.phone);

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    customerName: order.customer?.name ?? addr.name,
    email: order.email,
    phone: order.phone,
    shippingAddr: addr,
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    shippingFee: Number(order.shippingFee),
    total: Number(order.total),
    couponCode: order.coupon?.code ?? null,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    paymentRef: order.paymentRef,
    trackingId: order.trackingId,
    courier: order.courier,
    note: order.note,
    items: order.items.map((item) => ({
      id: item.id,
      variantId: item.variantId,
      productSlug: item.variant?.product?.slug ?? null,
      title: item.title,
      image: item.image,
      size: item.size,
      color: item.color,
      sku: item.variant?.sku ?? null,
      price: Number(item.price),
      quantity: item.quantity,
    })),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

async function deductStockForItems(
  tx: Prisma.TransactionClient,
  items: Array<{ variantId: string | null; title: string; size: string | null; color: string | null; quantity: number }>
) {
  for (const item of items) {
    if (!item.variantId || item.quantity <= 0) continue;
    const res = await tx.productVariant.updateMany({
      where: {
        id: item.variantId,
        stock: { gte: item.quantity },
      },
      data: {
        stock: { decrement: item.quantity },
      },
    });

    if (res.count === 0) {
      const label = [item.size, item.color].filter(Boolean).join(" / ");
      throw new Error(
        `Insufficient stock for "${item.title}"${label ? ` (${label})` : ""}.`
      );
    }
  }
}

async function restoreStockForItems(
  tx: Prisma.TransactionClient,
  items: Array<{ variantId: string | null; quantity: number }>
) {
  for (const item of items) {
    if (!item.variantId || item.quantity <= 0) continue;
    await tx.productVariant.updateMany({
      where: { id: item.variantId },
      data: {
        stock: { increment: item.quantity },
      },
    });
  }
}

/**
 * Updates order status inside a serializable-safe DB transaction, automatically
 * deducting stock when moving into CONFIRMED/active fulfillment and restoring
 * stock when moving to CANCELLED or RETURNED.
 */
export async function updateOrderStatus(id: string, nextStatus: OrderStatus) {
  return prisma.$transaction(
    async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: {
          items: {
            select: {
              variantId: true,
              title: true,
              size: true,
              color: true,
              quantity: true,
            },
          },
        },
      });

      if (!order) {
        throw new Error("Order not found.");
      }

      if (order.status === nextStatus) {
        return {
          order,
          previousStatus: order.status,
          changed: false,
        };
      }

      const wasDeducted = STOCK_DEDUCTED_STATUSES.has(order.status);
      const willBeDeducted = STOCK_DEDUCTED_STATUSES.has(nextStatus);

      if (!wasDeducted && willBeDeducted) {
        await deductStockForItems(tx, order.items);
      } else if (wasDeducted && !willBeDeducted) {
        await restoreStockForItems(tx, order.items);
      }

      const cas = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status: nextStatus },
      });

      if (cas.count === 0) {
        throw new Error(
          "Order status was modified concurrently. Please refresh and try again."
        );
      }

      const updated = await tx.order.findUniqueOrThrow({ where: { id } });

      return {
        order: updated,
        previousStatus: order.status,
        changed: true,
      };
    },
    { maxWait: 10000, timeout: 30000 }
  );
}

export async function updateOrderPayment(
  id: string,
  paymentStatus: PaymentStatus,
  paymentRef?: string | null
) {
  return prisma.order.update({
    where: { id },
    data: {
      paymentStatus,
      ...(paymentRef !== undefined
        ? { paymentRef: paymentRef?.trim() || null }
        : {}),
    },
  });
}

export async function updateOrderTracking(
  id: string,
  trackingId: string | null,
  courier: string | null
) {
  return prisma.order.update({
    where: { id },
    data: {
      trackingId: trackingId?.trim() || null,
      courier: courier?.trim() || null,
    },
  });
}

export async function updateOrderNote(id: string, note: string | null) {
  return prisma.order.update({
    where: { id },
    data: {
      note: note?.trim() || null,
    },
  });
}

export async function getManualOrderFormData(): Promise<{
  variants: ManualOrderVariantOption[];
  customers: ManualOrderCustomerOption[];
}> {
  const [variantsRaw, customersRaw] = await Promise.all([
    prisma.productVariant.findMany({
      orderBy: [{ product: { title: "asc" } }, { size: "asc" }],
      select: {
        id: true,
        productId: true,
        size: true,
        color: true,
        sku: true,
        price: true,
        stock: true,
        product: {
          select: {
            title: true,
            price: true,
            images: {
              orderBy: { sortOrder: "asc" },
              take: 1,
              select: { url: true },
            },
          },
        },
      },
    }),
    prisma.customer.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        addresses: {
          orderBy: { isDefault: "desc" },
        },
      },
    }),
  ]);

  return {
    variants: variantsRaw.map((v) => ({
      id: v.id,
      productId: v.productId,
      productTitle: v.product.title,
      size: v.size,
      color: v.color,
      sku: v.sku,
      price: Number(v.price ?? v.product.price),
      stock: v.stock,
      image: v.product.images[0]?.url ?? null,
    })),
    customers: customersRaw,
  };
}

function generateOrderNumber(): string {
  const d = new Date();
  const y = String(d.getFullYear()).slice(-2);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `ORD-${y}${m}${day}-${rand}`;
}

export async function createManualOrder(input: CreateManualOrderInput) {
  if (input.items.length === 0) {
    throw new Error("Add at least one item to the order.");
  }

  return prisma.$transaction(async (tx) => {
    let couponId: string | null = null;
    let computedDiscount = Math.max(0, input.discount);

    const subtotal = input.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    if (input.couponCode?.trim()) {
      const code = input.couponCode.trim().toUpperCase();
      const coupon = await tx.coupon.findUnique({ where: { code } });
      if (!coupon || !coupon.isActive) {
        throw new Error(`Coupon "${code}" is invalid or inactive.`);
      }
      const now = new Date();
      if (coupon.startsAt && coupon.startsAt > now) {
        throw new Error(`Coupon "${code}" is not active yet.`);
      }
      if (coupon.expiresAt && coupon.expiresAt < now) {
        throw new Error(`Coupon "${code}" has expired.`);
      }
      if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
        throw new Error(`Coupon "${code}" has reached its usage limit.`);
      }
      if (coupon.minOrder !== null && subtotal < Number(coupon.minOrder)) {
        throw new Error(
          `Minimum order of ${Number(coupon.minOrder)} required for "${code}".`
        );
      }

      couponId = coupon.id;
      if (computedDiscount === 0) {
        const val = Number(coupon.value);
        if (coupon.type === "PERCENT") {
          let pctDiscount = (subtotal * val) / 100;
          if (coupon.maxDiscount !== null) {
            pctDiscount = Math.min(pctDiscount, Number(coupon.maxDiscount));
          }
          computedDiscount = Math.min(subtotal, Number(pctDiscount.toFixed(2)));
        } else {
          computedDiscount = Math.min(subtotal, val);
        }
      } else {
        computedDiscount = Math.min(subtotal, computedDiscount);
      }

      const couponUpdate = await tx.coupon.updateMany({
        where: {
          id: coupon.id,
          isActive: true,
          ...(coupon.usageLimit !== null
            ? { usedCount: { lt: coupon.usageLimit } }
            : {}),
        },
        data: { usedCount: { increment: 1 } },
      });
      if (couponUpdate.count === 0) {
        throw new Error(`Coupon "${code}" has reached its usage limit.`);
      }
    }

    const shippingFee = Math.max(0, input.shippingFee);
    const total = Math.max(0, subtotal - computedDiscount + shippingFee);

    let customerId = input.customerId || null;
    const cleanPhone = input.phone.trim();
    const cleanEmail = input.email?.trim().toLowerCase() || null;

    if (!customerId) {
      const existingCustomer = await tx.customer.findFirst({
        where: {
          OR: [
            { phone: cleanPhone },
            ...(cleanEmail ? [{ email: cleanEmail }] : []),
          ],
        },
        select: { id: true },
      });

      if (existingCustomer) {
        customerId = existingCustomer.id;
      } else {
        const createdCustomer = await tx.customer.create({
          data: {
            name: input.shippingAddr.name.trim(),
            phone: cleanPhone,
            email: cleanEmail,
            addresses: {
              create: {
                name: input.shippingAddr.name.trim(),
                phone: input.shippingAddr.phone.trim() || cleanPhone,
                line1: input.shippingAddr.line1.trim(),
                line2: input.shippingAddr.line2?.trim() || null,
                city: input.shippingAddr.city.trim(),
                state: input.shippingAddr.state.trim(),
                pincode: input.shippingAddr.pincode.trim(),
                isDefault: true,
              },
            },
          },
        });
        customerId = createdCustomer.id;
      }
    }

    if (STOCK_DEDUCTED_STATUSES.has(input.status)) {
      await deductStockForItems(
        tx,
        input.items.map((item) => ({
          variantId: item.variantId ?? null,
          title: item.title,
          size: item.size ?? null,
          color: item.color ?? null,
          quantity: item.quantity,
        }))
      );
    }

    const orderNumber = generateOrderNumber();

    return tx.order.create({
      data: {
        orderNumber,
        customerId,
        email: cleanEmail,
        phone: cleanPhone,
        shippingAddr: input.shippingAddr as unknown as Prisma.InputJsonValue,
        subtotal: new Prisma.Decimal(subtotal.toFixed(2)),
        discount: new Prisma.Decimal(computedDiscount.toFixed(2)),
        shippingFee: new Prisma.Decimal(shippingFee.toFixed(2)),
        total: new Prisma.Decimal(total.toFixed(2)),
        couponId,
        status: input.status,
        paymentStatus: input.paymentStatus,
        paymentMethod: input.paymentMethod,
        paymentRef: input.paymentRef?.trim() || null,
        note: input.note?.trim() || null,
        items: {
          create: input.items.map((item) => ({
            variantId: item.variantId || null,
            title: item.title.trim(),
            image: item.image || null,
            size: item.size?.trim() || null,
            color: item.color?.trim() || null,
            price: new Prisma.Decimal(item.price.toFixed(2)),
            quantity: Math.max(1, Math.floor(item.quantity)),
          })),
        },
      },
    });
    },
    { maxWait: 10000, timeout: 30000 }
  );
}

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export async function exportOrdersCsv(
  filters: OrderListFilters = {}
): Promise<string> {
  const where = buildOrderWhere(filters);
  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { name: true } },
      items: { select: { title: true, size: true, color: true, quantity: true } },
    },
  });

  const headers = [
    "Order Number",
    "Date",
    "Customer",
    "Phone",
    "Email",
    "City",
    "State",
    "Pincode",
    "Items",
    "Subtotal",
    "Discount",
    "Shipping Fee",
    "Total",
    "Order Status",
    "Payment Method",
    "Payment Status",
    "Courier",
    "Tracking ID",
  ];

  const rows = orders.map((o) => {
    const addr = parseShippingAddr(o.shippingAddr, o.phone);
    const itemsSummary = o.items
      .map((i) => {
        const variant = [i.size, i.color].filter(Boolean).join("/");
        return `${i.title}${variant ? ` (${variant})` : ""} x${i.quantity}`;
      })
      .join("; ");

    return [
      o.orderNumber,
      o.createdAt.toISOString(),
      o.customer?.name ?? addr.name,
      o.phone,
      o.email ?? "",
      addr.city,
      addr.state,
      addr.pincode,
      itemsSummary,
      Number(o.subtotal).toFixed(2),
      Number(o.discount).toFixed(2),
      Number(o.shippingFee).toFixed(2),
      Number(o.total).toFixed(2),
      o.status,
      o.paymentMethod,
      o.paymentStatus,
      o.courier ?? "",
      o.trackingId ?? "",
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
}
