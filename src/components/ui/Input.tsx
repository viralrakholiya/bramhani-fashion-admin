"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftAdornment?: React.ReactNode;
  rightAdornment?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      error,
      hint,
      id,
      leftAdornment,
      rightAdornment,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-admin-fg"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftAdornment && (
            <span className="pointer-events-none absolute left-3 flex items-center text-admin-fg-subtle">
              {leftAdornment}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={
              error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
            }
            className={cn(
              "flex h-9 w-full rounded-admin-md border bg-admin-surface px-3 py-1.5 text-sm text-admin-fg shadow-admin-sm",
              "placeholder:text-admin-fg-subtle",
              "transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring focus-visible:border-admin-ring",
              "disabled:cursor-not-allowed disabled:bg-admin-surface-muted disabled:opacity-60",
              error
                ? "border-admin-danger focus-visible:ring-admin-danger"
                : "border-admin-border-strong hover:border-admin-fg-subtle",
              leftAdornment && "pl-9",
              rightAdornment && "pr-9",
              className
            )}
            {...props}
          />
          {rightAdornment && (
            <span className="absolute right-3 flex items-center text-admin-fg-subtle">
              {rightAdornment}
            </span>
          )}
        </div>
        {error ? (
          <p id={`${inputId}-error`} className="text-xs text-admin-danger">
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="text-xs text-admin-fg-muted">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
