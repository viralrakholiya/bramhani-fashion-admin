import { prisma } from "@/lib/prisma";

export interface SubscriberItem {
  id: string;
  email: string;
  createdAt: string;
}

export async function listSubscribers(params: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  items: SubscriberItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));
  const q = params.search?.trim();

  const where = q ? { email: { contains: q } } : undefined;

  const [total, rows] = await Promise.all([
    prisma.subscriber.count({ where }),
    prisma.subscriber.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return {
    items: rows.map((s) => ({
      id: s.id,
      email: s.email,
      createdAt: s.createdAt.toISOString(),
    })),
    total,
    page: Math.min(page, pageCount),
    pageSize,
    pageCount,
  };
}

export async function addSubscriber(emailRaw: string) {
  const email = emailRaw.trim().toLowerCase();
  const existing = await prisma.subscriber.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    throw new Error(`"${email}" is already subscribed.`);
  }
  return prisma.subscriber.create({ data: { email } });
}

export async function deleteSubscriber(id: string) {
  await prisma.subscriber.delete({ where: { id } });
}

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export async function exportSubscribersCsv(search?: string): Promise<string> {
  const q = search?.trim();
  const rows = await prisma.subscriber.findMany({
    where: q ? { email: { contains: q } } : undefined,
    orderBy: { createdAt: "desc" },
  });

  const headers = ["ID", "Email", "Subscribed At"];
  const lines = rows.map((r) =>
    [r.id, r.email, r.createdAt.toISOString()].map(escapeCsvCell).join(",")
  );

  return [headers.map(escapeCsvCell).join(","), ...lines].join("\n");
}
