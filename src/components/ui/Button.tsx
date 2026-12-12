"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-admin-primary text-admin-primary-fg border-transparent shadow-admin-sm hover:bg-admin-primary-hover",
  secondary:
    "bg-admin-surface-muted text-admin-fg border-admin-border hover:bg-admin-surface-hover",
  outline:
    "bg-admin-surface text-admin-fg border-admin-border-strong hover:bg-admin-surface-hover hover:border-admin-fg-subtle",
  ghost:
    "bg-transparent text-admin-fg-muted border-transparent hover:bg-admin-surface-hover hover:text-admin-fg",
  danger:
    "bg-admin-danger text-admin-primary-fg border-transparent shadow-admin-sm hover:bg-admin-danger-hover",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-admin-sm",
  md: "h-9 px-4 text-sm gap-2 rounded-admin-md",
  lg: "h-11 px-5 text-sm gap-2 rounded-admin-md",
  icon: "h-9 w-9 p-0 rounded-admin-md",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          "relative inline-flex items-center justify-center border font-medium whitespace-nowrap select-none",
          "transition-all duration-150 ease-out",
          "active:scale-[0.98] disabled:active:scale-100",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring focus-visible:ring-offset-2 focus-visible:ring-offset-admin-surface",
          "disabled:pointer-events-none disabled:opacity-50",
          "cursor-pointer",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children && <span>{children}</span>}
        {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = "Button";
