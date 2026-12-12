import { OrderStatus } from "@prisma/client";
import type { OrderDetail } from "@/services/orders";
import type { SiteSettings, ThemeSettings } from "@/types/settings";
import type { EmailableOrderStatus } from "./status";

export interface EmailTemplatePayload {
  subject: string;
  html: string;
  text: string;
}

/**
 * Escapes HTML special characters to safely interpolate user/database text.
 */
export function escapeHtml(value: string | null | undefined): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeColor(value: string | undefined, fallback: string): string {
  const trimmed = (value ?? "").trim();
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)
    ? trimmed
    : fallback;
}

function getStoreBaseUrl(explicitBaseUrl?: string): string {
  const raw =
    explicitBaseUrl || process.env.STORE_URL || "http://localhost:3000";
  return raw.trim().replace(/\/+$/, "");
}

function toAbsoluteUrl(
  url: string | null | undefined,
  storeBaseUrl: string
): string {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `${storeBaseUrl}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

function formatEmailCurrency(amount: number, site: SiteSettings): string {
  try {
    return new Intl.NumberFormat(site.currency.locale || "en-IN", {
      style: "currency",
      currency: site.currency.code || "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${site.currency.symbol || "₹"}${amount.toFixed(2)}`;
  }
}

function getSafeColors(theme: ThemeSettings) {
  const c = theme.colors;
  return {
    primary: sanitizeColor(c.primary, "#111827"),
    primaryForeground: sanitizeColor(c.primaryForeground, "#FFFFFF"),
    accent: sanitizeColor(c.accent, "#B45309"),
    background: sanitizeColor(c.background, "#FFFFFF"),
    surface: sanitizeColor(c.surface, "#F9FAFB"),
    foreground: sanitizeColor(c.foreground, "#111827"),
    muted: sanitizeColor(c.muted, "#F3F4F6"),
    mutedForeground: sanitizeColor(c.mutedForeground, "#6B7280"),
    border: sanitizeColor(c.border, "#E5E7EB"),
    success: sanitizeColor(c.success, "#15803D"),
    danger: sanitizeColor(c.danger, "#DC2626"),
  };
}

