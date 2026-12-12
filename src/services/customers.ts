import { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface CustomerListItem {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  createdAt: string;
}

export interface CustomerDetail {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  createdAt: string;
  totalSpent: number;
  ordersCount: number;
  averageOrderValue: number;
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
  orders: Array<{
    id: string;
    orderNumber: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    total: number;
    itemsCount: number;
    createdAt: string;
  }>;
}

export async function listCustomers(params: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  items: CustomerListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
  const q = params.search?.trim();

  const where: Prisma.CustomerWhereInput = q
    ? {
        OR: [
          { name: { contains: q } },
          { email: { contains: q } },
          { phone: { contains: q } },
        ],
      }
    : {};

  const [total, rows] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        orders: {
          orderBy: { createdAt: "desc" },
          select: {
            total: true,
            status: true,
            createdAt: true,
          },
        },
      },
    }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return {
    items: rows.map((c) => {
      const validOrders = c.orders.filter(
        (o) => o.status !== OrderStatus.CANCELLED
      );
      const totalSpent = validOrders.reduce(
        (sum, o) => sum + Number(o.total),
        0
      );
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        ordersCount: c.orders.length,
        totalSpent,
        lastOrderAt: c.orders[0]?.createdAt.toISOString() ?? null,
        createdAt: c.createdAt.toISOString(),
      };
    }),
    total,
    page: Math.min(page, pageCount),
    pageSize,
    pageCount,
  };
}

export async function getCustomerById(
  id: string
): Promise<CustomerDetail | null> {
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      addresses: {
        orderBy: [{ isDefault: "desc" }, { id: "asc" }],
      },
      orders: {
        orderBy: { createdAt: "desc" },
        include: {
          items: { select: { quantity: true } },
        },
      },
    },
  });

  if (!customer) return null;

  const nonCancelled = customer.orders.filter(
    (o) => o.status !== OrderStatus.CANCELLED
  );
  const totalSpent = nonCancelled.reduce((sum, o) => sum + Number(o.total), 0);
  const averageOrderValue =
    nonCancelled.length > 0 ? totalSpent / nonCancelled.length : 0;

  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    createdAt: customer.createdAt.toISOString(),
    totalSpent,
    ordersCount: customer.orders.length,
    averageOrderValue,
    addresses: customer.addresses,
    orders: customer.orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      paymentStatus: o.paymentStatus,
      total: Number(o.total),
      itemsCount: o.items.reduce((sum, item) => sum + item.quantity, 0),
      createdAt: o.createdAt.toISOString(),
    })),
  };
}
