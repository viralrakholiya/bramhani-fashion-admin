import { AdminRole, Prisma } from "@prisma/client";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidateStorefront } from "@/lib/revalidate";
import {
  DEFAULT_FEATURE_SETTINGS,
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_SHIPPING_SETTINGS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_THEME_SETTINGS,
  type FeatureSettings,
  type PaymentSettings,
  type SettingKey,
  type SettingsMap,
  type ShippingSettings,
  type SiteSettings,
  type ThemeSettings,
} from "@/types/settings";

function normalizeTheme(raw: unknown): ThemeSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return DEFAULT_THEME_SETTINGS;
  }
  const obj = raw as Record<string, unknown>;
  if (obj.colors && typeof obj.colors === "object") {
    const c = obj.colors as Record<string, unknown>;
    const f = (obj.fonts && typeof obj.fonts === "object"
      ? obj.fonts
      : {}) as Record<string, unknown>;
    return {
      id: String(obj.id || DEFAULT_THEME_SETTINGS.id),
      name: String(obj.name || DEFAULT_THEME_SETTINGS.name),
      buttonStyle:
        obj.buttonStyle === "square" ||
        obj.buttonStyle === "rounded" ||
        obj.buttonStyle === "pill"
          ? obj.buttonStyle
          : DEFAULT_THEME_SETTINGS.buttonStyle,
      radius: String(obj.radius || DEFAULT_THEME_SETTINGS.radius),
      colors: {
        primary: String(c.primary || DEFAULT_THEME_SETTINGS.colors.primary),
        primaryHover: String(
          c.primaryHover || DEFAULT_THEME_SETTINGS.colors.primaryHover
        ),
        primaryForeground: String(
          c.primaryForeground ||
            DEFAULT_THEME_SETTINGS.colors.primaryForeground
        ),
        accent: String(c.accent || DEFAULT_THEME_SETTINGS.colors.accent),
        accentForeground: String(
          c.accentForeground || DEFAULT_THEME_SETTINGS.colors.accentForeground
        ),
        background: String(
          c.background || DEFAULT_THEME_SETTINGS.colors.background
        ),
        surface: String(c.surface || DEFAULT_THEME_SETTINGS.colors.surface),
        foreground: String(
          c.foreground || DEFAULT_THEME_SETTINGS.colors.foreground
        ),
        muted: String(c.muted || DEFAULT_THEME_SETTINGS.colors.muted),
        mutedForeground: String(
          c.mutedForeground || DEFAULT_THEME_SETTINGS.colors.mutedForeground
        ),
        border: String(c.border || DEFAULT_THEME_SETTINGS.colors.border),
        sale: String(c.sale || DEFAULT_THEME_SETTINGS.colors.sale),
        success: String(c.success || DEFAULT_THEME_SETTINGS.colors.success),
        danger: String(c.danger || DEFAULT_THEME_SETTINGS.colors.danger),
      },
      fonts: {
        heading: String(f.heading || DEFAULT_THEME_SETTINGS.fonts.heading),
        body: String(f.body || DEFAULT_THEME_SETTINGS.fonts.body),
      },
    };
  }

  // Legacy flat shape migration fallback
  return {
    ...DEFAULT_THEME_SETTINGS,
    buttonStyle:
      obj.buttonStyle === "square" ||
      obj.buttonStyle === "rounded" ||
      obj.buttonStyle === "pill"
        ? obj.buttonStyle
        : DEFAULT_THEME_SETTINGS.buttonStyle,
    colors: {
      ...DEFAULT_THEME_SETTINGS.colors,
      primary: String(obj.primaryColor || DEFAULT_THEME_SETTINGS.colors.primary),
      accent: String(obj.accentColor || DEFAULT_THEME_SETTINGS.colors.accent),
      background: String(
        obj.backgroundColor || DEFAULT_THEME_SETTINGS.colors.background
      ),
      foreground: String(
        obj.foregroundColor || DEFAULT_THEME_SETTINGS.colors.foreground
      ),
      border: String(obj.borderColor || DEFAULT_THEME_SETTINGS.colors.border),
      sale: String(obj.saleColor || DEFAULT_THEME_SETTINGS.colors.sale),
    },
    fonts: {
      heading: String(obj.headingFont || DEFAULT_THEME_SETTINGS.fonts.heading),
      body: String(obj.bodyFont || DEFAULT_THEME_SETTINGS.fonts.body),
    },
  };
}

