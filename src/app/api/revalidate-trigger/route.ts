import { NextResponse } from "next/server";
import { AdminRole } from "@prisma/client";
import { z } from "zod";
import { AuthorizationError, requireActionPermission } from "@/lib/permissions";
import {
  ALL_REVALIDATE_TAGS,
  revalidateStorefront,
  type RevalidateTag,
} from "@/lib/revalidate";

const triggerSchema = z.object({
  tags: z
    .array(z.enum(ALL_REVALIDATE_TAGS as unknown as [RevalidateTag, ...RevalidateTag[]]))
    .min(1)
    .optional(),
  paths: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(200)
        .refine((p) => p.startsWith("/") && !p.includes(".."), "Paths must start with '/'")
    )
    .max(50)
    .optional(),
});

export async function POST(request: Request) {
  try {
    await requireActionPermission({
      roles: [AdminRole.OWNER, AdminRole.MANAGER],
    });

    const body = await request.json().catch(() => ({}));
    const parsed = triggerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid revalidation payload." },
        { status: 400 }
      );
    }

    const tags = parsed.data.tags ?? [...ALL_REVALIDATE_TAGS];
    const result = await revalidateStorefront(tags, parsed.data.paths ?? []);

    return NextResponse.json({
      triggered: true,
      tags,
      ...result,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.code === "UNAUTHENTICATED" ? 401 : 403 }
      );
    }
    return NextResponse.json(
      { error: "Failed to trigger storefront revalidation." },
      { status: 500 }
    );
  }
}
