"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui";

export interface AttributePair {
  id: string;
  key: string;
  value: string;
}

const SUGGESTED_KEYS = [
  "material",
  "finish",
  "style",
  "dimensions",
  "weight",
  "origin",
  "care",
  "warranty",
];

export function AttributeEditor({
  attributes,
  onChange,
}: {
  attributes: AttributePair[];
  onChange: (next: AttributePair[]) => void;
}) {
  const existingKeys = new Set(
    attributes.map((a) => a.key.trim().toLowerCase())
  );

  const addPair = (key = "") => {
    onChange([
      ...attributes,
      { id: crypto.randomUUID(), key, value: "" },
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs font-medium text-admin-fg-muted">
          Quick-add attribute suggestions (or add any custom key below)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_KEYS.map((key) => {
            const used = existingKeys.has(key);
            return (
              <button
                key={key}
                type="button"
                disabled={used}
                onClick={() => addPair(key)}
                className="rounded-admin-sm border border-admin-border bg-admin-surface px-2.5 py-1 text-xs capitalize text-admin-fg-muted transition-colors hover:border-admin-fg-subtle hover:text-admin-fg disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
              >
                + {key}
              </button>
            );
          })}
        </div>
      </div>

      {attributes.length > 0 && (
        <div className="space-y-2">
          {attributes.map((item, idx) => (
            <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={item.key}
                onChange={(e) => {
                  const next = [...attributes];
                  next[idx] = { ...item, key: e.target.value };
                  onChange(next);
                }}
                placeholder="Attribute key (e.g. material, brand)"
                className="col-span-5 h-9 rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 text-sm text-admin-fg placeholder:text-admin-fg-subtle focus:border-admin-ring focus:outline-none"
              />
              <input
                type="text"
                value={item.value}
                onChange={(e) => {
                  const next = [...attributes];
                  next[idx] = { ...item, value: e.target.value };
                  onChange(next);
                }}
                placeholder="Value (e.g. Organic Cotton, Matte)"
                className="col-span-6 h-9 rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 text-sm text-admin-fg placeholder:text-admin-fg-subtle focus:border-admin-ring focus:outline-none"
              />
              <div className="col-span-1 flex justify-end">
                <button
                  type="button"
                  aria-label="Remove attribute"
                  onClick={() =>
                    onChange(attributes.filter((a) => a.id !== item.id))
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-admin-md text-admin-danger hover:bg-admin-danger-bg/60 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Button
        size="sm"
        variant="outline"
        onClick={() => addPair("")}
        leftIcon={<Plus className="h-3.5 w-3.5" />}
      >
        Add Custom Attribute
      </Button>
    </div>
  );
}