function normalizeSite(raw: unknown): SiteSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return DEFAULT_SITE_SETTINGS;
  }
  const obj = raw as Record<string, unknown>;
  if (obj.brand && typeof obj.brand === "object") {
    const brand = obj.brand as Record<string, unknown>;
    const currency = (obj.currency ?? {}) as Record<string, unknown>;
    const contact = (obj.contact ?? {}) as Record<string, unknown>;
    const announcements = Array.isArray(obj.announcements)
      ? (obj.announcements as SiteSettings["announcements"])
      : DEFAULT_SITE_SETTINGS.announcements;
    const socialLinks = Array.isArray(obj.socialLinks)
      ? (obj.socialLinks as SiteSettings["socialLinks"])
      : [];

    return {
      brand: {
        name: String(brand.name ?? DEFAULT_SITE_SETTINGS.brand.name),
        shortName: String(
          brand.shortName ?? DEFAULT_SITE_SETTINGS.brand.shortName
        ),
        tagline: String(brand.tagline ?? DEFAULT_SITE_SETTINGS.brand.tagline),
        description: String(
          brand.description ?? DEFAULT_SITE_SETTINGS.brand.description
        ),
        logoLight: String(brand.logoLight ?? ""),
        logoDark: String(brand.logoDark ?? ""),
        favicon: String(brand.favicon ?? ""),
        ogImage: String(brand.ogImage ?? ""),
        logoPosition:
          brand.logoPosition === "left" ? "left" : "center",
      },
      currency: {
        code: String(currency.code ?? DEFAULT_SITE_SETTINGS.currency.code),
        symbol: String(
          currency.symbol ?? DEFAULT_SITE_SETTINGS.currency.symbol
        ),
        locale: String(
          currency.locale ?? DEFAULT_SITE_SETTINGS.currency.locale
        ),
      },
      contact: {
        email: String(contact.email ?? DEFAULT_SITE_SETTINGS.contact.email),
        phone: String(contact.phone ?? DEFAULT_SITE_SETTINGS.contact.phone),
        whatsappNumber: String(contact.whatsappNumber ?? ""),
        whatsappPrefill: String(
          contact.whatsappPrefill ??
            DEFAULT_SITE_SETTINGS.contact.whatsappPrefill
        ),
        address: String(contact.address ?? ""),
        hours: String(contact.hours ?? DEFAULT_SITE_SETTINGS.contact.hours),
      },
      announcements,
      socialLinks,
    };
  }

  // Legacy flat fallback
  const legacyAnnouncements = Array.isArray(obj.announcements)
    ? obj.announcements.map((text, idx) => ({
        id: `ann-${idx + 1}`,
        text: String(text),
        href: "",
        isActive: true,
      }))
    : DEFAULT_SITE_SETTINGS.announcements;

  const legacySocialObj =
    obj.social && typeof obj.social === "object"
      ? (obj.social as Record<string, string>)
      : {};
  const socialLinks: SiteSettings["socialLinks"] = Object.entries(
    legacySocialObj
  )
    .filter(([, href]) => Boolean(href?.trim()))
    .map(([platform, href]) => ({
      platform: platform as SiteSettings["socialLinks"][number]["platform"],
      href,
      label: platform.charAt(0).toUpperCase() + platform.slice(1),
    }));

  return {
    brand: {
      ...DEFAULT_SITE_SETTINGS.brand,
      name: String(obj.name ?? DEFAULT_SITE_SETTINGS.brand.name),
      tagline: String(obj.tagline ?? DEFAULT_SITE_SETTINGS.brand.tagline),
      logoLight: String(obj.logo ?? ""),
      favicon: String(obj.favicon ?? ""),
    },
    currency: {
      code: String(obj.currency ?? DEFAULT_SITE_SETTINGS.currency.code),
      symbol: String(
        obj.currencySymbol ?? DEFAULT_SITE_SETTINGS.currency.symbol
      ),
      locale: DEFAULT_SITE_SETTINGS.currency.locale,
    },
    contact: {
      ...DEFAULT_SITE_SETTINGS.contact,
      email: String(obj.email ?? DEFAULT_SITE_SETTINGS.contact.email),
      phone: String(obj.phone ?? DEFAULT_SITE_SETTINGS.contact.phone),
      whatsappNumber: String(obj.whatsappNumber ?? ""),
      address: String(obj.address ?? ""),
    },
    announcements: legacyAnnouncements,
    socialLinks,
  };
}

