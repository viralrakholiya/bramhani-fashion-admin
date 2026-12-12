"use client";

import { Toaster as SonnerToaster, toast } from "sonner";

export function ToastProvider() {
  return (
    <SonnerToaster
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        style: {
          background: "var(--admin-surface)",
          color: "var(--admin-fg)",
          border: "1px solid var(--admin-border)",
          borderRadius: "var(--admin-radius-md)",
          boxShadow: "var(--admin-shadow-md)",
        },
      }}
    />
  );
}

export { toast };
