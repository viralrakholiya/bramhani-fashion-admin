import { redirect } from "next/navigation";
import type { AdminRole } from "@prisma/client";
import { getSessionAdmin, type SessionAdmin } from "./auth";
import {
  canAccessModule,
  canAccessPath,
  getDefaultRouteForRole,
  resolveModuleFromPath,
  type AdminModule,
} from "./route-permissions";

export {
  canAccessModule,
  canAccessPath,
  getDefaultRouteForRole,
  resolveModuleFromPath,
  type AdminModule,
};

export class AuthorizationError extends Error {
  readonly code: "UNAUTHENTICATED" | "FORBIDDEN";

  constructor(
    code: "UNAUTHENTICATED" | "FORBIDDEN",
    message: string
  ) {
    super(message);
    this.name = "AuthorizationError";
    this.code = code;
  }
}

export interface PermissionOptions {
  module?: AdminModule;
  roles?: readonly AdminRole[];
}

/**
 * Server-side permission guard for Server Actions and Route Handlers.
 * Always validates live database session state and role permissions.
 */
export async function requireActionPermission(
  options: PermissionOptions = {}
): Promise<SessionAdmin> {
  const admin = await getSessionAdmin();
  if (!admin) {
    throw new AuthorizationError(
      "UNAUTHENTICATED",
      "Your session has expired. Please sign in again."
    );
  }

  if (options.roles && !options.roles.includes(admin.role)) {
    throw new AuthorizationError(
      "FORBIDDEN",
      "You do not have permission to perform this action."
    );
  }

  if (options.module && !canAccessModule(admin.role, options.module)) {
    throw new AuthorizationError(
      "FORBIDDEN",
      `Your role (${admin.role}) cannot access ${options.module}.`
    );
  }

  return admin;
}

/**
 * Server-side guard for Server Component pages inside the admin panel.
 * Redirects unauthenticated users to /login and routes STAFF away from / to /orders.
 */
export async function requireSessionAdmin(): Promise<SessionAdmin> {
  const admin = await getSessionAdmin();
  if (!admin) {
    redirect("/login");
  }
  return admin;
}

export async function requireModulePage(
  module: AdminModule
): Promise<
  | { allowed: true; admin: SessionAdmin }
  | { allowed: false; admin: SessionAdmin }
> {
  const admin = await requireSessionAdmin();

  if (!canAccessModule(admin.role, module)) {
    if (module === "dashboard" && admin.role === "STAFF") {
      redirect("/orders");
    }
    return { allowed: false, admin };
  }

  return { allowed: true, admin };
}
