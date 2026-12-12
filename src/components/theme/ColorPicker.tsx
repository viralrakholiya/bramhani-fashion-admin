"use client";

import * as React from "react";
import { normalizeHex } from "@/lib/color-utils";
import { cn } from "@/lib/utils";

export interface ColorPickerProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  hint?: string;
  warning?: string;
  className?: string;
}

export function ColorPicker({
  label,
  value,
  onChange,
  hint,
  warning,
  className,
}: ColorPickerProps) {
  const id = React.useId();
  const safeColor = normalizeHex(value) ?? "#18181b";

  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-xs font-medium text-admin-fg">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={safeColor}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} color swatch`}
          className="h-9 w-11 shrink-0 cursor-pointer rounded-admin-md border border-admin-border-strong bg-admin-surface p-0.5"
        />
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#000000"
          className={cn(
            "h-9 w-full rounded-admin-md border bg-admin-surface px-2.5 font-mono text-xs text-admin-fg shadow-admin-sm focus:outline-none focus:ring-2 focus:ring-admin-ring",
            warning ? "border-admin-warning" : "border-admin-border-strong"
          )}
        />
      </div>
      {warning ? (
        <p className="text-[11px] text-admin-warning">{warning}</p>
      ) : hint ? (
        <p className="text-[11px] text-admin-fg-muted">{hint}</p>
      ) : null}
    </div>
  );
}
