"use server";

import { revalidatePath } from "next/cache";
import { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import { z } from "zod";
import {
  isEmailableOrderStatus,
  resolveLastEmailableStatus,
  sendOrderStatusEmail,
} from "@/lib/email";
import { requireActionPermission } from "@/lib/permissions";
import { revalidateStorefront } from "@/lib/revalidate";
import {
  createManualOrder,
  getOrderById,
  updateOrderNote,
  updateOrderPayment,
  updateOrderStatus,
  updateOrderTracking,
} from "@/services/orders";

const orderIdSchema = z.string().trim().min(1, "Order ID is required").max(64);
const orderStatusSchema = z.nativeEnum(OrderStatus);
const orderPaymentSchema = z.object({
  orderId: orderIdSchema,
  paymentStatus: z.nativeEnum(PaymentStatus),
  paymentRef: z.string().trim().max(120).nullable().optional(),
});
const orderTrackingSchema = z.object({
  orderId: orderIdSchema,
  trackingId: z.string().trim().max(120),
  courier: z.string().trim().max(120),
});
const orderNoteSchema = z.object({
  orderId: orderIdSchema,
  note: z.string().trim().max(2000),
});

export type UpdateOrderStatusResult =
  | {
      ok: true;
      emailStatus?: "sent" | "skipped" | "failed";
      emailMessage?: string;
    }
  | { ok: false; error: string };

export async function updateOrderStatusAction(
  orderId: string,
  status: OrderStatus,
  sendEmail = true
): Promise<UpdateOrderStatusResult> {
  try {
    await requireActionPermission({ module: "orders" });
    const parsedId = orderIdSchema.safeParse(orderId);
    const parsedStatus = orderStatusSchema.safeParse(status);
    if (!parsedId.success || !parsedStatus.success) {
      return { ok: false, error: "Invalid order status update request." };
    }

    const result = await updateOrderStatus(parsedId.data, parsedStatus.data);

    let emailStatus: "sent" | "skipped" | "failed" | undefined;
    let emailMessage: string | undefined;

    if (
      result.changed &&
      sendEmail &&
      isEmailableOrderStatus(parsedStatus.data)
    ) {
      try {
        const orderDetail = await getOrderById(parsedId.data);
        if (orderDetail) {
          const dispatch = await sendOrderStatusEmail(
            orderDetail,
            parsedStatus.data
          );
          if (dispatch.ok) {
            emailStatus = "sent";
            emailMessage = `Email sent to ${orderDetail.email}`;
          } else if (dispatch.skipped) {
            emailStatus = "skipped";
            emailMessage = dispatch.error;
          } else {
            emailStatus = "failed";
            emailMessage = dispatch.error || "Email delivery failed.";
          }
        }
      } catch (emailErr) {
        emailStatus = "failed";
        emailMessage =
          emailErr instanceof Error
            ? emailErr.message
            : "Email delivery failed.";
      }
    }

    await revalidateStorefront(["products"], ["/"]);
    revalidatePath("/orders");
    revalidatePath(`/orders/${parsedId.data}`);
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true, emailStatus, emailMessage };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to update order status.",
    };
  }
}

export async function resendLastOrderEmailAction(
  orderId: string
): Promise<
  | { ok: true; sentStatus: OrderStatus; recipient: string }
  | { ok: false; error: string }
> {
  try {
    await requireActionPermission({ module: "orders" });
    const parsedId = orderIdSchema.safeParse(orderId);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid order ID." };
    }

    const order = await getOrderById(parsedId.data);
    if (!order) {
      return { ok: false, error: "Order not found." };
    }

    const customerEmail = order.email?.trim();
    if (!customerEmail) {
      return {
        ok: false,
        error: "This order does not have a customer email address.",
      };
    }

    const targetStatus = resolveLastEmailableStatus(order.status);
    if (!targetStatus) {
      return {
        ok: false,
        error:
          "No status email is available while the order is Pending. Update status to Confirmed, Shipped, Delivered, or Cancelled first.",
      };
    }

    const dispatch = await sendOrderStatusEmail(order, targetStatus);
    if (!dispatch.ok) {
      return {
        ok: false,
        error: dispatch.error || "Failed to send order email.",
      };
    }

    return {
      ok: true,
      sentStatus: targetStatus,
      recipient: customerEmail,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to resend order email.",
    };
  }
}

