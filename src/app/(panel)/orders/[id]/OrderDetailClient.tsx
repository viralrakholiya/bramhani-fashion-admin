"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PaymentStatus } from "@prisma/client";
import { ArrowLeft, Mail, MapPin, Package, Phone, User } from "lucide-react";
import { Badge, Button, Input, Select, toast, type BadgeVariant } from "@/components/ui";
import { InvoicePrint } from "@/components/orders/InvoicePrint";
import { OrderStatusSelect } from "@/components/orders/OrderStatusSelect";
import { OrderTimeline } from "@/components/orders/OrderTimeline";
import { resolveLastEmailableStatus } from "@/lib/email/status";
import { formatCurrency } from "@/lib/utils";
import type { OrderDetail } from "@/services/orders";
import {
  resendLastOrderEmailAction,
  updateOrderNoteAction,
  updateOrderPaymentAction,
  updateOrderTrackingAction,
} from "../actions";

const ORDER_STATUS_VARIANT: Record<string, BadgeVariant> = {
  PENDING: "warning",
  CONFIRMED: "info",
  PACKED: "info",
  SHIPPED: "accent",
  DELIVERED: "success",
  CANCELLED: "danger",
  RETURNED: "neutral",
};

const PAYMENT_STATUS_VARIANT: Record<string, BadgeVariant> = {
  PENDING: "warning",
  PAID: "success",
  FAILED: "danger",
  REFUNDED: "neutral",
};