function normalizeShipping(raw: unknown): ShippingSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return DEFAULT_SHIPPING_SETTINGS;
  }
  const obj = raw as Record<string, unknown>;
  return {
    freeThreshold: Number(
      obj.freeThreshold ??
        obj.freeShippingThreshold ??
        DEFAULT_SHIPPING_SETTINGS.freeThreshold
    ),
    standardFee: Number(
      obj.standardFee ?? obj.flatFee ?? DEFAULT_SHIPPING_SETTINGS.standardFee
    ),
    expressFee: Number(
      obj.expressFee ?? DEFAULT_SHIPPING_SETTINGS.expressFee
    ),
    codFee: Number(obj.codFee ?? DEFAULT_SHIPPING_SETTINGS.codFee),
    codEnabled:
      typeof obj.codEnabled === "boolean"
        ? obj.codEnabled
        : DEFAULT_SHIPPING_SETTINGS.codEnabled,
    defaultEstimatedDays: String(
      obj.defaultEstimatedDays ?? DEFAULT_SHIPPING_SETTINGS.defaultEstimatedDays
    ),
    pincodeRules: Array.isArray(obj.pincodeRules)
      ? (obj.pincodeRules as ShippingSettings["pincodeRules"])
      : [],
  };
}

function normalizePayments(raw: unknown): PaymentSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return DEFAULT_PAYMENT_SETTINGS;
  }
  const obj = raw as Record<string, unknown>;
  return {
    codEnabled:
      typeof obj.codEnabled === "boolean"
        ? obj.codEnabled
        : DEFAULT_PAYMENT_SETTINGS.codEnabled,
    onlineEnabled:
      typeof obj.onlineEnabled === "boolean"
        ? obj.onlineEnabled
        : typeof obj.razorpayEnabled === "boolean"
          ? obj.razorpayEnabled
          : DEFAULT_PAYMENT_SETTINGS.onlineEnabled,
    provider:
      obj.provider === "razorpay" ||
      obj.provider === "stripe" ||
      obj.provider === "cashfree" ||
      obj.provider === "phonepe" ||
      obj.provider === "custom"
        ? obj.provider
        : DEFAULT_PAYMENT_SETTINGS.provider,
    publicKeyId: String(obj.publicKeyId ?? obj.razorpayKeyId ?? ""),
    upiEnabled:
      typeof obj.upiEnabled === "boolean"
        ? obj.upiEnabled
        : DEFAULT_PAYMENT_SETTINGS.upiEnabled,
  };
}

function normalizeFeatures(raw: unknown): FeatureSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return DEFAULT_FEATURE_SETTINGS;
  }
  const obj = raw as Record<string, unknown>;
  return {
    wishlist:
      typeof obj.wishlist === "boolean"
        ? obj.wishlist
        : DEFAULT_FEATURE_SETTINGS.wishlist,
    reviews:
      typeof obj.reviews === "boolean"
        ? obj.reviews
        : DEFAULT_FEATURE_SETTINGS.reviews,
    pincodeChecker:
      typeof obj.pincodeChecker === "boolean"
        ? obj.pincodeChecker
        : DEFAULT_FEATURE_SETTINGS.pincodeChecker,
    whatsappButton:
      typeof obj.whatsappButton === "boolean"
        ? obj.whatsappButton
        : DEFAULT_FEATURE_SETTINGS.whatsappButton,
    newsletter:
      typeof obj.newsletter === "boolean"
        ? obj.newsletter
        : DEFAULT_FEATURE_SETTINGS.newsletter,
    blog:
      typeof obj.blog === "boolean"
        ? obj.blog
        : DEFAULT_FEATURE_SETTINGS.blog,
    quickView:
      typeof obj.quickView === "boolean"
        ? obj.quickView
        : DEFAULT_FEATURE_SETTINGS.quickView,
  };
}

export async function getAllSettings(): Promise<SettingsMap> {
  const rows = await prisma.setting.findMany({
    where: {
      key: { in: ["theme", "site", "shipping", "payments", "features"] },
    },
  });

  const byKey = new Map<string, unknown>(rows.map((r) => [r.key, r.value]));

  return {
    theme: normalizeTheme(byKey.get("theme")),
    site: normalizeSite(byKey.get("site")),
    shipping: normalizeShipping(byKey.get("shipping")),
    payments: normalizePayments(byKey.get("payments")),
    features: normalizeFeatures(byKey.get("features")),
  };
}

export async function saveSetting<K extends SettingKey>(
  key: K,
  value: SettingsMap[K]
) {
  await prisma.setting.upsert({
    where: { key },
    update: { value: value as unknown as Prisma.InputJsonValue },
    create: { key, value: value as unknown as Prisma.InputJsonValue },
  });

  await revalidateStorefront(["settings"], ["/"]);
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
}

