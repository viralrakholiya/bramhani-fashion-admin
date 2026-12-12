import { OrderStatus } from "@prisma/client";
import { Check, PackageCheck, RotateCcw, Truck, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS: Array<{
  status: OrderStatus;
  label: string;
}> = [
  { status: OrderStatus.PENDING, label: "Pending" },
  { status: OrderStatus.CONFIRMED, label: "Confirmed" },
  { status: OrderStatus.PACKED, label: "Packed" },
  { status: OrderStatus.SHIPPED, label: "Shipped" },
  { status: OrderStatus.DELIVERED, label: "Delivered" },
];

export function OrderTimeline({
  status,
  createdAt,
  updatedAt,
}: {
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}) {
  const isCancelled = status === OrderStatus.CANCELLED;
  const isReturned = status === OrderStatus.RETURNED;
  const activeIdx = STEPS.findIndex((s) => s.status === status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-admin-fg-muted">
        <span>
          Placed:{" "}
          <strong className="font-medium text-admin-fg">
            {new Date(createdAt).toLocaleString()}
          </strong>
        </span>
        <span>
          Last updated:{" "}
          <strong className="font-medium text-admin-fg">
            {new Date(updatedAt).toLocaleString()}
          </strong>
        </span>
      </div>

      {isCancelled || isReturned ? (
        <div className="flex items-center gap-3 rounded-admin-lg border border-admin-danger/30 bg-admin-danger-bg/60 px-4 py-3 text-sm text-admin-danger">
          {isCancelled ? (
            <XCircle className="h-5 w-5 shrink-0" />
          ) : (
            <RotateCcw className="h-5 w-5 shrink-0" />
          )}
          <div>
            <p className="font-semibold">
              Order {isCancelled ? "Cancelled" : "Returned"}
            </p>
            <p className="text-xs opacity-90">
              Reserved variant stock has been restored to inventory.
            </p>
          </div>
        </div>
      ) : (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {STEPS.map((step, idx) => {
            const done = activeIdx >= idx;
            const current = activeIdx === idx;
            return (
              <li
                key={step.status}
                className={cn(
                  "flex items-center gap-2.5 rounded-admin-lg border px-3 py-2.5 text-xs transition-colors",
                  current
                    ? "border-admin-primary bg-admin-primary-soft text-admin-fg font-semibold"
                    : done
                      ? "border-admin-border bg-admin-surface text-admin-fg"
                      : "border-admin-border bg-admin-surface-muted/40 text-admin-fg-subtle"
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                    done
                      ? "bg-admin-primary text-admin-primary-fg"
                      : "bg-admin-surface-muted text-admin-fg-subtle"
                  )}
                >
                  {step.status === OrderStatus.SHIPPED ? (
                    <Truck className="h-3.5 w-3.5" />
                  ) : step.status === OrderStatus.PACKED ? (
                    <PackageCheck className="h-3.5 w-3.5" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                </span>
                <span>{step.label}</span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
