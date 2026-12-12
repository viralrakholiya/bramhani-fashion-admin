import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword, type SessionAdmin } from "@/lib/auth";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from "@/lib/rate-limit";

export type LoginResult =
  | { ok: true; admin: SessionAdmin }
  | { ok: false; error: string; retryAfterSeconds?: number };

export async function authenticateAdmin(
  rawEmail: string,
  password: string,
  rateLimitKey: string,
  clientIp?: string
): Promise<LoginResult> {
  const email = rawEmail.trim().toLowerCase();
  const sepIdx = rateLimitKey.lastIndexOf(":");
  const resolvedIp =
    clientIp?.trim() ||
    (sepIdx > 0 ? rateLimitKey.slice(0, sepIdx) : "local");
  const ipOnlyKey = `ip:${resolvedIp}`;
  const limitCheck = checkLoginRateLimit(rateLimitKey);
  const ipLimitCheck = checkLoginRateLimit(ipOnlyKey);

  if (!limitCheck.allowed || !ipLimitCheck.allowed) {
    const retryAfter = Math.max(
      limitCheck.retryAfterSeconds,
      ipLimitCheck.retryAfterSeconds
    );
    const minutes = Math.max(1, Math.ceil(retryAfter / 60));
    return {
      ok: false,
      error: `Too many failed login attempts. Try again in ${minutes} minute${minutes > 1 ? "s" : ""}.`,
      retryAfterSeconds: retryAfter,
    };
  }

  const admin = await prisma.admin.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      passwordHash: true,
    },
  });

  if (!admin) {
    const failure = recordLoginFailure(rateLimitKey);
    recordLoginFailure(ipOnlyKey);
    if (failure.blocked) {
      return {
        ok: false,
        error: "Too many failed login attempts. Please try again in 15 minutes.",
        retryAfterSeconds: failure.retryAfterSeconds,
      };
    }
    return { ok: false, error: "Invalid email or password." };
  }

  const passwordValid = await verifyPassword(password, admin.passwordHash);
  if (!passwordValid) {
    const failure = recordLoginFailure(rateLimitKey);
    recordLoginFailure(ipOnlyKey);
    if (failure.blocked) {
      return {
        ok: false,
        error: "Too many failed login attempts. Please try again in 15 minutes.",
        retryAfterSeconds: failure.retryAfterSeconds,
      };
    }
    return { ok: false, error: "Invalid email or password." };
  }

  if (!admin.isActive) {
    return {
      ok: false,
      error: "Your account is inactive. Contact the store owner for access.",
    };
  }

  clearLoginFailures(rateLimitKey);

  return {
    ok: true,
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      isActive: admin.isActive,
    },
  };
}

export async function changeAdminPassword(
  adminId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const pwdLimitKey = `pwd-change:${adminId}`;
  const limitCheck = checkLoginRateLimit(pwdLimitKey);
  if (!limitCheck.allowed) {
    const minutes = Math.max(1, Math.ceil(limitCheck.retryAfterSeconds / 60));
    return {
      ok: false,
      error: `Too many failed password attempts. Try again in ${minutes} minute${minutes > 1 ? "s" : ""}.`,
    };
  }

  const admin = await prisma.admin.findUnique({
    where: { id: adminId },
    select: { id: true, isActive: true, passwordHash: true },
  });

  if (!admin || !admin.isActive) {
    return { ok: false, error: "Account not found or inactive." };
  }

  const matches = await verifyPassword(currentPassword, admin.passwordHash);
  if (!matches) {
    recordLoginFailure(pwdLimitKey);
    return { ok: false, error: "Current password is incorrect." };
  }

  clearLoginFailures(pwdLimitKey);

  const sameAsOld = await verifyPassword(newPassword, admin.passwordHash);
  if (sameAsOld) {
    return {
      ok: false,
      error: "New password must be different from your current password.",
    };
  }

  const newHash = await hashPassword(newPassword);
  await prisma.admin.update({
    where: { id: admin.id },
    data: { passwordHash: newHash },
  });

  return { ok: true };
}
