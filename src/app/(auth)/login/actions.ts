"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  clearAdminSessionCookie,
  createAdminSessionCookie,
} from "@/lib/auth";
import { getDefaultRouteForRole } from "@/lib/permissions";
import { authenticateAdmin } from "@/services/auth";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  next: z.string().optional(),
});

function sanitizeNextPath(next?: string): string | null {
  if (!next) return null;
  if (
    /[\u0000-\u001f\u007f]/.test(next) ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\") ||
    next.includes("\\") ||
    next.startsWith("/login")
  ) {
    return null;
  }
  return next;
}

export async function loginAction(
  input: z.infer<typeof loginSchema>
): Promise<{ ok: true; redirectTo: string } | { ok: false; error: string }> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid credentials",
    };
  }

  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = hdrs.get("x-real-ip")?.trim();
  const clientIp = forwarded || realIp || "local";
  const rateLimitKey = `${clientIp}:${parsed.data.email.toLowerCase()}`;

  const result = await authenticateAdmin(
    parsed.data.email,
    parsed.data.password,
    rateLimitKey,
    clientIp
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  await createAdminSessionCookie(result.admin);

  const safeNext = sanitizeNextPath(parsed.data.next);
  const redirectTo = safeNext ?? getDefaultRouteForRole(result.admin.role);

  return { ok: true, redirectTo };
}

export async function logoutAction(): Promise<never> {
  await clearAdminSessionCookie();
  redirect("/login");
}