function renderEmailLayout(params: {
  site: SiteSettings;
  theme: ThemeSettings;
  storeBaseUrl: string;
  preheader: string;
  heading: string;
  badgeText: string;
  bodyHtml: string;
}): string {
  const { site, theme, storeBaseUrl, preheader, heading, badgeText, bodyHtml } =
    params;
  const c = getSafeColors(theme);
  const storeName = escapeHtml(site.brand.name);
  const logoUrl = toAbsoluteUrl(
    site.brand.logoDark || site.brand.logoLight,
    storeBaseUrl
  );
  const contactEmail = escapeHtml(site.contact.email);
  const contactPhone = escapeHtml(site.contact.phone);
  const contactAddress = escapeHtml(site.contact.address);

  const logoBlock = logoUrl
    ? `<img src="${escapeHtml(logoUrl)}" alt="${storeName}" height="36" style="display:inline-block;max-height:36px;width:auto;border:0;outline:none;text-decoration:none;margin-bottom:10px;" /><br />`
    : "";

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:${c.surface};color:${c.foreground};font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <div style="display:none;font-size:1px;color:${c.surface};line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">${escapeHtml(preheader)}</div>
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:${c.surface};border-collapse:collapse;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="width:100%;max-width:600px;background-color:${c.background};border:1px solid ${c.border};border-collapse:collapse;">
          <tr>
            <td align="center" style="background-color:${c.primary};color:${c.primaryForeground};padding:24px;text-align:center;">
              ${logoBlock}
              <span style="font-size:20px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:${c.primaryForeground};">${storeName}</span>
              <div style="margin-top:8px;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${c.primaryForeground};opacity:0.9;">${escapeHtml(badgeText)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px;background-color:${c.background};color:${c.foreground};">
              <h1 style="margin:0 0 16px 0;font-size:22px;line-height:28px;font-weight:bold;color:${c.foreground};">${escapeHtml(heading)}</h1>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td align="center" style="background-color:${c.muted};border-top:1px solid ${c.border};padding:20px 24px;font-size:12px;line-height:18px;color:${c.mutedForeground};text-align:center;">
              <div style="font-weight:bold;color:${c.foreground};margin-bottom:4px;">${storeName}</div>
              ${contactAddress ? `<div>${contactAddress}</div>` : ""}
              <div>${[contactEmail, contactPhone].filter(Boolean).join(" &middot; ")}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderCtaButton(params: {
  href: string;
  label: string;
  theme: ThemeSettings;
}): string {
  const c = getSafeColors(params.theme);
  return `
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:24px 0 8px 0;border-collapse:collapse;">
    <tr>
      <td align="center">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
          <tr>
            <td align="center" style="background-color:${c.primary};border-radius:6px;padding:12px 26px;">
              <a href="${escapeHtml(params.href)}" target="_blank" style="display:inline-block;font-size:13px;font-weight:bold;letter-spacing:0.8px;text-transform:uppercase;color:${c.primaryForeground};text-decoration:none;">${escapeHtml(params.label)}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>`;
}

function renderItemsSummaryHtml(
  order: OrderDetail,
  site: SiteSettings,
  theme: ThemeSettings
): string {
  const c = getSafeColors(theme);
  const rowsHtml = order.items
    .map((item) => {
      const variantDetails = [
        item.color ? `Color: ${item.color}` : "",
        item.size ? `Size: ${item.size}` : "",
      ]
        .filter(Boolean)
        .join(" · ");

      return `
      <tr>
        <td valign="top" style="padding:10px 8px 10px 0;border-bottom:1px solid ${c.border};font-size:14px;line-height:20px;color:${c.foreground};">
          <div style="font-weight:bold;">${escapeHtml(item.title)}</div>
          ${variantDetails ? `<div style="margin-top:2px;font-size:12px;color:${c.mutedForeground};">${escapeHtml(variantDetails)}</div>` : ""}
          <div style="margin-top:2px;font-size:12px;color:${c.mutedForeground};">Qty: ${item.quantity}</div>
        </td>
        <td width="110" valign="top" align="right" style="padding:10px 0;border-bottom:1px solid ${c.border};font-size:14px;font-weight:bold;color:${c.foreground};white-space:nowrap;">
          ${escapeHtml(formatEmailCurrency(item.price * item.quantity, site))}
        </td>
      </tr>`;
    })
    .join("");

  return `
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 16px 0;border-top:1px solid ${c.border};border-collapse:collapse;">
    ${rowsHtml}
  </table>
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 20px 0;border-collapse:collapse;">
    <tr>
      <td style="padding:4px 0;font-size:13px;color:${c.mutedForeground};">Subtotal</td>
      <td align="right" style="padding:4px 0;font-size:13px;color:${c.foreground};">${escapeHtml(formatEmailCurrency(order.subtotal, site))}</td>
    </tr>
    ${
      order.discount > 0
        ? `<tr>
            <td style="padding:4px 0;font-size:13px;color:${c.success};">Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ""}</td>
            <td align="right" style="padding:4px 0;font-size:13px;color:${c.success};">&minus;${escapeHtml(formatEmailCurrency(order.discount, site))}</td>
          </tr>`
        : ""
    }
    <tr>
      <td style="padding:4px 0 8px 0;font-size:13px;color:${c.mutedForeground};">Shipping</td>
      <td align="right" style="padding:4px 0 8px 0;font-size:13px;color:${c.foreground};">${order.shippingFee === 0 ? "FREE" : escapeHtml(formatEmailCurrency(order.shippingFee, site))}</td>
    </tr>
    <tr>
      <td style="padding:10px 0 0 0;border-top:2px solid ${c.border};font-size:15px;font-weight:bold;color:${c.foreground};">Total</td>
      <td align="right" style="padding:10px 0 0 0;border-top:2px solid ${c.border};font-size:15px;font-weight:bold;color:${c.primary};">${escapeHtml(formatEmailCurrency(order.total, site))}</td>
    </tr>
  </table>`;
}

function renderShippingAddressHtml(
  order: OrderDetail,
  theme: ThemeSettings
): string {
  const c = getSafeColors(theme);
  const addr = order.shippingAddr;
  return `
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 18px 0;background-color:${c.surface};border:1px solid ${c.border};border-collapse:collapse;">
    <tr>
      <td style="padding:14px 16px;font-size:13px;line-height:20px;color:${c.foreground};">
        <div style="font-size:11px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:${c.mutedForeground};margin-bottom:6px;">Shipping Address</div>
        <div style="font-weight:bold;">${escapeHtml(addr.name)}</div>
        <div>${escapeHtml(addr.line1)}${addr.line2 ? `, ${escapeHtml(addr.line2)}` : ""}</div>
        <div>${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} &ndash; ${escapeHtml(addr.pincode)}</div>
        <div>Phone: ${escapeHtml(addr.phone)}</div>
      </td>
    </tr>
  </table>`;
}

function buildItemsPlainText(order: OrderDetail, site: SiteSettings): string[] {
  const lines = order.items.map((item) => {
    const details = [item.color, item.size].filter(Boolean).join(", ");
    const suffix = details ? ` (${details})` : "";
    return `- ${item.title}${suffix} x${item.quantity}: ${formatEmailCurrency(item.price * item.quantity, site)}`;
  });

  lines.push(
    "",
    `Subtotal: ${formatEmailCurrency(order.subtotal, site)}`,
    ...(order.discount > 0
      ? [
          `Discount${order.couponCode ? ` (${order.couponCode})` : ""}: -${formatEmailCurrency(order.discount, site)}`,
        ]
      : []),
    `Shipping: ${order.shippingFee === 0 ? "FREE" : formatEmailCurrency(order.shippingFee, site)}`,
    `Total: ${formatEmailCurrency(order.total, site)}`
  );

  return lines;
}

/**
 * Builds the HTML and plain-text email payload for a given emailable order status.
 */
export function buildOrderStatusEmail(params: {
  order: OrderDetail;
  status: EmailableOrderStatus;
  site: SiteSettings;
  theme: ThemeSettings;
  storeUrl?: string;
}): EmailTemplatePayload {
  const { order, status, site, theme } = params;
  const storeBaseUrl = getStoreBaseUrl(params.storeUrl);
  const c = getSafeColors(theme);
  const storeName = site.brand.name;
  const customerName = order.shippingAddr.name || order.customerName || "Customer";
  const trackUrl = `${storeBaseUrl}/track-order?order=${encodeURIComponent(order.orderNumber)}`;

  if (status === OrderStatus.CONFIRMED) {
    const heading = "Your order is confirmed";
    const bodyHtml = `
      <p style="margin:0 0 18px 0;font-size:14px;line-height:22px;color:${c.foreground};">
        Hi ${escapeHtml(customerName)}, great news! Your order <strong>#${escapeHtml(order.orderNumber)}</strong> from <strong>${escapeHtml(storeName)}</strong> has been confirmed and is now being prepared for dispatch.
      </p>
      ${renderItemsSummaryHtml(order, site, theme)}
      ${renderShippingAddressHtml(order, theme)}
      ${renderCtaButton({ href: trackUrl, label: "Track Your Order", theme })}`;

    const text = [
      `${storeName} — Your order is confirmed`,
      "",
      `Hi ${customerName},`,
      `Your order #${order.orderNumber} has been confirmed and is being prepared for dispatch.`,
      "",
      "Order Summary:",
      ...buildItemsPlainText(order, site),
      "",
      `Track your order: ${trackUrl}`,
    ].join("\n");

    return {
      subject: `Your order is confirmed — #${order.orderNumber} | ${storeName}`,
      html: renderEmailLayout({
        site,
        theme,
        storeBaseUrl,
        preheader: `Order #${order.orderNumber} is confirmed and being prepared.`,
        heading,
        badgeText: `Order #${order.orderNumber} · Confirmed`,
        bodyHtml,
      }),
      text,
    };
  }

  if (status === OrderStatus.SHIPPED) {
    const heading = "Your order has shipped!";
    const trackingCardHtml = `
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 20px 0;background-color:${c.surface};border:1px solid ${c.accent};border-collapse:collapse;">
        <tr>
          <td style="padding:14px 16px;font-size:13px;line-height:22px;color:${c.foreground};">
            <div><strong>Status:</strong> Shipped</div>
            ${order.courier ? `<div><strong>Courier:</strong> ${escapeHtml(order.courier)}</div>` : ""}
            ${order.trackingId ? `<div><strong>Tracking ID:</strong> <span style="font-family:monospace;font-weight:bold;">${escapeHtml(order.trackingId)}</span></div>` : ""}
            <div><strong>Tracking Link:</strong> <a href="${escapeHtml(trackUrl)}" target="_blank" style="color:${c.primary};text-decoration:underline;">${escapeHtml(trackUrl)}</a></div>
          </td>
        </tr>
      </table>`;

    const bodyHtml = `
      <p style="margin:0 0 18px 0;font-size:14px;line-height:22px;color:${c.foreground};">
        Hi ${escapeHtml(customerName)}, your order <strong>#${escapeHtml(order.orderNumber)}</strong> from <strong>${escapeHtml(storeName)}</strong> is on its way!
      </p>
      ${trackingCardHtml}
      ${renderItemsSummaryHtml(order, site, theme)}
      ${renderShippingAddressHtml(order, theme)}
      ${renderCtaButton({ href: trackUrl, label: "Track Your Shipment", theme })}`;

    const text = [
      `${storeName} — Your Order #${order.orderNumber} Has Shipped`,
      "",
      `Hi ${customerName},`,
      `Your order #${order.orderNumber} is on its way!`,
      ...(order.courier ? [`Courier: ${order.courier}`] : []),
      ...(order.trackingId ? [`Tracking ID: ${order.trackingId}`] : []),
      `Track your order: ${trackUrl}`,
      "",
      "Order Summary:",
      ...buildItemsPlainText(order, site),
    ].join("\n");

    return {
      subject: `Your order #${order.orderNumber} has shipped | ${storeName}`,
      html: renderEmailLayout({
        site,
        theme,
        storeBaseUrl,
        preheader: `Order #${order.orderNumber} has shipped${order.courier ? ` via ${order.courier}` : ""}.`,
        heading,
        badgeText: `Order #${order.orderNumber} · Shipped`,
        bodyHtml,
      }),
      text,
    };
  }

  if (status === OrderStatus.DELIVERED) {
    const heading = "Your order has been delivered";
    const reviewItems = Array.from(
      new Map(
        order.items
          .filter((item) => Boolean(item.productSlug?.trim()))
          .map((item) => [
            item.productSlug as string,
            {
              title: item.title,
              url: `${storeBaseUrl}/products/${encodeURIComponent(
                item.productSlug as string
              )}#reviews`,
            },
          ])
      ).values()
    );

    const primaryReviewUrl = reviewItems[0]?.url || trackUrl;
    const reviewLinksHtml =
      reviewItems.length > 0
        ? `
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 18px 0;background-color:${c.surface};border:1px solid ${c.border};border-collapse:collapse;">
        <tr>
          <td style="padding:14px 16px;font-size:13px;line-height:22px;color:${c.foreground};">
            <div style="font-weight:bold;margin-bottom:6px;">Share your experience</div>
            ${reviewItems
              .map(
                (r) =>
                  `<div>&bull; <a href="${escapeHtml(r.url)}" target="_blank" style="color:${c.primary};text-decoration:underline;">Review ${escapeHtml(r.title)}</a></div>`
              )
              .join("")}
          </td>
        </tr>
      </table>`
        : "";

    const bodyHtml = `
      <p style="margin:0 0 18px 0;font-size:14px;line-height:22px;color:${c.foreground};">
        Hi ${escapeHtml(customerName)}, your order <strong>#${escapeHtml(order.orderNumber)}</strong> from <strong>${escapeHtml(storeName)}</strong> has been delivered!
      </p>
      <p style="margin:0 0 18px 0;font-size:14px;line-height:22px;color:${c.foreground};">
        We hope you love your purchase. Your feedback helps us and fellow shoppers — we would truly appreciate a quick review!
      </p>
      ${reviewLinksHtml}
      ${renderItemsSummaryHtml(order, site, theme)}
      ${renderCtaButton({
        href: primaryReviewUrl,
        label: "Leave a Review",
        theme,
      })}`;

    const text = [
      `${storeName} — Your Order #${order.orderNumber} Has Been Delivered`,
      "",
      `Hi ${customerName},`,
      `Your order #${order.orderNumber} has been delivered. We hope you love your purchase!`,
      "We would love to hear your feedback — please consider leaving a review:",
      ...(reviewItems.length > 0
        ? reviewItems.map((r) => `- ${r.title}: ${r.url}`)
        : [`- View order: ${trackUrl}`]),
      "",
      "Order Summary:",
      ...buildItemsPlainText(order, site),
    ].join("\n");

    return {
      subject: `Delivered: Order #${order.orderNumber} — Share your review | ${storeName}`,
      html: renderEmailLayout({
        site,
        theme,
        storeBaseUrl,
        preheader: `Order #${order.orderNumber} was delivered. We'd love your review!`,
        heading,
        badgeText: `Order #${order.orderNumber} · Delivered`,
        bodyHtml,
      }),
      text,
    };
  }

  // CANCELLED
  const heading = "Your order has been cancelled";
  const supportParts = [site.contact.email, site.contact.phone]
    .filter(Boolean)
    .join(" or ");
  const bodyHtml = `
    <p style="margin:0 0 18px 0;font-size:14px;line-height:22px;color:${c.foreground};">
      Hi ${escapeHtml(customerName)}, this is to confirm that your order <strong>#${escapeHtml(order.orderNumber)}</strong> with <strong>${escapeHtml(storeName)}</strong> has been cancelled.
    </p>
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 18px 0;background-color:${c.surface};border:1px solid ${c.danger};border-collapse:collapse;">
      <tr>
        <td style="padding:14px 16px;font-size:13px;line-height:21px;color:${c.foreground};">
          <div><strong>Order Status:</strong> Cancelled</div>
          <div>If you have already completed an online payment, any applicable refund will be processed back to your original payment method.${supportParts ? ` Questions? Contact us at ${escapeHtml(supportParts)}.` : ""}</div>
        </td>
      </tr>
    </table>
    ${renderItemsSummaryHtml(order, site, theme)}
    ${renderCtaButton({ href: trackUrl, label: "View Order Details", theme })}`;

  const text = [
    `${storeName} — Order #${order.orderNumber} Cancelled`,
    "",
    `Hi ${customerName},`,
    `Your order #${order.orderNumber} has been cancelled.`,
    "If you already paid online, any applicable refund will be processed to your original payment method.",
    ...(supportParts ? [`Support: ${supportParts}`] : []),
    "",
    "Order Summary:",
    ...buildItemsPlainText(order, site),
    "",
    `Order link: ${trackUrl}`,
  ].join("\n");

  return {
    subject: `Order #${order.orderNumber} Cancelled | ${storeName}`,
    html: renderEmailLayout({
      site,
      theme,
      storeBaseUrl,
      preheader: `Confirmation that order #${order.orderNumber} has been cancelled.`,
      heading,
      badgeText: `Order #${order.orderNumber} · Cancelled`,
      bodyHtml,
    }),
    text,
  };
}
