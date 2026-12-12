"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Trash2 } from "lucide-react";
import { Button, Input, Modal, Tabs, toast } from "@/components/ui";
import type { AdminUserItem, StoreDataCounts } from "@/services/settings";
import type { SettingsMap } from "@/types/settings";
import { resetToBlankStoreAction } from "./actions";
import { AdminsTab } from "./AdminsTab";
import { FeaturesTab } from "./FeaturesTab";
import { PaymentsTab } from "./PaymentsTab";
import { ShippingTab } from "./ShippingTab";
import { StoreTab } from "./StoreTab";
import { ThemeTab } from "./ThemeTab";

const CONFIRM_PHRASE = "RESET STORE";

export function SettingsClient({
  settings,
  admins,
  currentAdminId,
  isOwner,
  storeDataCounts,
}: {
  settings: SettingsMap;
  admins: AdminUserItem[];
  currentAdminId: string;
  isOwner: boolean;
  storeDataCounts: StoreDataCounts | null;
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState("theme");
  const [resetModalOpen, setResetModalOpen] = React.useState(false);
  const [typedConfirm, setTypedConfirm] = React.useState("");
  const [resetting, setResetting] = React.useState(false);

  const openResetModal = () => {
    setTypedConfirm("");
    setResetModalOpen(true);
  };

  const handleResetStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typedConfirm.trim() !== CONFIRM_PHRASE) {
      toast.error(`Please type "${CONFIRM_PHRASE}" to confirm.`);
      return;
    }
    setResetting(true);
    const res = await resetToBlankStoreAction(typedConfirm);
    setResetting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(
      `Store reset complete: removed ${res.counts.products} products, ${res.counts.orders} orders, ${res.counts.customers} customers, and ${res.counts.reviews} reviews.`
    );
    setResetModalOpen(false);
    setTypedConfirm("");
    router.refresh();
  };

  const tabItems = [
    { value: "theme", label: "Theme" },
    { value: "site", label: "Store" },
    { value: "shipping", label: "Shipping" },
    { value: "payments", label: "Payments" },
    { value: "features", label: "Features" },
    ...(isOwner ? [{ value: "admins", label: "Admins", badge: admins.length }] : []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
          Settings
        </h1>
        <p className="mt-1 text-sm text-admin-fg-muted">
          Configure storefront appearance, branding, shipping, payments, feature
          toggles, and administrator access.
        </p>
      </div>

      <Tabs items={tabItems} value={tab} onValueChange={setTab} />

      <div>
        {tab === "theme" && (
          <ThemeTab
            initial={settings.theme}
            storeName={settings.site.brand.name}
            currencySymbol={settings.site.currency.symbol}
          />
        )}
        {tab === "site" && <StoreTab initial={settings.site} />}
        {tab === "shipping" && <ShippingTab initial={settings.shipping} />}
        {tab === "payments" && <PaymentsTab initial={settings.payments} />}
        {tab === "features" && <FeaturesTab initial={settings.features} />}
        {tab === "admins" && isOwner && (
          <AdminsTab admins={admins} currentAdminId={currentAdminId} />
        )}
      </div>

      {isOwner && (
        <section className="rounded-admin-xl border border-admin-danger/40 bg-admin-surface p-5 shadow-admin-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-admin-danger">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <h2 className="text-base font-semibold">
                  Danger Zone · Reset to blank store
                </h2>
              </div>
              <p className="text-xs text-admin-fg-muted max-w-2xl">
                Permanently deletes all demo or test products (variants,
                images), orders, customers, and reviews so you can launch with a
                clean catalog. Your store settings, theme, pages, menus, and
                admin accounts are preserved.
              </p>
              {storeDataCounts && (
                <p className="text-xs text-admin-fg-subtle pt-0.5">
                  Current records: {storeDataCounts.products} products ·{" "}
                  {storeDataCounts.orders} orders · {storeDataCounts.customers}{" "}
                  customers · {storeDataCounts.reviews} reviews
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="danger"
              onClick={openResetModal}
              leftIcon={<Trash2 className="h-4 w-4" />}
            >
              Reset to blank store
            </Button>
          </div>

          <Modal
            open={resetModalOpen}
            onClose={() => !resetting && setResetModalOpen(false)}
            title="Reset to blank store?"
            description="This action permanently removes all products, orders, customers, and reviews. Settings and admin users will NOT be deleted."
            size="md"
            footer={
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={resetting}
                  onClick={() => setResetModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  form="reset-blank-store-form"
                  variant="danger"
                  loading={resetting}
                  disabled={typedConfirm.trim() !== CONFIRM_PHRASE}
                >
                  Reset to blank store
                </Button>
              </>
            }
          >
            <form
              id="reset-blank-store-form"
              onSubmit={handleResetStore}
              className="space-y-4"
            >
              <div className="rounded-admin-md border border-admin-danger/30 bg-admin-danger-bg/50 px-3.5 py-2.5 text-xs text-admin-danger space-y-1">
                <p className="font-semibold">This cannot be undone.</p>
                {storeDataCounts && (
                  <p>
                    Will delete: {storeDataCounts.products} products,{" "}
                    {storeDataCounts.orders} orders,{" "}
                    {storeDataCounts.customers} customers, and{" "}
                    {storeDataCounts.reviews} reviews.
                  </p>
                )}
              </div>
              <Input
                label={`Type ${CONFIRM_PHRASE} to confirm`}
                placeholder={CONFIRM_PHRASE}
                value={typedConfirm}
                onChange={(e) => setTypedConfirm(e.target.value)}
                autoComplete="off"
                required
              />
            </form>
          </Modal>
        </section>
      )}
    </div>
  );
}
