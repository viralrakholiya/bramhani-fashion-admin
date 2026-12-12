import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-admin-bg px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-admin-surface-muted text-admin-fg-muted">
        <FileQuestion className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-2xl font-semibold text-admin-fg">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-admin-fg-muted">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-9 items-center justify-center rounded-admin-md bg-admin-primary px-4 text-sm font-medium text-admin-primary-fg shadow-admin-sm transition-colors hover:bg-admin-primary-hover"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
