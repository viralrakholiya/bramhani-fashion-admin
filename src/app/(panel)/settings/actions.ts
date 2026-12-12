"use server";

import { revalidatePath } from "next/cache";
import { AdminRole } from "@prisma/client";
import { z } from "zod";
import { requireActionPermission } from "@/lib/permissions";
import {
  booleanFlagSchema,
  cuidIdSchema,
  optionalSafeImageUrlSchema,
  optionalSafeLinkSchema,
} from "@/lib/validation";
import {
  createAdminUser,
  deleteAdminUser,
  resetAdminPassword,
  resetStoreCatalogAndOrders,
  saveSetting,
  toggleAdminActive,
  updateAdminRole,
  type StoreDataCounts,
} from "@/services/settings";

const hexRegex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const hexField = z
  .string()
  .trim()
  .regex(hexRegex, "Enter a valid hex color (e.g. #7A1F2B)");

const themeSchema = z.object({
  id: z.string().trim().min(1).default("storefront-custom"),
  name: z.string().trim().min(1).default("Custom Theme"),
  colors: z.object({
    primary: hexField,
    primaryHover: hexField,
    primaryForeground: hexField,
    accent: hexField,
    accentForeground: hexField,
    background: hexField,
    surface: hexField,
    foreground: hexField,
    muted: hexField,
    mutedForeground: hexField,
    border: hexField,
    sale: hexField,
    success: hexField,
    danger: hexField,
  }),
  buttonStyle: z.enum(["square", "rounded", "pill"]),
  radius: z.string().trim().min(1).max(30),
  fonts: z.object({
    heading: z.string().trim().min(1).max(80),
    body: z.string().trim().min(1).max(80),
  }),
});

const siteSchema = z.object({
  brand: z.object({
    name: z.string().trim().min(1, "Store name is required").max(120),
    shortName: z.string().trim().min(1, "Short name is required").max(60),
    tagline: z.string().trim().max(200),
    description: z.string().trim().max(600),
    logoLight: optionalSafeImageUrlSchema.transform((v) => v ?? ""),
    logoDark: optionalSafeImageUrlSchema.transform((v) => v ?? ""),
    favicon: optionalSafeImageUrlSchema.transform((v) => v ?? ""),
    ogImage: optionalSafeImageUrlSchema.transform((v) => v ?? ""),
    logoPosition: z.enum(["left", "center"]),
  }),
  currency: z.object({
    code: z.string().trim().min(3).max(5).toUpperCase(),
    symbol: z.string().trim().min(1).max(5),
    locale: z.string().trim().min(2).max(20),
  }),
  contact: z.object({
    email: z.string().trim().email("Enter a valid contact email"),
    phone: z.string().trim().min(4, "Phone number is required").max(30),
    whatsappNumber: z.string().trim().max(30),
    whatsappPrefill: z.string().trim().max(300),
    address: z.string().trim().max(300),
    hours: z.string().trim().max(120),
  }),
  announcements: z.array(
    z.object({
      id: z.string().min(1),
      text: z.string().trim().min(1, "Announcement text cannot be empty").max(220),
      href: optionalSafeLinkSchema.transform((v) => v ?? undefined),
      isActive: z.boolean(),
    })
  ),
  socialLinks: z.array(
    z.object({
      platform: z.enum([
        "instagram",
        "facebook",
        "pinterest",
        "youtube",
        "twitter",
      ]),
      href: z.string().trim().url("Enter a valid social URL (https://...)"),
      label: z.string().trim().min(1).max(40),
    })
  ),
});

const shippingSchema = z.object({
  freeThreshold: z.coerce.number().min(0),
  standardFee: z.coerce.number().min(0),
  expressFee: z.coerce.number().min(0),
  codFee: z.coerce.number().min(0),
  codEnabled: z.boolean(),
  defaultEstimatedDays: z.string().trim().min(1).max(80),
  pincodeRules: z.array(
    z.object({
      pincode: z.string().trim().min(3, "Pincode is required").max(15),
      serviceable: z.boolean(),
      extraFee: z.coerce.number().min(0).optional(),
      codAvailable: z.boolean().optional(),
      estimatedDays: z.string().trim().max(40).optional(),
    })
  ),
});

const paymentsSchema = z.object({
  codEnabled: z.boolean(),
  onlineEnabled: z.boolean(),
  provider: z.enum(["razorpay", "stripe", "cashfree", "phonepe", "custom"]),
  publicKeyId: z.string().trim().max(120),
  upiEnabled: z.boolean(),
});

