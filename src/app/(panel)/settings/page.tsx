import type { Metadata } from "next";
import { AdminRole } from "@prisma/client";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import {
  getAllSettings,
  getStoreDataCounts,
  listAdmins,
} from "@/services/settings";
import { SettingsClient } from "./SettingsClient";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const access = await requireModulePage("settings");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Settings" />;
  }

  const isOwner = access.admin.role === AdminRole.OWNER;
  const [settings, admins, storeDataCounts] = await Promise.all([
    getAllSettings(),
    isOwner ? listAdmins() : Promise.resolve([]),
    isOwner ? getStoreDataCounts() : Promise.resolve(null),
  ]);

  return (
    <SettingsClient
      settings={settings}
      admins={admins}
      currentAdminId={access.admin.id}
      isOwner={isOwner}
      storeDataCounts={storeDataCounts}
    />
  );
}
