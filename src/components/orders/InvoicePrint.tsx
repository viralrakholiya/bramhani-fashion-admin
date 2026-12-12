"use client";

import * as React from "react";
import { FileText, Package, Printer, X } from "lucide-react";
import { Button } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import type { OrderDetail } from "@/services/orders";

export type PrintDocMode = "invoice" | "packing-slip";

export function InvoicePrint({
  order,
  storeName,
  storeEmail,
  storePhone,
  storeAddress,
  currency,
}: {
  order: OrderDetail;
  storeName: string;
  storeEmail?: string;
  storePhone?: string;
  storeAddress?: string;
  currency: string;
}) {
  const [mode, setMode] = React.useState<PrintDocMode | null>(null);

  const openAndPrint = (nextMode: PrintDocMode) => {
    setMode(nextMode);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <>
      <div className="no-print flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => openAndPrint("invoice")}
          leftIcon={<FileText className="h-3.5 w-3.5" />}
        >
          Print Invoice
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => openAndPrint("packing-slip")}
          leftIcon={<Package className="h-3.5 w-3.5" />}
        >
          Print Packing Slip
        </Button>
      </div>

      {mode && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-admin-bg/95 p-4 sm:p-8 print:static print:bg-white print:p-0">
          <div className="no-print mx-auto mb-4 flex max-w-3xl items-center justify-between rounded-admin-lg border border-admin-border bg-admin-surface px-4 py-2.5 shadow-admin-sm">
            <span className="text-sm font-medium text-admin-fg">
              {mode === "invoice" ? "Invoice Preview" : "Packing Slip Preview"}
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => window.print()}
                leftIcon={<Printer className="h-3.5 w-3.5" />}
              >
                Print
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setMode(null)}
                aria-label="Close print preview"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="mx-auto max-w-3xl rounded-admin-xl border border-admin-border bg-white p-8 text-zinc-900 shadow-admin-md print:border-0 print:shadow-none print:p-0">
            <div className="flex items-start justify-between border-b border-zinc-200 pb-6">
              <div>
                <h1 className="text-xl font-bold tracking-tight">
                  {storeName}
                </h1>
                {storeAddress && (
                  <p className="mt-1 text-xs text-zinc-600">{storeAddress}</p>
                )}
                {(storeEmail || storePhone) && (
                  <p className="mt-0.5 text-xs text-zinc-600">
                    {[storeEmail, storePhone].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold uppercase tracking-wide">
                  {mode === "invoice" ? "Invoice" : "Packing Slip"}
                </p>
                <p className="text-sm font-medium">#{order.orderNumber}</p>
                <p className="text-xs text-zinc-600">
                  {new Date(order.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="grid gap-6 py-6 sm:grid-cols-2 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Ship To
                </p>
                <p className="mt-1 font-medium">{order.shippingAddr.name}</p>
                <p className="text-zinc-700">{order.shippingAddr.line1}</p>
                {order.shippingAddr.line2 && (
                  <p className="text-zinc-700">{order.shippingAddr.line2}</p>
                )}
                <p className="text-zinc-700">
                  {order.shippingAddr.city}, {order.shippingAddr.state}{" "}
                  {order.shippingAddr.pincode}
                </p>
                <p className="mt-1 text-zinc-700">
                  Phone: {order.shippingAddr.phone}
                </p>
                {order.email && (
                  <p className="text-zinc-700">Email: {order.email}</p>
                )}
              </div>

              <div className="sm:text-right space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Order Summary
                </p>
                <p>
                  <span className="text-zinc-500">Status: </span>
                  <span className="font-medium">{order.status}</span>
                </p>
                <p>
                  <span className="text-zinc-500">Payment: </span>
                  <span className="font-medium">
                    {order.paymentMethod} ({order.paymentStatus})
                  </span>
                </p>
                {order.courier && (
                  <p>
                    <span className="text-zinc-500">Courier: </span>
                    <span>{order.courier}</span>
                  </p>
                )}
                {order.trackingId && (
                  <p>
                    <span className="text-zinc-500">Tracking: </span>
                    <span>{order.trackingId}</span>
                  </p>
                )}
              </div>
            </div>

            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-y border-zinc-300 text-left text-xs uppercase text-zinc-500">
                  <th className="py-2.5">Item</th>
                  <th className="py-2.5">Variant / SKU</th>
                  <th className="py-2.5 text-right">Qty</th>
                  {mode === "invoice" && (
                    <>
                      <th className="py-2.5 text-right">Unit Price</th>
                      <th className="py-2.5 text-right">Total</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {order.items.map((item) => {
                  const variantLabel = [item.size, item.color]
                    .filter(Boolean)
                    .join(" / ");
                  return (
                    <tr key={item.id}>
                      <td className="py-3 font-medium">{item.title}</td>
                      <td className="py-3 text-xs text-zinc-600">
                        {variantLabel || "Standard"}
                        {item.sku ? ` · ${item.sku}` : ""}
                      </td>
                      <td className="py-3 text-right font-medium">
                        {item.quantity}
                      </td>
                      {mode === "invoice" && (
                        <>
                          <td className="py-3 text-right">
                            {formatCurrency(item.price, currency)}
                          </td>
                          <td className="py-3 text-right font-medium">
                            {formatCurrency(
                              item.price * item.quantity,
                              currency
                            )}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {mode === "invoice" ? (
              <div className="mt-6 flex justify-end border-t border-zinc-200 pt-4">
                <div className="w-full max-w-xs space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-600">Subtotal</span>
                    <span>{formatCurrency(order.subtotal, currency)}</span>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-zinc-600">
                        Discount
                        {order.couponCode ? ` (${order.couponCode})` : ""}
                      </span>
                      <span>-{formatCurrency(order.discount, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-zinc-600">Shipping</span>
                    <span>{formatCurrency(order.shippingFee, currency)}</span>
                  </div>
                  <div className="flex justify-between border-t border-zinc-300 pt-2 text-base font-bold">
                    <span>Grand Total</span>
                    <span>{formatCurrency(order.total, currency)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 border-t border-zinc-200 pt-4 text-xs text-zinc-600">
                Total items packed:{" "}
                <strong>
                  {order.items.reduce((sum, i) => sum + i.quantity, 0)}
                </strong>
              </div>
            )}

            <p className="mt-10 border-t border-zinc-200 pt-4 text-center text-xs text-zinc-500">
              Thank you for shopping with {storeName}.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
