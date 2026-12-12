import { prisma } from "@/lib/prisma";
import { canAccessModule } from "@/lib/permissions";
import type { SessionRole } from "@/lib/session-token";

export interface GlobalSearchResults {
  products: Array<{
    id: string;
    title: string;
    sku: string | null;
    href: string;
  }>;
  orders: Array<{
    id: string;
    orderNumber: string;
    subtitle: string;
    status: string;
    href: string;
  }>;
  customers: Array<{
    id: string;
    name: string;
    subtitle: string;
    href: string;
  }>;
}

export async function runGlobalSearch(
  query: string,
  role: SessionRole
): Promise<GlobalSearchResults> {
  const q = query.trim();
  if (q.length < 2) {
    return { products: [], orders: [], customers: [] };
  }

  const allowProducts = canAccessModule(role, "products");
  const allowOrders = canAccessModule(role, "orders");
  const allowCustomers = canAccessModule(role, "customers");

  const [productsRaw, ordersRaw, customersRaw] = await Promise.all([
    allowProducts
      ? prisma.product.findMany({
          where: {
            OR: [
              { title: { contains: q } },
              { slug: { contains: q } },
              { sku: { contains: q } },
            ],
          },
          orderBy: { updatedAt: "desc" },
          take: 5,
          select: { id: true, title: true, sku: true },
        })
      : Promise.resolve([]),
    allowOrders
      ? prisma.order.findMany({
          where: {
            OR: [
              { orderNumber: { contains: q } },
              { phone: { contains: q } },
              { email: { contains: q } },
              { customer: { name: { contains: q } } },
            ],
          },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            orderNumber: true,
            phone: true,
            status: true,
            customer: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
    allowCustomers
      ? prisma.customer.findMany({
          where: {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
              { phone: { contains: q } },
            ],
          },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { id: true, name: true, email: true, phone: true },
        })
      : Promise.resolve([]),
  ]);

  return {
    products: productsRaw.map((p) => ({
      id: p.id,
      title: p.title,
      sku: p.sku,
      href: `/products/${p.id}/edit`,
    })),
    orders: ordersRaw.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      subtitle: `${o.customer?.name ?? "Customer"} · ${o.phone}`,
      status: o.status,
      href: `/orders/${o.id}`,
    })),
    customers: customersRaw.map((c) => ({
      id: c.id,
      name: c.name,
      subtitle: [c.phone, c.email].filter(Boolean).join(" · ") || "No contact",
      href: `/customers/${c.id}`,
    })),
  };
}
