export type StoreButtonStyle = "square" | "rounded" | "pill";

export interface ThemeColors {
  primary: string;
  primaryHover: string;
  primaryForeground: string;
  accent: string;
  accentForeground: string;
  background: string;
  surface: string;
  foreground: string;
  muted: string;
  mutedForeground: string;
  border: string;
  sale: string;
  success: string;
  danger: string;
}

export interface ThemeFonts {
  heading: string;
  body: string;
}

/**
 * Matches storefront `ThemeConfig` in `store/src/config/theme.ts`.
 */
export interface ThemeSettings {
  id: string;
  name: string;
  colors: ThemeColors;
  buttonStyle: StoreButtonStyle;
  radius: string;
  fonts: ThemeFonts;
}

export interface AnnouncementSettingItem {
  id: string;
  text: string;
  href?: string;
  isActive: boolean;
}

export type SocialPlatform =
  | "instagram"
  | "facebook"
  | "pinterest"
  | "youtube"
  | "twitter";

export interface SiteSocialLinkItem {
  platform: SocialPlatform;
  href: string;
  label: string;
}

/**
 * Matches storefront `SiteConfig` brand/contact/currency/announcements/social structure.
 */
export interface SiteSettings {
  brand: {
    name: string;
    shortName: string;
    tagline: string;
    description: string;
    logoLight: string;
    logoDark: string;
    favicon: string;
    ogImage: string;
    logoPosition: "left" | "center";
  };
  currency: {
    code: string;
    symbol: string;
    locale: string;
  };
  contact: {
    email: string;
    phone: string;
    whatsappNumber: string;
    whatsappPrefill: string;
    address: string;
    hours: string;
  };
  announcements: AnnouncementSettingItem[];
  socialLinks: SiteSocialLinkItem[];
}

export interface PincodeRule {
  pincode: string;
  serviceable: boolean;
  extraFee?: number;
  codAvailable?: boolean;
  estimatedDays?: string;
}

export interface ShippingSettings {
  freeThreshold: number;
  standardFee: number;
  expressFee: number;
  codFee: number;
  codEnabled: boolean;
  defaultEstimatedDays: string;
  pincodeRules: PincodeRule[];
}

export interface PaymentSettings {
  codEnabled: boolean;
  onlineEnabled: boolean;
  provider: "razorpay" | "stripe" | "cashfree" | "phonepe" | "custom";
  publicKeyId: string;
  upiEnabled: boolean;
}

export interface FeatureSettings {
  wishlist: boolean;
  reviews: boolean;
  pincodeChecker: boolean;
  whatsappButton: boolean;
  newsletter: boolean;
  blog: boolean;
  quickView: boolean;
}

export type SettingKey =
  | "theme"
  | "site"
  | "shipping"
  | "payments"
  | "features";

export interface SettingsMap {
  theme: ThemeSettings;
  site: SiteSettings;
  shipping: ShippingSettings;
  payments: PaymentSettings;
  features: FeatureSettings;
}

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  id: "storefront-default",
  name: "Default Theme",
  colors: {
    primary: "#18181b",
    primaryHover: "#27272a",
    primaryForeground: "#ffffff",
    accent: "#9f4a2e",
    accentForeground: "#ffffff",
    background: "#ffffff",
    surface: "#faf7f2",
    foreground: "#1c1917",
    muted: "#f3eee7",
    mutedForeground: "#68615b",
    border: "#e5ded4",
    sale: "#b81d33",
    success: "#1e7e4e",
    danger: "#c92a2a",
  },
  buttonStyle: "rounded",
  radius: "0.375rem",
  fonts: {
    heading: "Cormorant Garamond",
    body: "Plus Jakarta Sans",
  },
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brand: {
    name: "Your Store",
    shortName: "Storefront",
    tagline: "Thoughtfully curated products for everyday life",
    description:
      "Discover quality products crafted with care for everyday living.",
    logoLight: "",
    logoDark: "",
    favicon: "",
    ogImage: "",
    logoPosition: "center",
  },
  currency: {
    code: "INR",
    symbol: "₹",
    locale: "en-IN",
  },
  contact: {
    email: "support@example.com",
    phone: "+1 555 010 9999",
    whatsappNumber: "",
    whatsappPrefill: "Hi, I have a question about a product or an order.",
    address: "",
    hours: "Mon – Sat, 10:00 AM – 7:00 PM",
  },
  announcements: [
    {
      id: "ann-1",
      text: "Complimentary shipping on qualifying orders",
      href: "/collections/all",
      isActive: true,
    },
  ],
  socialLinks: [],
};

export const DEFAULT_SHIPPING_SETTINGS: ShippingSettings = {
  freeThreshold: 1999,
  standardFee: 99,
  expressFee: 199,
  codFee: 0,
  codEnabled: true,
  defaultEstimatedDays: "4–6 business days",
  pincodeRules: [],
};

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  codEnabled: true,
  onlineEnabled: false,
  provider: "razorpay",
  publicKeyId: "",
  upiEnabled: false,
};

export const DEFAULT_FEATURE_SETTINGS: FeatureSettings = {
  wishlist: true,
  reviews: true,
  pincodeChecker: true,
  whatsappButton: true,
  newsletter: true,
  blog: false,
  quickView: true,
};
