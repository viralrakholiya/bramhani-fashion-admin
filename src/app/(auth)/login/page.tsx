import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Store } from "lucide-react";
import { getSessionAdmin } from "@/lib/auth";
import { getDefaultRouteForRole } from "@/lib/permissions";
import { getStoreBranding } from "@/services/site-meta";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign In",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const existing = await getSessionAdmin();
  if (existing) {
    redirect(getDefaultRouteForRole(existing.role));
  }

  const [{ next }, branding] = await Promise.all([
    searchParams,
    getStoreBranding(),
  ]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-admin-bg px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-admin-xl bg-admin-primary text-admin-primary-fg shadow-admin-sm">
            <Store className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-admin-fg">
            {branding.name}
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Sign in with your administrator account
          </p>
        </div>

        <div className="rounded-admin-xl border border-admin-border bg-admin-surface p-6 shadow-admin-md">
          <LoginForm nextPath={next} />
        </div>

        <p className="text-center text-xs text-admin-fg-subtle">
          Protected administration area. Unauthorized access is prohibited.
        </p>
      </div>
    </main>
  );
}