export async function updateOrderPaymentAction(
  orderId: string,
  paymentStatus: PaymentStatus,
  paymentRef?: string | null
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "orders" });
    const parsed = orderPaymentSchema.safeParse({
      orderId,
      paymentStatus,
      paymentRef,
    });
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid payment details.",
      };
    }
    await updateOrderPayment(
      parsed.data.orderId,
      parsed.data.paymentStatus,
      parsed.data.paymentRef
    );
    revalidatePath("/orders");
    revalidatePath(`/orders/${parsed.data.orderId}`);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to update payment status.",
    };
  }
}

export async function updateOrderTrackingAction(
  orderId: string,
  trackingId: string,
  courier: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "orders" });
    const parsed = orderTrackingSchema.safeParse({
      orderId,
      trackingId,
      courier,
    });
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid tracking details.",
      };
    }
    await updateOrderTracking(
      parsed.data.orderId,
      parsed.data.trackingId,
      parsed.data.courier
    );
    revalidatePath("/orders");
    revalidatePath(`/orders/${parsed.data.orderId}`);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to save tracking details.",
    };
  }
}

export async function updateOrderNoteAction(
  orderId: string,
  note: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "orders" });
    const parsed = orderNoteSchema.safeParse({ orderId, note });
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid order note.",
      };
    }
    await updateOrderNote(parsed.data.orderId, parsed.data.note);
    revalidatePath(`/orders/${parsed.data.orderId}`);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save note.",
    };
  }
}

const manualOrderSchema = z.object({
  customerId: z.string().nullable().optional(),
  email: z.string().trim().email("Enter a valid email").or(z.literal("")).optional(),
  phone: z.string().trim().min(6, "Phone number is required").max(25),
  shippingAddr: z.object({
    name: z.string().trim().min(1, "Recipient name is required").max(120),
    phone: z.string().trim().min(6, "Recipient phone is required").max(25),
    line1: z.string().trim().min(1, "Address line 1 is required").max(250),
    line2: z.string().trim().max(250).optional(),
    city: z.string().trim().min(1, "City is required").max(100),
    state: z.string().trim().min(1, "State is required").max(100),
    pincode: z.string().trim().min(3, "Pincode / ZIP is required").max(20),
  }),
  items: z
    .array(
      z.object({
        variantId: z.string().nullable().optional(),
        title: z.string().trim().min(1),
        image: z.string().nullable().optional(),
        size: z.string().nullable().optional(),
        color: z.string().nullable().optional(),
        price: z.coerce.number().min(0),
        quantity: z.coerce.number().int().min(1),
      })
    )
    .min(1, "Add at least one item"),
  couponCode: z.string().trim().max(50).nullable().optional(),
  discount: z.coerce.number().min(0).default(0),
  shippingFee: z.coerce.number().min(0).default(0),
  paymentMethod: z.nativeEnum(PaymentMethod),
  paymentStatus: z.nativeEnum(PaymentStatus),
  paymentRef: z.string().trim().max(120).nullable().optional(),
  status: z.nativeEnum(OrderStatus),
  note: z.string().trim().max(2000).nullable().optional(),
});

export async function createManualOrderAction(
  input: z.input<typeof manualOrderSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "orders" });
    const parsed = manualOrderSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid order details",
      };
    }

    const order = await createManualOrder({
      ...parsed.data,
      email: parsed.data.email || null,
    });

    await revalidateStorefront(["products"], ["/"]);
    revalidatePath("/orders");
    revalidatePath("/customers");
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true, id: order.id };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to create manual order.",
    };
  }
}