export function OrderDetailClient({
  order,
  branding,
  canViewCustomerLink,
}: {
  order: OrderDetail;
  branding: {
    name: string;
    email?: string;
    phone?: string;
    address?: string;
    currency: string;
  };
  canViewCustomerLink: boolean;
}) {
  const router = useRouter();
  const [paymentStatus, setPaymentStatus] = React.useState<PaymentStatus>(
    order.paymentStatus
  );
  const [paymentRef, setPaymentRef] = React.useState(order.paymentRef ?? "");
  const [savingPayment, setSavingPayment] = React.useState(false);

  const [courier, setCourier] = React.useState(order.courier ?? "");
  const [trackingId, setTrackingId] = React.useState(order.trackingId ?? "");
  const [savingTracking, setSavingTracking] = React.useState(false);

  const [note, setNote] = React.useState(order.note ?? "");
  const [savingNote, setSavingNote] = React.useState(false);
  const [resendingEmail, setResendingEmail] = React.useState(false);

  const lastEmailableStatus = resolveLastEmailableStatus(order.status);
  const hasCustomerEmail = Boolean(order.email?.trim());

  const handleSavePayment = async () => {
    setSavingPayment(true);
    const res = await updateOrderPaymentAction(
      order.id,
      paymentStatus,
      paymentRef
    );
    setSavingPayment(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Payment details updated");
    router.refresh();
  };

  const handleSaveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTracking(true);
    const res = await updateOrderTrackingAction(order.id, trackingId, courier);
    setSavingTracking(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Tracking details saved");
    router.refresh();
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNote(true);
    const res = await updateOrderNoteAction(order.id, note);
    setSavingNote(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Internal note saved");
    router.refresh();
  };

  const handleResendLastEmail = async () => {
    setResendingEmail(true);
    const res = await resendLastOrderEmailAction(order.id);
    setResendingEmail(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Resent ${res.sentStatus} email to ${res.recipient}`);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            aria-label="Back to orders"
            className="inline-flex h-9 w-9 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
                Order #{order.orderNumber}
              </h1>
              <Badge variant={ORDER_STATUS_VARIANT[order.status] ?? "neutral"}>
                {order.status}
              </Badge>
              <Badge
                variant={
                  PAYMENT_STATUS_VARIANT[order.paymentStatus] ?? "neutral"
                }
              >
                {order.paymentMethod} · {order.paymentStatus}
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-admin-fg-muted">
              Placed on {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
        </div>

        <InvoicePrint
          order={order}
          storeName={branding.name}
          storeEmail={branding.email}
          storePhone={branding.phone}
          storeAddress={branding.address}
          currency={branding.currency}
        />
      </div>

      {/* Timeline */}
      <section className="no-print rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm">
        <OrderTimeline
          status={order.status}
          createdAt={order.createdAt}
          updatedAt={order.updatedAt}
        />
      </section>

      <div className="no-print grid gap-6 lg:grid-cols-3">
        {/* Main left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Items */}
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Order Items ({order.items.length})
            </h2>

            <div className="divide-y divide-admin-border">
              {order.items.map((item) => {
                const variantLabel = [item.size, item.color]
                  .filter(Boolean)
                  .join(" / ");
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-12 w-12 shrink-0 rounded-admin-md border border-admin-border object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface-muted text-admin-fg-subtle">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-admin-fg">
                          {item.title}
                        </p>
                        <p className="text-xs text-admin-fg-muted">
                          {variantLabel || "Standard"}
                          {item.sku ? ` · SKU: ${item.sku}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-sm font-medium text-admin-fg">
                        {formatCurrency(
                          item.price * item.quantity,
                          branding.currency
                        )}
                      </p>
                      <p className="text-xs text-admin-fg-muted">
                        {formatCurrency(item.price, branding.currency)} ×{" "}
                        {item.quantity}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-admin-border pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-admin-fg-muted">
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal, branding.currency)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-admin-success">
                  <span>
                    Discount
                    {order.couponCode ? ` (${order.couponCode})` : ""}
                  </span>
                  <span>
                    -{formatCurrency(order.discount, branding.currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-admin-fg-muted">
                <span>Shipping fee</span>
                <span>
                  {formatCurrency(order.shippingFee, branding.currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-admin-border pt-2.5 text-base font-semibold text-admin-fg">
                <span>Total</span>
                <span>{formatCurrency(order.total, branding.currency)}</span>
              </div>
            </div>
          </section>

          {/* Tracking */}
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Shipment & Tracking
            </h2>
            <form
              onSubmit={handleSaveTracking}
              className="grid gap-4 sm:grid-cols-2"
            >
              <Input
                label="Courier / Carrier"
                placeholder="e.g. DHL, FedEx, BlueDart, Delhivery"
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
              />
              <Input
                label="Tracking ID / AWB"
                placeholder="e.g. AWB123456789"
                value={trackingId}
                onChange={(e) => setTrackingId(e.target.value)}
              />
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" loading={savingTracking}>
                  Save Tracking
                </Button>
              </div>
            </form>
          </section>

          {/* Internal Note */}
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Internal Note
            </h2>
            <form onSubmit={handleSaveNote} className="space-y-3">
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add internal team notes (e.g. customer requested gift wrap or evening delivery)..."
                className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg shadow-admin-sm placeholder:text-admin-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
              />
              <div className="flex justify-end">
                <Button type="submit" variant="outline" loading={savingNote}>
                  Save Note
                </Button>
              </div>
            </form>
          </section>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Fulfillment
            </h2>
            <OrderStatusSelect
              key={order.status}
              orderId={order.id}
              currentStatus={order.status}
              customerEmail={order.email}
            />
            <div className="border-t border-admin-border pt-3 space-y-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                loading={resendingEmail}
                disabled={!hasCustomerEmail || !lastEmailableStatus}
                onClick={handleResendLastEmail}
              >
                <Mail className="h-3.5 w-3.5" />
                Resend last email
              </Button>
              <p className="text-xs text-admin-fg-muted">
                {!hasCustomerEmail
                  ? "Add a customer email to send status notifications."
                  : !lastEmailableStatus
                    ? "Available once status becomes Confirmed, Shipped, Delivered, or Cancelled."
                    : `Sends the ${lastEmailableStatus.toLowerCase()} email to ${order.email}.`}
              </p>
            </div>
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">Payment</h2>
            <div className="text-xs text-admin-fg-muted">
              Method:{" "}
              <span className="font-medium text-admin-fg">
                {order.paymentMethod}
              </span>
            </div>
            <Select
              label="Payment status"
              value={paymentStatus}
              onChange={(e) =>
                setPaymentStatus(e.target.value as PaymentStatus)
              }
              options={Object.values(PaymentStatus).map((s) => ({
                label: s,
                value: s,
              }))}
            />
            <Input
              label="Payment reference"
              placeholder="Transaction / Gateway Reference ID"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
            />
            <Button
              className="w-full"
              variant="secondary"
              loading={savingPayment}
              onClick={handleSavePayment}
            >
              Update Payment
            </Button>
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-admin-fg">
                Customer & Shipping
              </h2>
              {canViewCustomerLink && order.customerId && (
                <Link
                  href={`/customers/${order.customerId}`}
                  className="text-xs font-medium text-admin-fg-muted hover:text-admin-fg hover:underline"
                >
                  View profile →
                </Link>
              )}
            </div>

            <div className="space-y-2 text-sm">
              <p className="flex items-center gap-2 font-medium text-admin-fg">
                <User className="h-4 w-4 text-admin-fg-subtle" />
                <span>{order.customerName}</span>
              </p>
              <p className="flex items-center gap-2 text-admin-fg-muted">
                <Phone className="h-4 w-4 text-admin-fg-subtle" />
                <span>{order.phone}</span>
              </p>
              {order.email && (
                <p className="flex items-center gap-2 text-admin-fg-muted">
                  <Mail className="h-4 w-4 text-admin-fg-subtle" />
                  <span className="truncate">{order.email}</span>
                </p>
              )}
            </div>

            <div className="border-t border-admin-border pt-3 space-y-1 text-sm text-admin-fg-muted">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-admin-fg-subtle">
                <MapPin className="h-3.5 w-3.5" />
                Shipping Address
              </p>
              <p className="font-medium text-admin-fg">
                {order.shippingAddr.name}
              </p>
              <p>{order.shippingAddr.line1}</p>
              {order.shippingAddr.line2 && <p>{order.shippingAddr.line2}</p>}
              <p>
                {order.shippingAddr.city}, {order.shippingAddr.state}{" "}
                {order.shippingAddr.pincode}
              </p>
              <p className="text-xs">Phone: {order.shippingAddr.phone}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
