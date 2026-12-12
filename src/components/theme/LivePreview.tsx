"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Search, ShoppingBag } from "lucide-react";
import { getContrastRatio } from "@/lib/color-utils";
import type { ThemeSettings } from "@/types/settings";

const BUTTON_RADIUS_MAP = {
  square: "0px",
  rounded: "0.375rem",
  pill: "9999px",
} as const;

export function LivePreview({
  theme,
  storeName,
  currencySymbol = "₹",
}: {
  theme: ThemeSettings;
  storeName: string;
  currencySymbol?: string;
}) {
  const [hoveringBtn, setHoveringBtn] = React.useState(false);

  const primaryContrast = getContrastRatio(
    theme.colors.primary,
    theme.colors.primaryForeground
  );
  const bodyContrast = getContrastRatio(
    theme.colors.background,
    theme.colors.foreground
  );
  const surfaceContrast = getContrastRatio(
    theme.colors.surface,
    theme.colors.foreground
  );

  const warnings: string[] = [];
  if (primaryContrast < 4.5) {
    warnings.push(
      `Primary button contrast is ${primaryContrast.toFixed(1)}:1 (recommended ≥ 4.5:1).`
    );
  }
  if (bodyContrast < 4.5) {
    warnings.push(
      `Background vs foreground contrast is ${bodyContrast.toFixed(1)}:1 (recommended ≥ 4.5:1).`
    );
  }
  if (surfaceContrast < 4.5) {
    warnings.push(
      `Surface vs foreground contrast is ${surfaceContrast.toFixed(1)}:1 (recommended ≥ 4.5:1).`
    );
  }

  const buttonRadius = BUTTON_RADIUS_MAP[theme.buttonStyle];
  const cardRadius = theme.radius || "0.375rem";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-admin-fg">
            Storefront Live Preview
          </h3>
          <p className="text-xs text-admin-fg-muted">
            Previewed in isolation—admin panel colors stay neutral.
          </p>
        </div>
        {warnings.length === 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-admin-success-bg px-2.5 py-1 text-[11px] font-medium text-admin-success">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Contrast OK
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-admin-warning-bg px-2.5 py-1 text-[11px] font-medium text-admin-warning">
            <AlertTriangle className="h-3.5 w-3.5" />
            Low Contrast
          </span>
        )}
      </div>

      {warnings.length > 0 && (
        <div
          role="alert"
          className="rounded-admin-lg border border-admin-warning/40 bg-admin-warning-bg px-3.5 py-2.5 text-xs text-admin-warning space-y-1"
        >
          {warnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </div>
      )}

      {/* Isolated storefront preview box */}
      <div
        className="overflow-hidden border shadow-admin-sm"
        style={{
          backgroundColor: theme.colors.background,
          color: theme.colors.foreground,
          borderColor: theme.colors.border,
          borderRadius: cardRadius,
          fontFamily: `"${theme.fonts.body}", ui-sans-serif, system-ui, sans-serif`,
        }}
      >
        {/* Sample mini header */}
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          }}
        >
          <span
            className="text-base font-semibold tracking-tight"
            style={{
              fontFamily: `"${theme.fonts.heading}", Georgia, serif`,
            }}
          >
            {storeName}
          </span>
          <a
            href="#preview-link"
            onClick={(e) => e.preventDefault()}
            className="text-xs font-medium underline underline-offset-4"
            style={{ color: theme.colors.primary }}
          >
            Shop New Arrivals →
          </a>
        </div>

        <div className="p-4 space-y-4">
          {/* Sample Input */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: theme.colors.mutedForeground }}
            />
            <input
              type="text"
              readOnly
              value="Search store products..."
              aria-label="Preview search input"
              className="h-9 w-full border pl-8 pr-3 text-xs focus:outline-none"
              style={{
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.foreground,
                borderRadius: cardRadius,
              }}
            />
          </div>

          {/* Sample Product Card */}
          <div
            className="overflow-hidden border"
            style={{
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: cardRadius,
            }}
          >
            <div
              className="relative flex h-36 items-center justify-center"
              style={{ backgroundColor: theme.colors.muted }}
            >
              <ShoppingBag
                className="h-8 w-8 opacity-40"
                style={{ color: theme.colors.mutedForeground }}
              />
              <span
                className="absolute left-2.5 top-2.5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor: theme.colors.sale,
                  color: "#ffffff",
                  borderRadius: buttonRadius,
                }}
              >
                Save 20%
              </span>
              <span
                className="absolute right-2.5 top-2.5 px-2 py-0.5 text-[10px] font-semibold"
                style={{
                  backgroundColor: theme.colors.accent,
                  color: theme.colors.accentForeground,
                  borderRadius: buttonRadius,
                }}
              >
                New
              </span>
            </div>

            <div className="p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4
                    className="text-base font-semibold leading-tight"
                    style={{
                      fontFamily: `"${theme.fonts.heading}", Georgia, serif`,
                    }}
                  >
                    Sample Featured Product
                  </h4>
                  <p
                    className="mt-0.5 text-xs"
                    style={{ color: theme.colors.mutedForeground }}
                  >
                    Sample variant · 3 options
                  </p>
                </div>
                <span
                  className="px-2 py-0.5 text-[10px] font-medium"
                  style={{
                    backgroundColor: theme.colors.muted,
                    color: theme.colors.success,
                    borderRadius: buttonRadius,
                  }}
                >
                  In Stock
                </span>
              </div>

              <div className="flex items-baseline gap-2 text-sm">
                <span className="font-semibold">{currencySymbol}2,499</span>
                <span
                  className="text-xs line-through"
                  style={{ color: theme.colors.sale }}
                >
                  {currencySymbol}2,999
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onMouseEnter={() => setHoveringBtn(true)}
                  onMouseLeave={() => setHoveringBtn(false)}
                  className="flex-1 px-4 py-2 text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: hoveringBtn
                      ? theme.colors.primaryHover
                      : theme.colors.primary,
                    color: theme.colors.primaryForeground,
                    borderRadius: buttonRadius,
                  }}
                >
                  Add to Cart (Hover me)
                </button>
                <button
                  type="button"
                  className="border px-3 py-2 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: "transparent",
                    borderColor: theme.colors.border,
                    color: theme.colors.foreground,
                    borderRadius: buttonRadius,
                  }}
                >
                  Quick View
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span style={{ color: theme.colors.danger }}>
              Sample error / alert text
            </span>
            <span style={{ color: theme.colors.mutedForeground }}>
              Fonts: {theme.fonts.heading} + {theme.fonts.body}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
