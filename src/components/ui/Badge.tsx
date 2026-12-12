import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "accent";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "bg-admin-surface-muted text-admin-fg-muted border-admin-border",
  success: "bg-admin-success-bg text-admin-success border-transparent",
  warning: "bg-admin-warning-bg text-admin-warning border-transparent",
  danger: "bg-admin-danger-bg text-admin-danger border-transparent",
  info: "bg-admin-info-bg text-admin-info border-transparent",
  accent: "bg-admin-accent text-admin-accent-fg border-transparent",
};

const dotClasses: Record<BadgeVariant, string> = {
  neutral: "bg-admin-fg-subtle",
  success: "bg-admin-success",
  warning: "bg-admin-warning",
  danger: "bg-admin-danger",
  info: "bg-admin-info",
  accent: "bg-admin-accent-fg",
};

export function Badge({
  className,
  variant = "neutral",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn("h-1.5 w-1.5 rounded-full", dotClasses[variant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
