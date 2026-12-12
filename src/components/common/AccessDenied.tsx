import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import type { SessionRole } from "@/lib/session-token";
import { getDefaultRouteForRole } from "@/lib/route-permissions";

export function AccessDenied({
  role,
  moduleName,
}: {
  role: SessionRole;
  moduleName?: string;
}) {
  const fallbackHref = getDefaultRouteForRole(role);

  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center rounded-admin-xl border border-admin-border bg-admin-surface px-6 py-12 text-center shadow-admin-sm">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-admin-danger-bg text-admin-danger">
        <ShieldAlert className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-semibold text-admin-fg">
        Access Restricted
      </h1>
      <p className="mt-1.5 max-w-md text-sm text-admin-fg-muted">
        Your role ({role}) does not have permission to view{" "}
        {moduleName ? `the ${moduleName} module` : "this section"}.
      </p>
      <Link
        href={fallbackHref}
        className="mt-6 inline-flex h-9 items-center justify-center rounded-admin-md bg-admin-primary px-4 text-sm font-medium text-admin-primary-fg shadow-admin-sm transition-colors hover:bg-admin-primary-hover"
      >
        Go to Allowed Workspace
      </Link>
    </div>
  );
}
