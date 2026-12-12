import { prisma } from "@/lib/prisma";
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/types/settings";

export async function getStoreBranding(): Promise<{
  name: string;
  logo?: string;
  email?: string;
  phone?: string;
  address?: string;
  currency: string;
  currencySymbol: string;
}> {
  try {
    const row = await prisma.setting.findUnique({
      where: { key: "site" },
      select: { value: true },
    });

    const raw = (row?.value ?? {}) as Partial<SiteSettings> & {
      name?: string;
      logo?: string;
      email?: string;
      phone?: string;
      address?: string;
      currency?: SiteSettings["currency"] | string;
      currencySymbol?: string;
    };

    const name =
      raw.brand?.name?.trim() ||
      raw.name?.trim() ||
      DEFAULT_SITE_SETTINGS.brand.name;

    const logo =
      raw.brand?.logoLight?.trim() || raw.logo?.trim() || undefined;

    const email =
      raw.contact?.email?.trim() || raw.email?.trim() || undefined;

    const phone =
      raw.contact?.phone?.trim() || raw.phone?.trim() || undefined;

    const address =
      raw.contact?.address?.trim() || raw.address?.trim() || undefined;

    const currency =
      (typeof raw.currency === "object"
        ? raw.currency?.code
        : raw.currency
      )?.trim() || DEFAULT_SITE_SETTINGS.currency.code;

    const currencySymbol =
      (typeof raw.currency === "object"
        ? raw.currency?.symbol
        : raw.currencySymbol
      )?.trim() || DEFAULT_SITE_SETTINGS.currency.symbol;

    return {
      name,
      logo,
      email,
      phone,
      address,
      currency,
      currencySymbol,
    };
  } catch {
    return {
      name: DEFAULT_SITE_SETTINGS.brand.name,
      currency: DEFAULT_SITE_SETTINGS.currency.code,
      currencySymbol: DEFAULT_SITE_SETTINGS.currency.symbol,
    };
  }
}
