import { z } from "zod";
import { isSafeHref, isSafeImageUrl } from "@/lib/validation";

export const BANNER_PLACEMENTS = ["hero", "promo", "popup"] as const;
export type BannerPlacement = (typeof BANNER_PLACEMENTS)[number];

/**
 * Canonical HomeSection `type` strings aligned with the storefront
 * (`store/src/config/site.ts` HomeSectionKey + generic carousel).
 */
export const HOME_SECTION_TYPES = [
  "hero",
  "usp",
  "categories",
  "newArrivals",
  "promoBanner",
  "bestsellers",
  "occasions",
  "featured",
  "carousel",
  "testimonials",
  "instagram",
  "newsletter",
] as const;

export type HomeSectionType = (typeof HOME_SECTION_TYPES)[number];

export const HOME_SECTION_META: Record<
  HomeSectionType,
  { label: string; description: string }
> = {
  hero: {
    label: "Hero Slider",
    description: "Full-width hero banner carousel linked to hero Banner records.",
  },
  usp: {
    label: "USP / Value Strip",
    description: "Horizontal trust highlights (shipping, returns, COD, craft).",
  },
  categories: {
    label: "Category Tiles",
    description: "Curated category grid linking to storefront collections.",
  },
  newArrivals: {
    label: "New Arrivals Carousel",
    description: "Product carousel showcasing latest arrivals.",
  },
  promoBanner: {
    label: "Promotional Banner",
    description: "Editorial split banner linked to a promo Banner or custom copy.",
  },
  bestsellers: {
    label: "Bestsellers Carousel",
    description: "Product carousel highlighting top-selling products.",
  },
  occasions: {
    label: "Highlight / Occasion Tiles",
    description: "4-column curated highlight or occasion tiles.",
  },
  featured: {
    label: "Featured Products",
    description: "Curated featured product carousel.",
  },
  carousel: {
    label: "Custom Product Carousel",
    description: "Flexible carousel bound to a specific collection or product list.",
  },
  testimonials: {
    label: "Testimonials",
    description: "Customer review cards sourced from active Testimonials.",
  },
  instagram: {
    label: "Social Gallery",
    description: "Shoppable lookbook grid linking to collections or products.",
  },
  newsletter: {
    label: "Newsletter Signup",
    description: "Email subscription capture block.",
  },
};

export const heroConfigSchema = z.object({
  bannerIds: z.array(z.string()).default([]),
  autoplay: z.boolean().default(true),
  intervalMs: z.coerce.number().int().min(2000).max(15000).default(5000),
});

export const uspConfigSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        icon: z.string().trim().min(1).default("Sparkles"),
        title: z.string().trim().min(1, "Title is required").max(80),
        description: z.string().trim().min(1, "Description is required").max(180),
      })
    )
    .default([]),
});

export const categoriesConfigSchema = z.object({
  eyebrow: z.string().trim().max(80).default("Shop by Category"),
  title: z.string().trim().min(1, "Title is required").max(120).default("Explore Categories"),
  categoryIds: z.array(z.string()).default([]),
  limit: z.coerce.number().int().min(1).max(24).default(8),
});

export const productCarouselConfigSchema = z.object({
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1, "Section title is required").max(120),
  viewAllHref: z
    .string()
    .trim()
    .max(200)
    .refine(isSafeHref, "Enter a safe URL or path")
    .default("/collections/all"),
  collectionId: z.string().trim().optional().default(""),
  productIds: z.array(z.string()).default([]),
  limit: z.coerce.number().int().min(1).max(24).default(8),
});

export const promoBannerConfigSchema = z.object({
  bannerId: z.string().trim().optional().default(""),
  eyebrow: z.string().trim().max(80).default("Featured Edit"),
  title: z.string().trim().min(1, "Title is required").max(140),
  description: z.string().trim().max(600).default(""),
  highlights: z.array(z.string().trim().min(1)).default([]),
  ctaLabel: z.string().trim().max(60).default("Shop Collection"),
  ctaHref: z
    .string()
    .trim()
    .max(200)
    .refine(isSafeHref, "Enter a safe URL or path")
    .default("/collections/all"),
  secondaryCtaLabel: z.string().trim().max(60).default(""),
  secondaryCtaHref: z
    .string()
    .trim()
    .max(200)
    .refine(isSafeHref, "Enter a safe URL or path")
    .default(""),
  image: z
    .string()
    .trim()
    .refine(isSafeImageUrl, "Enter a valid image path or URL")
    .default(""),
});

export const occasionsConfigSchema = z.object({
  eyebrow: z.string().trim().max(80).default("Curated Edits"),
  title: z.string().trim().min(1, "Title is required").max(120).default("Shop by Occasion"),
  tiles: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().trim().min(1, "Tile title is required").max(80),
        subtitle: z.string().trim().max(120).default(""),
        href: z
          .string()
          .trim()
          .min(1, "Link is required")
          .max(200)
          .refine(isSafeHref, "Enter a safe URL or path"),
        image: z
          .string()
          .trim()
          .refine(isSafeImageUrl, "Enter a valid image path or URL")
          .default(""),
      })
    )
    .default([]),
});

