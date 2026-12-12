"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Button, Input, Select, Switch, toast } from "@/components/ui";
import type { PaymentSettings } from "@/types/settings";
import { savePaymentSettingAction } from "./actions";

const ENV_HINTS: Record<PaymentSettings["provider"], string[]> = {
  razorpay: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"],
  stripe: ["NEXT_PUBLIC_STRIPE_KEY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"],
  cashfree: ["CASHFREE_APP_ID", "CASHFREE_SECRET_KEY"],
  phonepe: ["PHONEPE_MERCHANT_ID", "PHONEPE_SALT_KEY"],
  custom: ["PAYMENT_PROVIDER_KEY", "PAYMENT_PROVIDER_SECRET"],
};

export function PaymentsTab({ initial }: { initial: PaymentSettings }) {
  const router = useRouter();
  const [payments, setPayments] = React.useState<PaymentSettings>(initial);
  const [saving, setSaving] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await savePaymentSettingAction(payments);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Payment settings saved");
    router.refresh();
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-admin-fg">
            Payment Methods
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Enable Cash on Delivery and online payment providers. Secret keys
            remain strictly in environment variables.
          </p>
        </div>
        <Button type="submit" loading={saving}>
          Save Payment Settings
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
          <h3 className="text-sm font-semibold text-admin-fg">
            Checkout Payment Options
          </h3>

          <div className="space-y-3 rounded-admin-md border border-admin-border bg-admin-surface-muted/40 p-4">
            <Switch
              checked={payments.codEnabled}
              onCheckedChange={(codEnabled) =>
                setPayments({ ...payments, codEnabled })
              }
              label="Cash on Delivery (COD)"
              description="Allow customers to pay in cash upon delivery."
            />
            <Switch
              checked={payments.onlineEnabled}
              onCheckedChange={(onlineEnabled) =>
                setPayments({ ...payments, onlineEnabled })
              }
              label="Online Payments"
              description="Accept cards, UPI, and netbanking through your gateway."
            />
            <Switch
              checked={payments.upiEnabled}
              onCheckedChange={(upiEnabled) =>
                setPayments({ ...payments, upiEnabled })
              }
              label="Direct UPI Intent / QR"
              description="Highlight instant UPI checkout option."
            />
          </div>

          <Select
            label="Payment provider"
            value={payments.provider}
            onChange={(e) =>
              setPayments({
                ...payments,
                provider: e.target.value as PaymentSettings["provider"],
              })
            }
            options={[
              { label: "Razorpay", value: "razorpay" },
              { label: "Stripe", value: "stripe" },
              { label: "Cashfree", value: "cashfree" },
              { label: "PhonePe", value: "phonepe" },
              { label: "Custom Gateway", value: "custom" },
            ]}
          />

          <Input
            label="Public / Key ID (optional, non-secret)"
            placeholder="e.g. rzp_live_... or pk_live_..."
            hint="Only store public/publishable keys here. Never enter secret keys."
            value={payments.publicKeyId}
            onChange={(e) =>
              setPayments({ ...payments, publicKeyId: e.target.value })
            }
          />
        </section>

        <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-admin-md bg-admin-info-bg text-admin-info">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-admin-fg">
                Required Environment Variables
              </h3>
              <p className="mt-1 text-xs text-admin-fg-muted leading-relaxed">
                Secret keys are never persisted in the database. Configure the
                variables below in your storefront and admin server{" "}
                <code className="rounded bg-admin-surface-muted px-1 py-0.5 font-mono">
                  .env
                </code>{" "}
                for{" "}
                <span className="font-medium capitalize">
                  {payments.provider}
                </span>
                :
              </p>
            </div>
          </div>

          <ul className="space-y-2 rounded-admin-lg border border-admin-border bg-admin-surface-muted/50 p-4 font-mono text-xs text-admin-fg">
            {ENV_HINTS[payments.provider].map((envName) => (
              <li key={envName}>{envName}=&quot;...&quot;</li>
            ))}
          </ul>
        </section>
      </div>
    </form>
  );
}
