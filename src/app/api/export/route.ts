import { NextResponse } from "next/server";
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@prisma/client";
import { z } from "zod";
import { AuthorizationError, requireActionPermission } from "@/lib/permissions";
import { exportOrdersCsv, type OrderListFilters } from "@/services/orders";
import { getProductImportTemplateCsv } from "@/services/product-import";
import { exportProductsCsv, type ProductListFilters } from "@/services/products";
import { exportSubscribersCsv } from "@/services/subscribers";

const exportTypeSchema = z.enum([
  "product-template",
  "products",
  "orders",
  "subscribers",
]);

const productExportQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(64).optional(),
  status: z
    .enum(["all", "active", "inactive", "new", "bestseller", "featured"])
    .default("all"),
  stock: z.enum(["all", "in_stock", "low_stock", "out_of_stock"]).default("all"),
});

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const orderExportQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z
    .union([z.literal("all"), z.nativeEnum(OrderStatus)])
    .default("all"),
  paymentStatus: z
    .union([z.literal("all"), z.nativeEnum(PaymentStatus)])
    .default("all"),
  paymentMethod: z
    .union([z.literal("all"), z.nativeEnum(PaymentMethod)])
    .default("all"),
  dateFrom: z
    .string()
    .trim()
    .regex(isoDateRegex, "Invalid dateFrom format (YYYY-MM-DD)")
    .optional(),
  dateTo: z
    .string()
    .trim()
    .regex(isoDateRegex, "Invalid dateTo format (YYYY-MM-DD)")
    .optional(),
});

const subscriberExportQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsedType = exportTypeSchema.safeParse(
      searchParams.get("type") || "products"
    );
    if (!parsedType.success) {
      return NextResponse.json(
        { error: "Unsupported export type." },
        { status: 400 }
      );
    }

    const type = parsedType.data;
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (type === "product-template") {
      await requireActionPermission({ module: "products" });
      const csv = getProductImportTemplateCsv();
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="product-import-template.csv"',
          "Cache-Control": "no-store",
        },
      });
    }

    if (type === "products") {
      await requireActionPermission({ module: "products" });
      const parsed = productExportQuerySchema.safeParse({
        search: searchParams.get("search") || undefined,
        category: searchParams.get("category") || undefined,
        status: searchParams.get("status") || "all",
        stock: searchParams.get("stock") || "all",
      });
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid product filters." },
          { status: 400 }
        );
      }

      const filters: ProductListFilters = {
        search: parsed.data.search,
        categoryId: parsed.data.category,
        status: parsed.data.status,
        stock: parsed.data.stock,
      };
      const csv = await exportProductsCsv(filters);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="products-${dateStamp}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (type === "orders") {
      await requireActionPermission({ module: "orders" });
      const parsed = orderExportQuerySchema.safeParse({
        search: searchParams.get("search") || undefined,
        status: searchParams.get("status") || "all",
        paymentStatus: searchParams.get("paymentStatus") || "all",
        paymentMethod: searchParams.get("paymentMethod") || "all",
        dateFrom: searchParams.get("dateFrom") || undefined,
        dateTo: searchParams.get("dateTo") || undefined,
      });
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid order filters." },
          { status: 400 }
        );
      }

      const filters: OrderListFilters = {
        search: parsed.data.search,
        status: parsed.data.status,
        paymentStatus: parsed.data.paymentStatus,
        paymentMethod: parsed.data.paymentMethod,
        dateFrom: parsed.data.dateFrom,
        dateTo: parsed.data.dateTo,
      };
      const csv = await exportOrdersCsv(filters);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="orders-${dateStamp}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    await requireActionPermission({ module: "subscribers" });
    const parsedSub = subscriberExportQuerySchema.safeParse({
      search: searchParams.get("search") || undefined,
    });
    if (!parsedSub.success) {
      return NextResponse.json(
        { error: parsedSub.error.issues[0]?.message ?? "Invalid subscriber filter." },
        { status: 400 }
      );
    }

    const csv = await exportSubscribersCsv(parsedSub.data.search);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="subscribers-${dateStamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.code === "UNAUTHENTICATED" ? 401 : 403 }
      );
    }
    console.error("Export failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "Failed to generate export." },
      { status: 500 }
    );
  }
}
