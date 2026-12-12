import { Skeleton, TableSkeleton } from "@/components/ui";

export default function PanelLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 w-full" rounded="lg" />
        <Skeleton className="h-28 w-full" rounded="lg" />
        <Skeleton className="h-28 w-full" rounded="lg" />
        <Skeleton className="h-28 w-full" rounded="lg" />
      </div>
      <TableSkeleton rows={6} columns={5} />
    </div>
  );
}
