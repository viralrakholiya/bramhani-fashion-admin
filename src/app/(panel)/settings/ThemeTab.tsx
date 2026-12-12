"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Sparkles } from "lucide-react";
import { Button, ConfirmDialog, toast } from "@/components/ui";
import { ButtonStylePicker } from "@/components/theme/ButtonStylePicker";
import { ColorPicker } from "@/components/theme/ColorPicker";
import { FontPicker } from "@/components/theme/FontPicker";
import { LivePreview } from "@/components/theme/LivePreview";
import {
  getContrastRatio,
  normalizeHex,
  suggestForegroundHex,
  suggestHoverHex,
} from "@/lib/color-utils";
import {
  DEFAULT_THEME_SETTINGS,
  type ThemeColors,
  type ThemeSettings,
} from "@/types/settings";
import { saveThemeSettingAction } from "./actions";

export function ThemeTab({
  initial,
  storeName,
  currencySymbol,
}: {
  initial: ThemeSettings;
  storeName: string;
  currencySymbol?: string;
}) {
  const router = useRouter();
  const [theme, setTheme] = React.useState<ThemeSettings>(initial);
  const [saving, setSaving] = React.useState(false);
  const [resetOpen, setResetOpen] = React.useState(false);

  const updateColor = (key: keyof ThemeColors, value: string) => {
    setTheme((prev) => ({
      ...prev,
      colors: { ...prev.colors, [key]: value },
    }));
  };

  const handlePrimaryChange = (hex: string) => {
    const norm = normalizeHex(hex);
    setTheme((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        primary: hex,
        ...(norm
          ? {
              primaryHover: suggestHoverHex(norm),
              primaryForeground: suggestForegroundHex(norm),
            }
          : {}),
      },
    }));
  };

  const handleAutoSuggest = () => {
    const norm = normalizeHex(theme.colors.primary);
    if (!norm) {
      toast.error("Enter a valid primary hex color first.");
      return;
    }
    setTheme((prev) => ({
      ...prev,
      colors: {
        ...prev.colors,
        primaryHover: suggestHoverHex(norm),
        primaryForeground: suggestForegroundHex(norm),
      },
    }));
    toast.success("Suggested hover and foreground colors from primary");
  };

  const handleSave = async () => {
    setSaving(true);
    const res = await saveThemeSettingAction(theme);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Storefront theme saved");
    router.refresh();
  };

  const handleReset = () => {
    setTheme(structuredClone(DEFAULT_THEME_SETTINGS));
    setResetOpen(false);
    toast.success("Reset to default theme (click Save Theme to publish)");
  };

  const primaryContrast = getContrastRatio(
    theme.colors.primary,
    theme.colors.primaryForeground
  );
  const bgContrast = getContrastRatio(
    theme.colors.background,
    theme.colors.foreground
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-admin-fg">
            Storefront Theme Tokens
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Customize colors, typography, and button shapes for your public
            storefront.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleAutoSuggest}
            leftIcon={<Sparkles className="h-3.5 w-3.5" />}
          >
            Auto-Suggest from Primary
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setResetOpen(true)}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Reset to Defaults
          </Button>
          <Button onClick={handleSave} loading={saving}>
            Save Theme
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Controls */}
        <div className="xl:col-span-7 space-y-6">
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h3 className="text-sm font-semibold text-admin-fg">
              Brand & Semantic Colors
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ColorPicker
                label="Primary"
                value={theme.colors.primary}
                onChange={handlePrimaryChange}
                hint="Auto-updates hover & button text"
              />
              <ColorPicker
                label="Primary Hover"
                value={theme.colors.primaryHover}
                onChange={(v) => updateColor("primaryHover", v)}
              />
              <ColorPicker
                label="Primary Foreground"
                value={theme.colors.primaryForeground}
                onChange={(v) => updateColor("primaryForeground", v)}
                warning={
                  primaryContrast < 4.5
                    ? `Low contrast (${primaryContrast.toFixed(1)}:1)`
                    : undefined
                }
              />
              <ColorPicker
                label="Accent"
                value={theme.colors.accent}
                onChange={(v) => updateColor("accent", v)}
              />
              <ColorPicker
                label="Accent Foreground"
                value={theme.colors.accentForeground}
                onChange={(v) => updateColor("accentForeground", v)}
              />
              <ColorPicker
                label="Background"
                value={theme.colors.background}
                onChange={(v) => updateColor("background", v)}
              />
              <ColorPicker
                label="Surface"
                value={theme.colors.surface}
                onChange={(v) => updateColor("surface", v)}
              />
              <ColorPicker
                label="Foreground (Text)"
                value={theme.colors.foreground}
                onChange={(v) => updateColor("foreground", v)}
                warning={
                  bgContrast < 4.5
                    ? `Low contrast vs bg (${bgContrast.toFixed(1)}:1)`
                    : undefined
                }
              />
              <ColorPicker
                label="Muted Surface"
                value={theme.colors.muted}
                onChange={(v) => updateColor("muted", v)}
              />
              <ColorPicker
                label="Muted Text"
                value={theme.colors.mutedForeground}
                onChange={(v) => updateColor("mutedForeground", v)}
              />
              <ColorPicker
                label="Border"
                value={theme.colors.border}
                onChange={(v) => updateColor("border", v)}
              />
              <ColorPicker
                label="Sale Badge"
                value={theme.colors.sale}
                onChange={(v) => updateColor("sale", v)}
              />
              <ColorPicker
                label="Success"
                value={theme.colors.success}
                onChange={(v) => updateColor("success", v)}
              />
              <ColorPicker
                label="Danger"
                value={theme.colors.danger}
                onChange={(v) => updateColor("danger", v)}
              />
            </div>
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h3 className="text-sm font-semibold text-admin-fg">
              Typography & Shape
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <FontPicker
                label="Heading font"
                variant="heading"
                value={theme.fonts.heading}
                onChange={(heading) =>
                  setTheme((prev) => ({
                    ...prev,
                    fonts: { ...prev.fonts, heading },
                  }))
                }
              />
              <FontPicker
                label="Body font"
                variant="body"
                value={theme.fonts.body}
                onChange={(body) =>
                  setTheme((prev) => ({
                    ...prev,
                    fonts: { ...prev.fonts, body },
                  }))
                }
              />
            </div>

            <ButtonStylePicker
              buttonStyle={theme.buttonStyle}
              radius={theme.radius}
              onButtonStyleChange={(buttonStyle) =>
                setTheme((prev) => ({ ...prev, buttonStyle }))
              }
              onRadiusChange={(radius) =>
                setTheme((prev) => ({ ...prev, radius }))
              }
            />
          </section>
        </div>

        {/* Live Preview */}
        <div className="xl:col-span-5">
          <div className="sticky top-20 rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm">
            <LivePreview
              theme={theme}
              storeName={storeName}
              currencySymbol={currencySymbol}
            />
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        variant="primary"
        title="Reset theme to defaults?"
        description="This replaces your unsaved color, font, and button settings with the default palette."
        confirmLabel="Reset Theme"
      />
    </div>
  );
}
