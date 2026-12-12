import { OrderStatus } from "@prisma/client";
import type { OrderDetail } from "@/services/orders";
import { getAllSettings } from "@/services/settings";
import { DEFAULT_SITE_SETTINGS, DEFAULT_THEME_SETTINGS } from "@/types/settings";
import { buildOrderStatusEmail } from "./templates";
import { isEmailableOrderStatus, type EmailableOrderStatus } from "./status";
import { sendMail, type SendEmailResult } from "./transport";

export interface OrderEmailDispatchResult extends SendEmailResult {
  sentStatus?: EmailableOrderStatus;
}

/**
 * Dispatches a status-specific transactional email for an order.
 * Never throws; failures are returned cleanly so order mutations are never blocked.
 */
export async function sendOrderStatusEmail(
  order: OrderDetail,
  targetStatus: OrderStatus
): Promise<OrderEmailDispatchResult> {
  try {
    const customerEmail = order.email?.trim();
    if (!customerEmail) {
      return {
        ok: false,
        skipped: true,
        error: "Order does not have a customer email address.",
      };
    }

    if (!isEmailableOrderStatus(targetStatus)) {
      return {
        ok: false,
        skipped: true,
        error: `No customer email template is configured for ${targetStatus} status.`,
      };
    }

    const settings = await getAllSettings().catch(() => ({
      site: DEFAULT_SITE_SETTINGS,
      theme: DEFAULT_THEME_SETTINGS,
    }));
    const site = settings.site ?? DEFAULT_SITE_SETTINGS;
    const theme = settings.theme ?? DEFAULT_THEME_SETTINGS;

    const payload = buildOrderStatusEmail({
      order,
      status: targetStatus,
      site,
      theme,
    });

    const result = await sendMail({
      to: customerEmail,
      fromName: site.brand.name,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });

    return {
      ...result,
      sentStatus: targetStatus,
    };
  } catch (err) {
    const safeMsg =
      err instanceof Error ? err.message : "Failed to dispatch order email.";
    console.warn("[email] Order status email failed:", safeMsg);
    return {
      ok: false,
      error: safeMsg,
    };
  }
}
