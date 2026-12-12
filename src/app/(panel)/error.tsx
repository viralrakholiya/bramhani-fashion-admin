"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui";

export default function PanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Panel route error:", error.message);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-admin-xl border border-admin-border bg-admin-surface px-6 py-12 text-center shadow-admin-sm">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-admin-danger-bg text-admin-danger">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-xl font-semibold text-admin-fg">
        Unable to load this view
      </h2>
      <p className="mt-1.5 max-w-md text-sm text-admin-fg-muted">
        An error occurred while fetching data. Please retry or check your
        database connection.
      </p>
      <div className="mt-6">
        <Button onClick={reset}>Retry</Button>
      </div>
    </div>
  );
}