export const testimonialsConfigSchema = z.object({
  eyebrow: z.string().trim().max(80).default("Client Stories"),
  title: z.string().trim().min(1, "Title is required").max(120).default("Loved by Customers"),
  limit: z.coerce.number().int().min(1).max(12).default(4),
});

export const instagramConfigSchema = z.object({
  eyebrow: z.string().trim().max(80).default("Community"),
  title: z.string().trim().min(1, "Title is required").max(120).default("Styled by You"),
  handle: z.string().trim().max(80).default("@storefront"),
  posts: z
    .array(
      z.object({
        id: z.string().min(1),
        image: z
          .string()
          .trim()
          .min(1, "Image URL is required")
          .refine(isSafeImageUrl, "Enter a valid image path or URL"),
        caption: z.string().trim().max(180).default(""),
        href: z
          .string()
          .trim()
          .max(200)
          .refine(isSafeHref, "Enter a safe URL or path")
          .default("/collections/all"),
      })
    )
    .default([]),
});

export const newsletterConfigSchema = z.object({
  eyebrow: z.string().trim().max(80).default("The Dispatch"),
  title: z.string().trim().min(1, "Title is required").max(120).default("Join Our Mailing List"),
  description: z
    .string()
    .trim()
    .max(300)
    .default("Receive early access to new drops, restocks, and private offers."),
  ctaLabel: z.string().trim().min(1).max(40).default("Subscribe"),
});

export function validateHomeSectionConfig(
  type: HomeSectionType,
  rawConfig: unknown
): Record<string, unknown> {
  switch (type) {
    case "hero":
      return heroConfigSchema.parse(rawConfig ?? {});
    case "usp":
      return uspConfigSchema.parse(rawConfig ?? {});
    case "categories":
      return categoriesConfigSchema.parse(rawConfig ?? {});
    case "newArrivals":
    case "bestsellers":
    case "featured":
    case "carousel":
      return productCarouselConfigSchema.parse(rawConfig ?? {});
    case "promoBanner":
      return promoBannerConfigSchema.parse(rawConfig ?? {});
    case "occasions":
      return occasionsConfigSchema.parse(rawConfig ?? {});
    case "testimonials":
      return testimonialsConfigSchema.parse(rawConfig ?? {});
    case "instagram":
      return instagramConfigSchema.parse(rawConfig ?? {});
    case "newsletter":
      return newsletterConfigSchema.parse(rawConfig ?? {});
  }
}

export function getDefaultSectionConfig(
  type: HomeSectionType
): Record<string, unknown> {
  switch (type) {
    case "hero":
      return { bannerIds: [], autoplay: true, intervalMs: 5000 };
    case "usp":
      return {
        items: [
          {
            id: "usp-1",
            icon: "Truck",
            title: "Complimentary Shipping",
            description: "Free express delivery on qualifying orders",
          },
          {
            id: "usp-2",
            icon: "RefreshCw",
            title: "Easy Exchanges",
            description: "Hassle-free returns and exchanges",
          },
          {
            id: "usp-3",
            icon: "ShieldCheck",
            title: "Quality Guaranteed",
            description: "Thoughtfully crafted materials and finishing",
          },
        ],
      };
    case "categories":
      return {
        eyebrow: "Shop by Category",
        title: "Explore Categories",
        categoryIds: [],
        limit: 6,
      };
    case "newArrivals":
      return {
        eyebrow: "Just Landed",
        title: "New Arrivals",
        viewAllHref: "/collections/new-arrivals",
        collectionId: "",
        productIds: [],
        limit: 8,
      };
    case "promoBanner":
      return {
        bannerId: "",
        eyebrow: "Featured Edit",
        title: "Curated Essentials for Everyday Living",
        description:
          "Discover small-batch products crafted with quality materials and attention to detail.",
        highlights: ["Quality Materials", "Small-Batch Craft", "Express Dispatch"],
        ctaLabel: "Shop Collection",
        ctaHref: "/collections/all",
        secondaryCtaLabel: "",
        secondaryCtaHref: "",
        image: "",
      };
    case "bestsellers":
      return {
        eyebrow: "Most Loved",
        title: "Bestsellers",
        viewAllHref: "/collections/bestsellers",
        collectionId: "",
        productIds: [],
        limit: 8,
      };
    case "occasions":
      return {
        eyebrow: "Curated Edits",
        title: "Shop by Occasion",
        tiles: [],
      };
    case "featured":
      return {
        eyebrow: "Editor's Picks",
        title: "Featured Products",
        viewAllHref: "/collections/all",
        collectionId: "",
        productIds: [],
        limit: 8,
      };
    case "carousel":
      return {
        eyebrow: "Curated Selection",
        title: "Featured Collection",
        viewAllHref: "/collections/all",
        collectionId: "",
        productIds: [],
        limit: 8,
      };
    case "testimonials":
      return {
        eyebrow: "Client Stories",
        title: "Loved by Customers",
        limit: 4,
      };
    case "instagram":
      return {
        eyebrow: "Community",
        title: "Community Gallery",
        handle: "@yourstore",
        posts: [],
      };
    case "newsletter":
      return {
        eyebrow: "The Dispatch",
        title: "Join Our Mailing List",
        description:
          "Receive early access to new arrivals, restocks, and private offers.",
        ctaLabel: "Subscribe",
      };
  }
}
