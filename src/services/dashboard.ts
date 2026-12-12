import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type DashboardRangeDays = 7 | 30 | 90;

export interface DailySalesPoint {
  date: string;
  label: string;
  revenue: number;
  orders: number;
}

export interface OrderStatusCount {
  status: OrderStatus;
  count: number;
}

export interface TopProductSummary {
  key: string;
  productId: string | null;
  title: string;
  revenue: number;
  unitsSold: number;
}

export interface RecentOrderSummary {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface LowStockVariantSummary {
  id: string;
  productId: string;
  productTitle: string;
  size: string | null;
  color: string | null;
  sku: string | null;
  stock: number;
}

export interface DashboardOverview {
  rangeDays: DashboardRangeDays;
  revenueInRange: number;
  ordersInRange: number;
  ordersToday: number;
  customersTotal: number;
  newCustomers30d: number;
  averageOrderValue: number;
  activeProductsCount: number;
  pendingReviewsCount: number;
  subscribersTotal: number;
  newSubscribers30d: number;
  chartData: DailySalesPoint[];
  ordersByStatus: OrderStatusCount[];
  topProducts: TopProductSummary[];
  recentOrders: RecentOrderSummary[];
  lowStockVariants: LowStockVariantSummary[];
}

export async function getDashboardOverview(
  rangeDays: DashboardRangeDays = 30
): Promise<DashboardOverview> {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const rangeStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - (rangeDays - 1)
  );

  const [
    revenueAggRange,
    ordersToday,
    customersTotal,
    newCustomers30d,
    activeProductsCount,
    pendingReviewsCount,
    subscribersTotal,
    newSubscribers30d,
    rangeOrdersRaw,
    statusGroups,
    orderItemsRaw,
    recentOrdersRaw,
    lowStockRaw,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: {
        createdAt: { gte: rangeStart },
        status: { not: OrderStatus.CANCELLED },
      },
      _sum: { total: true },
      _count: { id: true },
    }),
    prisma.order.count({
      where: { createdAt: { gte: startOfToday } },
    }),
    prisma.customer.count(),
    prisma.customer.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.product.count({
      where: { isActive: true },
    }),
    prisma.review.count({
      where: { isApproved: false },
    }),
    prisma.subscriber.count(),
    prisma.subscriber.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.order.findMany({
      where: {
        createdAt: { gte: rangeStart },
        status: { not: OrderStatus.CANCELLED },
      },
      select: { total: true, createdAt: true },
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
    prisma.orderItem.findMany({
      where: {
        order: {
          status: { not: OrderStatus.CANCELLED },
        },
      },
      select: {
        title: true,
        price: true,
        quantity: true,
        variant: {
          select: {
            productId: true,
            product: { select: { title: true } },
          },
        },
      },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        orderNumber: true,
        phone: true,
        total: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        customer: { select: { name: true } },
      },
    }),
    prisma.productVariant.findMany({
      where: { stock: { lte: 5 } },
      orderBy: { stock: "asc" },
      take: 6,
      select: {
        id: true,
        productId: true,
        size: true,
        color: true,
        sku: true,
        stock: true,
        product: { select: { title: true } },
      },
    }),
  ]);

  const revenueInRange = Number(revenueAggRange._sum.total ?? 0);
  const ordersInRange = revenueAggRange._count.id;
  const averageOrderValue =
    ordersInRange > 0 ? revenueInRange / ordersInRange : 0;

  const dailyBuckets = new Map<string, { revenue: number; orders: number }>();
  for (let i = rangeDays - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyBuckets.set(key, { revenue: 0, orders: 0 });
  }

  for (const order of rangeOrdersRaw) {
    const key = order.createdAt.toISOString().slice(0, 10);
    const bucket = dailyBuckets.get(key);
    if (bucket) {
      bucket.revenue += Number(order.total);
      bucket.orders += 1;
    }
  }

  const chartData: DailySalesPoint[] = Array.from(dailyBuckets.entries()).map(
    ([date, val]) => {
      const parsed = new Date(`${date}T00:00:00`);
      return {
        date,
        label: parsed.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        revenue: Number(val.revenue.toFixed(2)),
        orders: val.orders,
      };
    }
  );

  const statusCountMap = new Map<OrderStatus, number>(
    statusGroups.map((g) => [g.status, g._count.id])
  );
  const ordersByStatus: OrderStatusCount[] = Object.values(OrderStatus).map(
    (status) => ({
      status,
      count: statusCountMap.get(status) ?? 0,
    })
  );

  const productAgg = new Map<string, TopProductSummary>();
  for (const item of orderItemsRaw) {
    const productId = item.variant?.productId ?? null;
    const title = item.variant?.product.title ?? item.title;
    const key = productId ?? `custom:${title}`;
    const lineRevenue = Number(item.price) * item.quantity;

    const existing = productAgg.get(key);
    if (existing) {
      existing.revenue += lineRevenue;
      existing.unitsSold += item.quantity;
    } else {
      productAgg.set(key, {
        key,
        productId,
        title,
        revenue: lineRevenue,
        unitsSold: item.quantity,
      });
    }
  }

  const topProducts = Array.from(productAgg.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const recentOrders: RecentOrderSummary[] = recentOrdersRaw.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customer?.name ?? "Guest Customer",
    phone: o.phone,
    total: Number(o.total),
    status: o.status,
    paymentStatus: o.paymentStatus,
    createdAt: o.createdAt.toISOString(),
  }));

  const lowStockVariants: LowStockVariantSummary[] = lowStockRaw.map((v) => ({
    id: v.id,
    productId: v.productId,
    productTitle: v.product.title,
    size: v.size,
    color: v.color,
    sku: v.sku,
    stock: v.stock,
  }));

  return {
    rangeDays,
    revenueInRange,
    ordersInRange,
    ordersToday,
    customersTotal,
    newCustomers30d,
    averageOrderValue,
    activeProductsCount,
    pendingReviewsCount,
    subscribersTotal,
    newSubscribers30d,
    chartData,
    ordersByStatus,
    topProducts,
    recentOrders,
    lowStockVariants,
  };
}
