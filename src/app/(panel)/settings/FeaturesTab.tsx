"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button, Switch, toast } from "@/components/ui";
import type { FeatureSettings } from "@/types/settings";
import { saveFeatureSettingAction } from "./actions";

const FEATURE_META: Array<{
  key: keyof FeatureSettings;
  label: string;
  description: string;
}> = [
  {
    key: "wishlist",
    label: "Wishlist",
    description: "Allow shoppers to save favorite products to their wishlist.",
  },
  {
    key: "reviews",
    label: "Product Reviews",
    description: "Display approved customer ratings and review submissions.",
  },
  {
    key: "pincodeChecker",
    label: "Pincode Delivery Checker",
    description: "Show delivery & COD availability checker on product pages.",
  },
  {
    key: "whatsappButton",
    label: "Floating WhatsApp Concierge",
    description: "Display quick WhatsApp support button across storefront.",
  },
  {
    key: "newsletter",
    label: "Newsletter Signup",
    description: "Enable email subscription blocks on homepage and footer.",
  },
  {
    key: "blog",
    label: "Editorial Journal / Blog",
    description: "Expose blog / journal links and articles on the storefront.",
  },
  {
    key: "quickView",
    label: "Product Quick View",
    description: "Allow shoppers to preview sizes and add to bag from grids.",
  },
];

export function FeaturesTab({ initial }: { initial: FeatureSettings }) {
  const router = useRouter();
  const [features, setFeatures] = React.useState<FeatureSettings>(initial);
  const [saving, setSaving] = React.useState(false);

  const handleSave = async () => {
    setSaving(true);
    const res = await saveFeatureSettingAction(features);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Feature toggles saved");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-admin-fg">
            Storefront Feature Toggles
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Turn customer-facing storefront capabilities on or off without code
            changes.
          </p>
        </div>
        <Button onClick={handleSave} loading={saving}>
          Save Features
        </Button>
      </div>

      <section className="divide-y divide-admin-border rounded-admin-xl border border-admin-border bg-admin-surface shadow-admin-sm">
        {FEATURE_META.map((item) => (
          <div key={item.key} className="p-4 sm:px-5">
            <Switch
              checked={features[item.key]}
              onCheckedChange={(checked) =>
                setFeatures((prev) => ({ ...prev, [item.key]: checked }))
              }
              label={item.label}
              description={item.description}
            />
          </div>
        ))}
      </section>
    </div>
  );
}
