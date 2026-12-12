"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { OrderStatus } from "@prisma/client";
import { Button, Select, toast } from "@/components/ui";
import { isEmailableOrderStatus } from "@/lib/email/status";
import { updateOrderStatusAction } from "@/app/(panel)/orders/actions";

const STATUS_OPTIONS = [
  { label: "Pending", value: OrderStatus.PENDING },
  { label: "Confirmed", value: OrderStatus.CONFIRMED },
  { label: "Packed", value: OrderStatus.PACKED },
  { label: "Shipped", value: OrderStatus.SHIPPED },
  { label: "Delivered", value: OrderStatus.DELIVERED },
  { label: "Cancelled", value: OrderStatus.CANCELLED },
  { label: "Returned", value: OrderStatus.RETURNED },
];

const STOCK_DEDUCTED = new Set<OrderStatus>([
  OrderStatus.CONFIRMED,
  OrderStatus.PACKED,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
]);

export function OrderStatusSelect({
  orderId,
  currentStatus,
  customerEmail,
}: {
  orderId: string;
  currentStatus: OrderStatus;
  customerEmail?: string | null;
}) {
  const router = useRouter();
  const checkboxId = React.useId();
  const [selected, setSelected] = React.useState<OrderStatus>(currentStatus);
  const [sendEmail, setSendEmail] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const savingRef = React.useRef(false);

  const hasCustomerEmail = Boolean(customerEmail?.trim());
  const willTriggerEmail =
    selected !== currentStatus &&
    sendEmail &&
    hasCustomerEmail &&
    isEmailableOrderStatus(selected);

  const willDeduct =
    !STOCK_DEDUCTED.has(currentStatus) && STOCK_DEDUCTED.has(selected);
  const willRestore =
    STOCK_DEDUCTED.has(currentStatus) && !STOCK_DEDUCTED.has(selected);

  const handleSave = async () => {
    if (selected === currentStatus || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const res = await updateOrderStatusAction(orderId, selected, sendEmail);
      if (!res.ok) {
        toast.error(res.error);
        setSelected(currentStatus);
        return;
      }

      if (res.emailStatus === "sent") {
        toast.success(`Order status updated to ${selected} · Customer email sent`);
      } else if (res.emailStatus === "failed") {
        toast.success(`Order status updated to ${selected}`);
        toast.error(
          res.emailMessage
            ? `Email not sent: ${res.emailMessage}`
            : "Customer email failed to send."
        );
      } else if (res.emailStatus === "skipped" && res.emailMessage) {
        toast.success(
          `Order status updated to ${selected} (${res.emailMessage})`
        );
      } else {
        toast.success(`Order status updated to ${selected}`);
      }

      router.refresh();
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-end gap-2">
        <Select
          label="Fulfillment status"
          value={selected}
          onChange={(e) => setSelected(e.target.value as OrderStatus)}
          options={STATUS_OPTIONS}
        />
        <Button
          onClick={handleSave}
          loading={saving}
          disabled={selected === currentStatus}
        >
          Update
        </Button>
      </div>

      <div className="flex items-start gap-2 pt-0.5">
        <input
          id={checkboxId}
          type="checkbox"
          checked={sendEmail}
          onChange={(e) => setSendEmail(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-admin-border-strong accent-admin-primary cursor-pointer"
        />
        <label
          htmlFor={checkboxId}
          className="text-xs text-admin-fg cursor-pointer select-none leading-snug"
        >
          <span className="font-medium">Send email to customer</span>
          {!hasCustomerEmail ? (
            <span className="block text-admin-fg-muted">
              No customer email on this order.
            </span>
          ) : selected !== currentStatus && !isEmailableOrderStatus(selected) ? (
            <span className="block text-admin-fg-muted">
              Sent automatically only for Confirmed, Shipped, Delivered, or
              Cancelled.
            </span>
          ) : willTriggerEmail ? (
            <span className="block text-admin-fg-muted">
              Will notify {customerEmail} when updated.
            </span>
          ) : null}
        </label>
      </div>

      {willDeduct && (
        <p className="text-xs text-admin-info">
          Saving will deduct variant stock for this order inside a transaction.
        </p>
      )}
      {willRestore && (
        <p className="text-xs text-admin-warning">
          Saving will restore variant stock back to inventory.
        </p>
      )}
    </div>
  );
}
