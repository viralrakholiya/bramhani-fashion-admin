"use client";

import { Select } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { StoreButtonStyle } from "@/types/settings";

const BUTTON_STYLES: Array<{
  value: StoreButtonStyle;
  label: string;
  radiusClass: string;
}> = [
  { value: "square", label: "Square", radiusClass: "rounded-none" },
  { value: "rounded", label: "Rounded", radiusClass: "rounded-md" },
  { value: "pill", label: "Pill", radiusClass: "rounded-full" },
];

const RADIUS_OPTIONS = [
  { label: "Sharp (0px)", value: "0px" },
  { label: "Subtle (0.25rem)", value: "0.25rem" },
  { label: "Medium (0.375rem)", value: "0.375rem" },
  { label: "Soft (0.5rem)", value: "0.5rem" },
  { label: "Large (0.75rem)", value: "0.75rem" },
];

export function ButtonStylePicker({
  buttonStyle,
  radius,
  onButtonStyleChange,
  onRadiusChange,
}: {
  buttonStyle: StoreButtonStyle;
  radius: string;
  onButtonStyleChange: (style: StoreButtonStyle) => void;
  onRadiusChange: (radius: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs font-medium text-admin-fg">Button style</p>
        <div className="grid grid-cols-3 gap-2.5">
          {BUTTON_STYLES.map((opt) => {
            const active = buttonStyle === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onButtonStyleChange(opt.value)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-admin-lg border p-3 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-admin-primary bg-admin-primary-soft text-admin-fg"
                    : "border-admin-border bg-admin-surface text-admin-fg-muted hover:border-admin-fg-subtle"
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-7 w-16 items-center justify-center bg-admin-primary text-[10px] text-admin-primary-fg",
                    opt.radiusClass
                  )}
                >
                  Shop
                </span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Select
        label="Card & Input Border Radius"
        value={radius}
        onChange={(e) => onRadiusChange(e.target.value)}
        options={RADIUS_OPTIONS}
      />
    </div>
  );
}