export async function listAdmins(): Promise<AdminUserItem[]> {
  const rows = await prisma.admin.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return rows.map((a) => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
  }));
}

async function countOtherActiveOwners(excludeAdminId: string): Promise<number> {
  return prisma.admin.count({
    where: {
      id: { not: excludeAdminId },
      role: AdminRole.OWNER,
      isActive: true,
    },
  });
}

export async function createAdminUser(input: {
  name: string;
  email: string;
  password: string;
  role: AdminRole;
}) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.admin.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    throw new Error(`An admin with email "${email}" already exists.`);
  }

  const passwordHash = await hashPassword(input.password);
  return prisma.admin.create({
    data: {
      name: input.name.trim(),
      email,
      passwordHash,
      role: input.role,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
    },
  });
}

export async function updateAdminRole(
  targetId: string,
  role: AdminRole,
  actingAdminId: string
) {
  const target = await prisma.admin.findUnique({
    where: { id: targetId },
    select: { id: true, role: true, isActive: true },
  });
  if (!target) throw new Error("Admin user not found.");

  if (target.role === AdminRole.OWNER && role !== AdminRole.OWNER) {
    if (target.id === actingAdminId) {
      throw new Error("You cannot demote your own OWNER account.");
    }
    const remaining = await countOtherActiveOwners(targetId);
    if (remaining === 0) {
      throw new Error("Cannot demote the last active OWNER.");
    }
  }

  return prisma.admin.update({
    where: { id: targetId },
    data: { role },
  });
}

export async function toggleAdminActive(
  targetId: string,
  isActive: boolean,
  actingAdminId: string
) {
  const target = await prisma.admin.findUnique({
    where: { id: targetId },
    select: { id: true, role: true, isActive: true },
  });
  if (!target) throw new Error("Admin user not found.");

  if (!isActive) {
    if (target.id === actingAdminId) {
      throw new Error("You cannot disable your own signed-in account.");
    }
    if (target.role === AdminRole.OWNER) {
      const remaining = await countOtherActiveOwners(targetId);
      if (remaining === 0) {
        throw new Error("Cannot disable the last active OWNER.");
      }
    }
  }

  return prisma.admin.update({
    where: { id: targetId },
    data: { isActive },
  });
}

export async function resetAdminPassword(targetId: string, newPassword: string) {
  const passwordHash = await hashPassword(newPassword);
  return prisma.admin.update({
    where: { id: targetId },
    data: { passwordHash },
  });
}

export async function deleteAdminUser(targetId: string, actingAdminId: string) {
  if (targetId === actingAdminId) {
    throw new Error("You cannot delete your own account.");
  }
  const target = await prisma.admin.findUnique({
    where: { id: targetId },
    select: { id: true, role: true, isActive: true },
  });
  if (!target) throw new Error("Admin user not found.");

  if (target.role === AdminRole.OWNER && target.isActive) {
    const remaining = await countOtherActiveOwners(targetId);
    if (remaining === 0) {
      throw new Error("Cannot delete the last active OWNER.");
    }
  }

  await prisma.admin.delete({ where: { id: targetId } });
}

export interface StoreDataCounts {
  products: number;
  orders: number;
  customers: number;
  reviews: number;
}

export async function getStoreDataCounts(): Promise<StoreDataCounts> {
  const [products, orders, customers, reviews] = await Promise.all([
    prisma.product.count(),
    prisma.order.count(),
    prisma.customer.count(),
    prisma.review.count(),
  ]);
  return { products, orders, customers, reviews };
}

/**
 * Deletes all products (including variants, images, collections, wishlists),
 * orders (including order items), customers (including addresses), and reviews,
 * while preserving store settings and admin user accounts.
 */
export async function resetStoreCatalogAndOrders(): Promise<StoreDataCounts> {
  const deletedCounts = await prisma.$transaction(
    async (tx) => {
      const reviews = (await tx.review.deleteMany()).count;
      await tx.wishlist.deleteMany();
      await tx.orderItem.deleteMany();
      const orders = (await tx.order.deleteMany()).count;
      await tx.productImage.deleteMany();
      await tx.productVariant.deleteMany();
      await tx.productCollection.deleteMany();
      const products = (await tx.product.deleteMany()).count;
      await tx.address.deleteMany();
      const customers = (await tx.customer.deleteMany()).count;

      return { products, orders, customers, reviews };
    },
    { maxWait: 10000, timeout: 30000 }
  );

  await revalidateStorefront(
    ["products", "collections", "categories"],
    ["/", "/collections/all"]
  );

  return deletedCounts;
}
