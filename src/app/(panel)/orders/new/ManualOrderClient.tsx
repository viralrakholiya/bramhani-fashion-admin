"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Input, Select, toast } from "@/components/ui";
import { SearchInput } from "@/components/common/SearchInput";
import { formatCurrency } from "@/lib/utils";
import type {
  ManualOrderCustomerOption,
  ManualOrderVariantOption,
} from "@/services/orders";
import { createManualOrderAction } from "../actions";

interface CartLine {
  key: string;
  variantId: string | null;
  title: string;
  image: string | null;
  size: string | null;
  color: string | null;
  price: number;
  quantity: number;
  maxStock: number | null;
}

export function ManualOrderClient({
  variants,
  customers,
  currency,
}: {
  variants: ManualOrderVariantOption[];
  customers: ManualOrderCustomerOption[];
  currency: string;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = React.useState(false);
  const submittingRef = React.useRef(false);

  const [selectedCustomerId, setSelectedCustomerId] = React.useState("");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [line1, setLine1] = React.useState("");
  const [line2, setLine2] = React.useState("");
  const [city, setCity] = React.useState("");
  const [stateName, setStateName] = React.useState("");
  const [pincode, setPincode] = React.useState("");

  const [variantSearch, setVariantSearch] = React.useState("");
  const [lines, setLines] = React.useState<CartLine[]>([]);

  const [customTitle, setCustomTitle] = React.useState("");
  const [customPrice, setCustomPrice] = React.useState("");

  const [couponCode, setCouponCode] = React.useState("");
  const [discount, setDiscount] = React.useState("0");
  const [shippingFee, setShippingFee] = React.useState("0");
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>(
    PaymentMethod.COD
  );
  const [paymentStatus, setPaymentStatus] = React.useState<PaymentStatus>(
    PaymentStatus.PENDING
  );
  const [paymentRef, setPaymentRef] = React.useState("");
  const [status, setStatus] = React.useState<OrderStatus>(
    OrderStatus.CONFIRMED
  );
  const [note, setNote] = React.useState("Phone / WhatsApp order");

  const handleSelectCustomer = (custId: string) => {
    setSelectedCustomerId(custId);
    const found = customers.find((c) => c.id === custId);
    if (!found) return;
    setName(found.name);
    setPhone(found.phone ?? "");
    setEmail(found.email ?? "");
    const addr = found.addresses[0];
    if (addr) {
      setName(addr.name || found.name);
      setPhone(addr.phone || found.phone || "");
      setLine1(addr.line1);
      setLine2(addr.line2 ?? "");
      setCity(addr.city);
      setStateName(addr.state);
      setPincode(addr.pincode);
    }
  };

  const filteredVariants = React.useMemo(() => {
    const q = variantSearch.trim().toLowerCase();
    const list = q
      ? variants.filter(
          (v) =>
            v.productTitle.toLowerCase().includes(q) ||
            (v.sku?.toLowerCase().includes(q) ?? false) ||
            (v.color?.toLowerCase().includes(q) ?? false) ||
            (v.size?.toLowerCase().includes(q) ?? false)
        )
      : variants;
    return list.slice(0, 20);
  }, [variants, variantSearch]);

  const addVariantLine = (v: ManualOrderVariantOption) => {
    setLines((prev) => {
      const existingIdx = prev.findIndex((l) => l.variantId === v.id);
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: next[existingIdx].quantity + 1,
        };
        return next;
      }
      return [
        ...prev,
        {
          key: v.id,
          variantId: v.id,
          title: v.productTitle,
          image: v.image,
          size: v.size,
          color: v.color,
          price: v.price,
          quantity: 1,
          maxStock: v.stock,
        },
      ];
    });
  };

  const addCustomLine = () => {
    const t = customTitle.trim();
    const p = Number(customPrice);
    if (!t || Number.isNaN(p) || p < 0) {
      toast.error("Enter a valid item title and price.");
      return;
    }
    setLines((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        variantId: null,
        title: t,
        image: null,
        size: null,
        color: null,
        price: p,
        quantity: 1,
        maxStock: null,
      },
    ]);
    setCustomTitle("");
    setCustomPrice("");
  };

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const discountNum = Math.max(0, Number(discount) || 0);
  const shippingNum = Math.max(0, Number(shippingFee) || 0);
  const total = Math.max(0, subtotal - discountNum + shippingNum);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    if (lines.length === 0) {
      toast.error("Add at least one item to the order.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const res = await createManualOrderAction({
        customerId: selectedCustomerId || null,
        email: email.trim() || undefined,
        phone: phone.trim(),
        shippingAddr: {
          name: name.trim(),
          phone: phone.trim(),
          line1: line1.trim(),
          line2: line2.trim() || undefined,
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
        },
        items: lines.map((l) => ({
          variantId: l.variantId,
          title: l.title,
          image: l.image,
          size: l.size,
          color: l.color,
          price: l.price,
          quantity: l.quantity,
        })),
        couponCode: couponCode.trim() || null,
        discount: discountNum,
        shippingFee: shippingNum,
        paymentMethod,
        paymentStatus,
        paymentRef: paymentRef.trim() || null,
        status,
        note: note.trim() || null,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success("Manual order created");
      router.push(`/orders/${res.id}`);
      router.refresh();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            aria-label="Back to orders"
            className="inline-flex h-9 w-9 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
              Create Manual Order
            </h1>
            <p className="text-sm text-admin-fg-muted">
              Record phone, WhatsApp, or offline orders with automatic stock
              handling.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Link href="/orders">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" loading={submitting}>
            Create Order
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Item picker */}
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              1. Add Products
            </h2>

            <SearchInput
              value={variantSearch}
              onChange={setVariantSearch}
              placeholder="Search catalog variants by product, SKU, size, or colour..."
            />

            <div className="max-h-56 divide-y divide-admin-border overflow-y-auto rounded-admin-lg border border-admin-border">
              {filteredVariants.length === 0 ? (
                <p className="p-4 text-center text-xs text-admin-fg-muted">
                  No catalog variants found. You can add a custom item below.
                </p>
              ) : (
                filteredVariants.map((v) => {
                  const label = [v.size, v.color].filter(Boolean).join(" / ");
                  return (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-admin-fg">
                          {v.productTitle}
                        </p>
                        <p className="text-xs text-admin-fg-muted">
                          {label || "Standard"}
                          {v.sku ? ` · ${v.sku}` : ""} ·{" "}
                          {formatCurrency(v.price, currency)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={v.stock > 0 ? "neutral" : "danger"}>
                          {v.stock} in stock
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => addVariantLine(v)}
                          leftIcon={<Plus className="h-3.5 w-3.5" />}
                        >
                          Add
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex flex-wrap items-end gap-2 border-t border-admin-border pt-3">
              <div className="flex-1 min-w-[180px]">
                <Input
                  label="Custom item title"
                  placeholder="Optional custom item..."
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                />
              </div>
              <div className="w-32">
                <Input
                  label="Price"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0.00"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                />
              </div>
              <Button variant="secondary" onClick={addCustomLine}>
                Add Custom
              </Button>
            </div>
          </section>

          {/* Selected items */}
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              2. Order Items ({lines.length})
            </h2>

            {lines.length === 0 ? (
              <p className="rounded-admin-md border border-dashed border-admin-border p-6 text-center text-sm text-admin-fg-muted">
                No items added yet. Pick variants above to build the order.
              </p>
            ) : (
              <div className="divide-y divide-admin-border">
                {lines.map((line, idx) => (
                  <div
                    key={line.key}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-admin-fg">
                        {line.title}
                      </p>
                      <p className="text-xs text-admin-fg-muted">
                        {[line.size, line.color].filter(Boolean).join(" / ") ||
                          "Standard"}
                        {line.maxStock !== null
                          ? ` · ${line.maxStock} available`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        aria-label="Unit price"
                        value={line.price}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx ? { ...l, price: val } : l
                            )
                          );
                        }}
                        className="h-8 w-24 rounded-admin-sm border border-admin-border bg-admin-surface px-2 text-xs text-admin-fg"
                      />
                      <span className="text-xs text-admin-fg-subtle">×</span>
                      <input
                        type="number"
                        min={1}
                        aria-label="Quantity"
                        value={line.quantity}
                        onChange={(e) => {
                          const qty = Math.max(
                            1,
                            Math.floor(Number(e.target.value) || 1)
                          );
                          setLines((prev) =>
                            prev.map((l, i) =>
                              i === idx ? { ...l, quantity: qty } : l
                            )
                          );
                        }}
                        className="h-8 w-16 rounded-admin-sm border border-admin-border bg-admin-surface px-2 text-xs text-admin-fg"
                      />
                      <span className="w-24 text-right text-sm font-medium text-admin-fg">
                        {formatCurrency(line.price * line.quantity, currency)}
                      </span>
                      <button
                        type="button"
                        aria-label="Remove line"
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="inline-flex h-8 w-8 items-center justify-center rounded-admin-sm text-admin-danger hover:bg-admin-danger-bg/60 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Customer & Shipping */}
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              3. Customer & Shipping Address
            </h2>

            {customers.length > 0 && (
              <Select
                label="Existing customer (optional)"
                value={selectedCustomerId}
                onChange={(e) => handleSelectCustomer(e.target.value)}
                options={[
                  { label: "New / walk-in customer", value: "" },
                  ...customers.map((c) => ({
                    label: `${c.name}${c.phone ? ` (${c.phone})` : ""}`,
                    value: c.id,
                  })),
                ]}
              />
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Recipient name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Customer full name"
              />
              <Input
                label="Phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 010 9999"
              />
              <Input
                label="Email (optional)"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@example.com"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Address line 1"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="House/Flat, Street, Area"
              />
              <Input
                label="Address line 2"
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
                placeholder="Apartment, suite, landmark (optional)"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="City"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <Input
                label="State"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
              />
              <Input
                label="Pincode / ZIP"
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
              />
            </div>
          </section>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Order Options & Totals
            </h2>

            <Select
              label="Initial status"
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              options={[
                { label: "CONFIRMED (deducts stock)", value: OrderStatus.CONFIRMED },
                { label: "PENDING (reserves no stock)", value: OrderStatus.PENDING },
              ]}
            />

            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Payment method"
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
                options={[
                  { label: "COD", value: PaymentMethod.COD },
                  { label: "ONLINE", value: PaymentMethod.ONLINE },
                ]}
              />
              <Select
                label="Payment status"
                value={paymentStatus}
                onChange={(e) =>
                  setPaymentStatus(e.target.value as PaymentStatus)
                }
                options={[
                  { label: "PENDING", value: PaymentStatus.PENDING },
                  { label: "PAID", value: PaymentStatus.PAID },
                ]}
              />
            </div>

            <Input
              label="Payment reference"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder="Payment / gateway ref (optional)"
            />

            <Input
              label="Coupon code (optional)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="WELCOME10"
              hint="Leave discount at 0 to auto-calculate from coupon."
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Discount"
                type="number"
                min={0}
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
              <Input
                label="Shipping fee"
                type="number"
                min={0}
                step="0.01"
                value={shippingFee}
                onChange={(e) => setShippingFee(e.target.value)}
              />
            </div>

            <div className="border-t border-admin-border pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-admin-fg-muted">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal, currency)}</span>
              </div>
              <div className="flex justify-between text-admin-fg-muted">
                <span>Discount</span>
                <span>-{formatCurrency(discountNum, currency)}</span>
              </div>
              <div className="flex justify-between text-admin-fg-muted">
                <span>Shipping</span>
                <span>{formatCurrency(shippingNum, currency)}</span>
              </div>
              <div className="flex justify-between border-t border-admin-border pt-2 text-base font-semibold text-admin-fg">
                <span>Total</span>
                <span>{formatCurrency(total, currency)}</span>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-admin-fg">
                Internal note
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
              />
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
