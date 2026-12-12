"use client";

import * as React from "react";
import { Grid2X2Plus, Plus, Trash2, X } from "lucide-react";
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  toast,
} from "@/components/ui";
import type { ProductVariantInput } from "@/services/products";

export interface VariantRow extends ProductVariantInput {
  clientId: string;
}

interface ColorEntry {
  name: string;
  hex: string;
}

const PRESET_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Standard", "One Size"];

export function VariantEditor({
  variants,
  onChange,
  baseSku,
}: {
  variants: VariantRow[];
  onChange: (next: VariantRow[]) => void;
  baseSku?: string;
}) {
  const [sizes, setSizes] = React.useState<string[]>(() => {
    const existing = Array.from(
      new Set(variants.map((v) => v.size?.trim()).filter(Boolean) as string[])
    );
    return existing;
  });

  const [colors, setColors] = React.useState<ColorEntry[]>(() => {
    const map = new Map<string, string>();
    for (const v of variants) {
      const name = v.color?.trim();
      if (name && !map.has(name)) {
        map.set(name, v.colorHex?.trim() || "#18181b");
      }
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  });

  const [customSize, setCustomSize] = React.useState("");
  const [newColorName, setNewColorName] = React.useState("");
  const [newColorHex, setNewColorHex] = React.useState("#18181b");
  const [bulkStock, setBulkStock] = React.useState("");

  const addSize = (size: string) => {
    const trimmed = size.trim();
    if (!trimmed) return;
    if (!sizes.includes(trimmed)) {
      setSizes((prev) => [...prev, trimmed]);
    }
    setCustomSize("");
  };

  const removeSize = (size: string) => {
    setSizes((prev) => prev.filter((s) => s !== size));
  };

  const addColor = () => {
    const trimmed = newColorName.trim();
    if (!trimmed) return;
    if (colors.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.error(`Colour "${trimmed}" is already added.`);
      return;
    }
    setColors((prev) => [...prev, { name: trimmed, hex: newColorHex }]);
    setNewColorName("");
  };

  const removeColor = (name: string) => {
    setColors((prev) => prev.filter((c) => c.name !== name));
  };

  const buildMatrix = () => {
    if (sizes.length === 0 && colors.length === 0) {
      toast.error("Add at least one size or colour to generate variants.");
      return;
    }

    const sizeList: Array<string | null> = sizes.length > 0 ? sizes : [null];
    const colorList: Array<ColorEntry | null> =
      colors.length > 0 ? colors : [null];

    const existingMap = new Map<string, VariantRow>();
    for (const v of variants) {
      const key = `${(v.size ?? "").trim().toLowerCase()}::${(v.color ?? "").trim().toLowerCase()}`;
      existingMap.set(key, v);
    }

    const nextRows: VariantRow[] = [];
    for (const s of sizeList) {
      for (const c of colorList) {
        const key = `${(s ?? "").toLowerCase()}::${(c?.name ?? "").toLowerCase()}`;
        const existing = existingMap.get(key);
        if (existing) {
          nextRows.push({
            ...existing,
            colorHex: c?.hex ?? existing.colorHex ?? null,
          });
        } else {
          const skuParts = [
            baseSku?.trim(),
            c?.name?.slice(0, 3).toUpperCase(),
            s?.toUpperCase().replace(/\s+/g, ""),
          ].filter(Boolean);
          nextRows.push({
            clientId: crypto.randomUUID(),
            size: s,
            color: c?.name ?? null,
            colorHex: c?.hex ?? null,
            sku: skuParts.length > 1 ? skuParts.join("-") : "",
            price: null,
            stock: 0,
          });
        }
      }
    }

    onChange(nextRows);
    toast.success(`Matrix updated (${nextRows.length} variants)`);
  };

  const addSingleVariant = () => {
    onChange([
      ...variants,
      {
        clientId: crypto.randomUUID(),
        size: "",
        color: "",
        colorHex: "",
        sku: "",
        price: null,
        stock: 0,
      },
    ]);
  };

  const applyBulkStock = () => {
    const qty = Number(bulkStock);
    if (!Number.isInteger(qty) || qty < 0) {
      toast.error("Enter a valid non-negative integer for stock.");
      return;
    }
    onChange(variants.map((v) => ({ ...v, stock: qty })));
    setBulkStock("");
    toast.success(`Set stock to ${qty} for all variants`);
  };

  return (
    <div className="space-y-5">
      {/* Matrix builder */}
      <div className="rounded-admin-lg border border-admin-border bg-admin-surface-muted/40 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-admin-fg">
              Size × Colour Matrix Builder
            </h3>
            <p className="text-xs text-admin-fg-muted">
              Select sizes and colours, then generate or sync combinations while
              preserving existing stock and pricing.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={buildMatrix}
            leftIcon={<Grid2X2Plus className="h-3.5 w-3.5" />}
          >
            Sync Matrix
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Sizes */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-admin-fg">Sizes</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_SIZES.map((preset) => {
                const selected = sizes.includes(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      selected ? removeSize(preset) : addSize(preset)
                    }
                    className={`rounded-admin-sm border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? "border-admin-primary bg-admin-primary text-admin-primary-fg"
                        : "border-admin-border bg-admin-surface text-admin-fg-muted hover:text-admin-fg"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSize(customSize);
                  }
                }}
                placeholder="Custom size or option (e.g. 250ml, Standard, 38)..."
                className="h-8 flex-1 rounded-admin-sm border border-admin-border-strong bg-admin-surface px-2.5 text-xs text-admin-fg placeholder:text-admin-fg-subtle focus:border-admin-ring focus:outline-none"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => addSize(customSize)}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add
              </Button>
            </div>

            {sizes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {sizes.map((s) => (
                  <Badge key={s} variant="neutral" className="gap-1 pr-1">
                    <span>{s}</span>
                    <button
                      type="button"
                      onClick={() => removeSize(s)}
                      aria-label={`Remove size ${s}`}
                      className="rounded-full p-0.5 hover:bg-admin-surface-hover cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Colours */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-admin-fg">Colours</p>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={newColorHex}
                onChange={(e) => setNewColorHex(e.target.value)}
                aria-label="Pick colour swatch"
                className="h-8 w-10 shrink-0 cursor-pointer rounded-admin-sm border border-admin-border bg-admin-surface p-0.5"
              />
              <input
                type="text"
                value={newColorName}
                onChange={(e) => setNewColorName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addColor();
                  }
                }}
                placeholder="Colour or finish (e.g. Ivory, Slate)..."
                className="h-8 flex-1 rounded-admin-sm border border-admin-border-strong bg-admin-surface px-2.5 text-xs text-admin-fg placeholder:text-admin-fg-subtle focus:border-admin-ring focus:outline-none"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={addColor}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add
              </Button>
            </div>

            {colors.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {colors.map((c) => (
                  <Badge key={c.name} variant="neutral" className="gap-1.5 pr-1">
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-admin-border-strong"
                      style={{ backgroundColor: c.hex }}
                      aria-hidden="true"
                    />
                    <span>{c.name}</span>
                    <button
                      type="button"
                      onClick={() => removeColor(c.name)}
                      aria-label={`Remove colour ${c.name}`}
                      className="rounded-full p-0.5 hover:bg-admin-surface-hover cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Variants table */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-admin-fg-muted">
          {variants.length} variant{variants.length === 1 ? "" : "s"}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {variants.length > 0 && (
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                value={bulkStock}
                onChange={(e) => setBulkStock(e.target.value)}
                placeholder="Bulk stock"
                className="h-8 w-24 rounded-admin-sm border border-admin-border-strong bg-admin-surface px-2.5 text-xs text-admin-fg focus:border-admin-ring focus:outline-none"
              />
              <Button size="sm" variant="outline" onClick={applyBulkStock}>
                Apply All
              </Button>
            </div>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={addSingleVariant}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            Add Row
          </Button>
        </div>
      </div>

      {variants.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Size</TableHead>
              <TableHead>Colour</TableHead>
              <TableHead>Swatch</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Price Override</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {variants.map((v, idx) => (
              <TableRow key={v.clientId}>
                <TableCell className="py-2">
                  <input
                    type="text"
                    value={v.size ?? ""}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, size: e.target.value };
                      onChange(next);
                    }}
                    placeholder="—"
                    className="h-8 w-20 rounded-admin-sm border border-admin-border bg-admin-surface px-2 text-xs text-admin-fg focus:border-admin-ring focus:outline-none"
                  />
                </TableCell>
                <TableCell className="py-2">
                  <input
                    type="text"
                    value={v.color ?? ""}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, color: e.target.value };
                      onChange(next);
                    }}
                    placeholder="—"
                    className="h-8 w-28 rounded-admin-sm border border-admin-border bg-admin-surface px-2 text-xs text-admin-fg focus:border-admin-ring focus:outline-none"
                  />
                </TableCell>
                <TableCell className="py-2">
                  <input
                    type="color"
                    value={v.colorHex || "#18181b"}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, colorHex: e.target.value };
                      onChange(next);
                    }}
                    className="h-7 w-9 cursor-pointer rounded border border-admin-border bg-admin-surface p-0.5"
                  />
                </TableCell>
                <TableCell className="py-2">
                  <input
                    type="text"
                    value={v.sku ?? ""}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, sku: e.target.value };
                      onChange(next);
                    }}
                    placeholder="Optional SKU"
                    className="h-8 w-32 rounded-admin-sm border border-admin-border bg-admin-surface px-2 text-xs text-admin-fg focus:border-admin-ring focus:outline-none"
                  />
                </TableCell>
                <TableCell className="py-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={v.price ?? ""}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const next = [...variants];
                      next[idx] = {
                        ...v,
                        price: raw === "" ? null : Number(raw),
                      };
                      onChange(next);
                    }}
                    placeholder="Base price"
                    className="h-8 w-24 rounded-admin-sm border border-admin-border bg-admin-surface px-2 text-xs text-admin-fg focus:border-admin-ring focus:outline-none"
                  />
                </TableCell>
                <TableCell className="py-2">
                  <input
                    type="number"
                    min={0}
                    value={v.stock}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = {
                        ...v,
                        stock: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      };
                      onChange(next);
                    }}
                    className="h-8 w-20 rounded-admin-sm border border-admin-border bg-admin-surface px-2 text-xs text-admin-fg focus:border-admin-ring focus:outline-none"
                  />
                </TableCell>
                <TableCell className="py-2 text-right">
                  <button
                    type="button"
                    aria-label="Remove variant"
                    onClick={() =>
                      onChange(
                        variants.filter((row) => row.clientId !== v.clientId)
                      )
                    }
                    className="inline-flex h-7 w-7 items-center justify-center rounded-admin-sm text-admin-danger hover:bg-admin-danger-bg/60 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