const featuresSchema = z.object({
  wishlist: z.boolean(),
  reviews: z.boolean(),
  pincodeChecker: z.boolean(),
  whatsappButton: z.boolean(),
  newsletter: z.boolean(),
  blog: z.boolean(),
  quickView: z.boolean(),
});

export async function saveThemeSettingAction(
  input: z.input<typeof themeSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "settings" });
    const parsed = themeSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid theme settings",
      };
    }
    await saveSetting("theme", parsed.data);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save theme.",
    };
  }
}

export async function saveSiteSettingAction(
  input: z.input<typeof siteSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "settings" });
    const parsed = siteSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid store settings",
      };
    }
    await saveSetting("site", parsed.data);
    revalidatePath("/", "layout");
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save store settings.",
    };
  }
}

export async function saveShippingSettingAction(
  input: z.input<typeof shippingSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "settings" });
    const parsed = shippingSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid shipping settings",
      };
    }
    await saveSetting("shipping", parsed.data);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to save shipping settings.",
    };
  }
}

export async function savePaymentSettingAction(
  input: z.input<typeof paymentsSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "settings" });
    const parsed = paymentsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid payment settings",
      };
    }
    await saveSetting("payments", parsed.data);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to save payment settings.",
    };
  }
}

export async function saveFeatureSettingAction(
  input: z.input<typeof featuresSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ module: "settings" });
    const parsed = featuresSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid feature settings",
      };
    }
    await saveSetting("features", parsed.data);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to save feature toggles.",
    };
  }
}

const createAdminSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
  role: z.nativeEnum(AdminRole),
});

const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export async function createAdminAction(
  input: z.input<typeof createAdminSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ roles: [AdminRole.OWNER] });
    const parsed = createAdminSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid admin user data",
      };
    }
    await createAdminUser(parsed.data);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to create admin user.",
    };
  }
}

export async function updateAdminRoleAction(
  targetId: string,
  role: AdminRole
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const acting = await requireActionPermission({ roles: [AdminRole.OWNER] });
    const parsedId = cuidIdSchema.safeParse(targetId);
    const parsedRole = z.nativeEnum(AdminRole).safeParse(role);
    if (!parsedId.success || !parsedRole.success) {
      return { ok: false, error: "Invalid role update request." };
    }
    await updateAdminRole(parsedId.data, parsedRole.data, acting.id);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update role.",
    };
  }
}

export async function toggleAdminActiveAction(
  targetId: string,
  isActive: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const acting = await requireActionPermission({ roles: [AdminRole.OWNER] });
    const parsedId = cuidIdSchema.safeParse(targetId);
    const parsedFlag = booleanFlagSchema.safeParse(isActive);
    if (!parsedId.success || !parsedFlag.success) {
      return { ok: false, error: "Invalid status update request." };
    }
    await toggleAdminActive(parsedId.data, parsedFlag.data, acting.id);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to update admin status.",
    };
  }
}

export async function resetAdminPasswordAction(
  targetId: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ roles: [AdminRole.OWNER] });
    const parsedId = cuidIdSchema.safeParse(targetId);
    const parsed = resetPasswordSchema.safeParse({ password });
    if (!parsedId.success) {
      return { ok: false, error: "Invalid admin ID." };
    }
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid password",
      };
    }
    await resetAdminPassword(parsedId.data, parsed.data.password);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to reset password.",
    };
  }
}

export async function deleteAdminAction(
  targetId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const acting = await requireActionPermission({ roles: [AdminRole.OWNER] });
    const parsedId = cuidIdSchema.safeParse(targetId);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid admin ID." };
    }
    await deleteAdminUser(parsedId.data, acting.id);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete admin.",
    };
  }
}

const RESET_CONFIRMATION_PHRASE = "RESET STORE";

export async function resetToBlankStoreAction(
  confirmation: string
): Promise<{ ok: true; counts: StoreDataCounts } | { ok: false; error: string }> {
  try {
    await requireActionPermission({ roles: [AdminRole.OWNER] });
    if (confirmation.trim() !== RESET_CONFIRMATION_PHRASE) {
      return {
        ok: false,
        error: `Please type "${RESET_CONFIRMATION_PHRASE}" to confirm resetting the store.`,
      };
    }

    const counts = await resetStoreCatalogAndOrders();
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/orders");
    revalidatePath("/customers");
    revalidatePath("/reviews");
    revalidatePath("/collections");
    revalidatePath("/categories");
    revalidatePath("/settings");
    return { ok: true, counts };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to reset store data.",
    };
  }
}
