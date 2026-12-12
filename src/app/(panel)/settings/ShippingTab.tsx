"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button, Input, Switch, toast } from "@/components/ui";
import type { ShippingSettings } from "@/types/settings";
import { saveShippingSettingAction } from "./actions";

export function ShippingTab({ initial }: { initial: ShippingSettings }) {
  const router = useRouter();
  const [shipping, setShipping] = React.useState<ShippingSettings>(initial);
  const [saving, setSaving] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveShippingSettingAction(shipping);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Shipping settings saved");
    router.refresh();
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-admin-fg">
            Shipping & Serviceability
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Configure free-shipping thresholds, flat rates, COD fees, and
            pincode overrides.
          </p>
        </div>
        <Button type="submit" loading={saving}>
          Save Shipping
        </Button>
      </div>

      <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Free-shipping threshold"
            type="number"
            min={0}
            value={shipping.freeThreshold}
            onChange={(e) =>
              setShipping({
                ...shipping,
                freeThreshold: Number(e.target.value) || 0,
              })
            }
          />
          <Input
            label="Standard flat fee"
            type="number"
            min={0}
            value={shipping.standardFee}
            onChange={(e) =>
              setShipping({
                ...shipping,
                standardFee: Number(e.target.value) || 0,
              })
            }
          />
          <Input
            label="Express fee"
            type="number"
            min={0}
            value={shipping.expressFee}
            onChange={(e) =>
              setShipping({
                ...shipping,
                expressFee: Number(e.target.value) || 0,
              })
            }
          />
          <Input
            label="COD surcharge"
            type="number"
            min={0}
            value={shipping.codFee}
            onChange={(e) =>
              setShipping({
                ...shipping,
                codFee: Number(e.target.value) || 0,
              })
            }
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 items-center">
          <Input
            label="Default delivery estimate"
            value={shipping.defaultEstimatedDays}
            onChange={(e) =>
              setShipping({ ...shipping, defaultEstimatedDays: e.target.value })
            }
            placeholder="4–6 business days"
          />
          <div className="rounded-admin-md border border-admin-border bg-admin-surface-muted/40 p-3.5">
            <Switch
              checked={shipping.codEnabled}
              onCheckedChange={(codEnabled) =>
                setShipping({ ...shipping, codEnabled })
              }
              label="Cash on Delivery (COD) enabled for shipping"
            />
          </div>
        </div>
      </section>

      <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-admin-fg">
              Serviceable Pincode Rules
            </h3>
            <p className="text-xs text-admin-fg-muted">
              Override serviceability, COD eligibility, extra fees, or delivery
              timelines for specific pincodes.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setShipping({
                ...shipping,
                pincodeRules: [
                  ...shipping.pincodeRules,
                  {
                    pincode: "",
                    serviceable: true,
                    codAvailable: true,
                    extraFee: 0,
                    estimatedDays: "2–3 days",
                  },
                ],
              })
            }
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            Add Pincode Rule
          </Button>
        </div>

        {shipping.pincodeRules.length === 0 ? (
          <p className="rounded-admin-md border border-dashed border-admin-border p-4 text-center text-xs text-admin-fg-muted">
            No pincode overrides configured. Standard shipping rates apply
            everywhere.
          </p>
        ) : (
          <div className="space-y-2.5">
            {shipping.pincodeRules.map((rule, idx) => (
              <div
                key={idx}
                className="grid gap-2.5 rounded-admin-lg border border-admin-border p-3 sm:grid-cols-12 items-center"
              >
                <div className="sm:col-span-2">
                  <Input
                    placeholder="Pincode"
                    value={rule.pincode}
                    onChange={(e) => {
                      const next = [...shipping.pincodeRules];
                      next[idx] = { ...rule, pincode: e.target.value };
                      setShipping({ ...shipping, pincodeRules: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Switch
                    checked={rule.serviceable}
                    onCheckedChange={(serviceable) => {
                      const next = [...shipping.pincodeRules];
                      next[idx] = { ...rule, serviceable };
                      setShipping({ ...shipping, pincodeRules: next });
                    }}
                    label="Serviceable"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Switch
                    checked={rule.codAvailable ?? true}
                    onCheckedChange={(codAvailable) => {
                      const next = [...shipping.pincodeRules];
                      next[idx] = { ...rule, codAvailable };
                      setShipping({ ...shipping, pincodeRules: next });
                    }}
                    label="COD"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    type="number"
                    min={0}
                    placeholder="Extra fee"
                    value={rule.extraFee ?? 0}
                    onChange={(e) => {
                      const next = [...shipping.pincodeRules];
                      next[idx] = {
                        ...rule,
                        extraFee: Number(e.target.value) || 0,
                      };
                      setShipping({ ...shipping, pincodeRules: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-3">
                  <Input
                    placeholder="Est. days"
                    value={rule.estimatedDays ?? ""}
                    onChange={(e) => {
                      const next = [...shipping.pincodeRules];
                      next[idx] = { ...rule, estimatedDays: e.target.value };
                      setShipping({ ...shipping, pincodeRules: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove rule"
                    onClick={() =>
                      setShipping({
                        ...shipping,
                        pincodeRules: shipping.pincodeRules.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="text-admin-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </form>
  );
}
