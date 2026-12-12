"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireActionPermission } from "@/lib/permissions";
import { changeAdminPassword } from "@/services/auth";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .regex(/[A-Za-z]/, "New password must include at least one letter")
      .regex(/[0-9]/, "New password must include at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const profileNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be 80 characters or fewer"),
});

export async function updatePasswordAction(
  input: z.infer<typeof passwordSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = await requireActionPermission({ module: "profile" });

  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid password details",
    };
  }

  return changeAdminPassword(
    admin.id,
    parsed.data.currentPassword,
    parsed.data.newPassword
  );
}

export async function updateProfileNameAction(
  input: z.infer<typeof profileNameSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = await requireActionPermission({ module: "profile" });

  const parsed = profileNameSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid name",
    };
  }

  const updated = await prisma.admin.update({
    where: { id: admin.id },
    data: { name: parsed.data.name },
    select: { id: true, name: true, email: true, role: true },
  });

  await createAdminSessionCookie(updated);
  revalidatePath("/", "layout");

  return { ok: true };
}
