"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import {
  Badge,
  Button,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  toast,
} from "@/components/ui";
import type { CsvImportResult } from "@/services/product-import";
import { importProductsCsvAction } from "../actions";

export function ImportClient() {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = React.useState("");
  const [csvText, setCsvText] = React.useState("");
  const [updateExistingBySku, setUpdateExistingBySku] = React.useState(true);
  const [importing, setImporting] = React.useState(false);
  const [result, setResult] = React.useState<CsvImportResult | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      toast.error("Please upload a .csv file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("CSV file exceeds the 5 MB limit.");
      return;
    }
    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
    setResult(null);
  };

  const handleImport = async () => {
    if (!csvText.trim()) {
      toast.error("Select a CSV file first.");
      return;
    }
    setImporting(true);
    const res = await importProductsCsvAction({
      csvText,
      updateExistingBySku,
    });
    setImporting(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    setResult(res.result);
    if (res.result.errorCount === 0) {
      toast.success(
        `Imported ${res.result.createdCount} created, ${res.result.updatedCount} updated`
      );
    } else {
      toast.warning(
        `Processed ${res.result.totalRows} rows with ${res.result.errorCount} error(s)`
      );
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/products"
            aria-label="Back to products"
            className="inline-flex h-9 w-9 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
              Bulk Import Products (CSV)
            </h1>
            <p className="mt-0.5 text-sm text-admin-fg-muted">
              Download the template, upload a CSV file, and review row-by-row
              validation results.
            </p>
          </div>
        </div>

        <a
          href="/api/export?type=product-template"
          className="inline-flex h-9 items-center justify-center gap-2 rounded-admin-md border border-admin-border-strong bg-admin-surface px-3.5 text-sm font-medium text-admin-fg shadow-admin-sm transition-colors hover:bg-admin-surface-hover"
        >
          <Download className="h-4 w-4" />
          <span>Download Template CSV</span>
        </a>
      </div>

      <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-6 shadow-admin-sm space-y-5">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            void handleFileChange(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        <div
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className="flex flex-col items-center justify-center rounded-admin-xl border-2 border-dashed border-admin-border-strong bg-admin-surface-muted/40 px-6 py-10 text-center transition-colors hover:border-admin-fg-subtle hover:bg-admin-surface-hover cursor-pointer"
        >
          <FileSpreadsheet className="h-7 w-7 text-admin-fg-subtle" />
          <p className="mt-2 text-sm font-medium text-admin-fg">
            {fileName ? `Selected: ${fileName}` : "Click to choose a .csv file"}
          </p>
          <p className="mt-1 text-xs text-admin-fg-muted">
            Required columns: <code>title</code>, <code>price</code>. Max
            2,000 rows / 5 MB.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-admin-lg border border-admin-border bg-admin-surface-muted/40 p-4">
          <Switch
            checked={updateExistingBySku}
            onCheckedChange={setUpdateExistingBySku}
            label="Update existing products by SKU"
            description="When enabled, rows matching an existing product SKU update that product instead of failing."
          />

          <Button
            onClick={handleImport}
            loading={importing}
            disabled={!csvText}
            leftIcon={<Upload className="h-4 w-4" />}
          >
            Run Import
          </Button>
        </div>
      </section>

      {result && (
        <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-6 shadow-admin-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-admin-fg">
              Import Summary
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">Total: {result.totalRows}</Badge>
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" />
                Created: {result.createdCount}
              </Badge>
              <Badge variant="info">Updated: {result.updatedCount}</Badge>
              <Badge variant={result.errorCount > 0 ? "danger" : "neutral"}>
                <AlertCircle className="h-3 w-3" />
                Errors: {result.errorCount}
              </Badge>
            </div>
          </div>

          {result.errors.length === 0 ? (
            <p className="rounded-admin-md border border-admin-success/30 bg-admin-success-bg px-4 py-3 text-sm text-admin-success">
              All {result.totalRows} rows passed validation and were imported
              cleanly.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-admin-fg-muted">
                The rows below failed validation and were skipped. Fix them in
                your CSV and re-run with &ldquo;Update existing products by
                SKU&rdquo; enabled.
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Row</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Error</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.errors.map((err) => (
                    <TableRow key={`${err.row}-${err.sku}`}>
                      <TableCell className="font-mono text-xs">
                        #{err.row}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {err.sku || "—"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {err.title || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-admin-danger">
                        {err.message}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
