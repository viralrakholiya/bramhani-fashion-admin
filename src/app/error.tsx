"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled admin error:", error.message);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-admin-bg px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-admin-danger-bg text-admin-danger">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-2xl font-semibold text-admin-fg">
        Something went wrong
      </h1>
      <p className="mt-2 max-w-md text-sm text-admin-fg-muted">
        An unexpected error occurred while loading this page.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Button onClick={reset}>Try again</Button>
      </div>
    </div>
  );
}
