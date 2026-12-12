import type { Metadata } from "next";
import { Mail, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui";
import { requireSessionAdmin } from "@/lib/permissions";
import { ProfileForms } from "./ProfileForms";

export const metadata: Metadata = {
  title: "Profile & Security",
};

const ROLE_BADGE_VARIANT = {
  OWNER: "accent",
  MANAGER: "info",
  STAFF: "neutral",
} as const;

export default async function ProfilePage() {
  const admin = await requireSessionAdmin();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
          Profile & Security
        </h1>
        <p className="mt-1 text-sm text-admin-fg-muted">
          Manage your account details and update your password.
        </p>
      </div>

      <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold text-admin-fg">
                {admin.name}
              </h2>
              <Badge variant={ROLE_BADGE_VARIANT[admin.role]}>
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {admin.role}
              </Badge>
              <Badge variant="success" dot>
                Active
              </Badge>
            </div>
            <p className="flex items-center gap-1.5 text-sm text-admin-fg-muted">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {admin.email}
            </p>
          </div>
        </div>
      </section>

      <ProfileForms initialName={admin.name} />
    </div>
  );
}
