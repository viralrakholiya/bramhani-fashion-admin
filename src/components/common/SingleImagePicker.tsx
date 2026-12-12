"use client";

import * as React from "react";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { Button, toast } from "@/components/ui";
import { cn } from "@/lib/utils";

export interface SingleImagePickerProps {
  value?: string | null;
  onChange: (url: string) => void;
  folder: "categories" | "collections" | "banners" | "brand" | "general";
  label?: string;
  aspectClass?: string;
}

export function SingleImagePicker({
  value,
  onChange,
  folder,
  label = "Upload image",
  aspectClass = "h-36",
}: SingleImagePickerProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);

  const uploadFile = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Upload failed");
        return;
      }
      onChange(data.url);
      toast.success("Image uploaded");
    } catch {
      toast.error("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) {
      void uploadFile(file);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {value ? (
        <div
          className={cn(
            "group relative overflow-hidden rounded-admin-lg border border-admin-border bg-admin-surface-muted",
            aspectClass
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt={label}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-admin-overlay opacity-0 transition-opacity group-hover:opacity-100">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => inputRef.current?.click()}
              loading={uploading}
              leftIcon={<Upload className="h-3.5 w-3.5" />}
            >
              Replace
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => onChange("")}
              disabled={uploading}
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => !uploading && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-admin-lg border border-dashed px-4 py-6 text-center transition-colors cursor-pointer",
            aspectClass,
            dragOver
              ? "border-admin-primary bg-admin-primary-soft"
              : "border-admin-border-strong bg-admin-surface-muted/40 hover:border-admin-fg-subtle hover:bg-admin-surface-hover"
          )}
        >
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin text-admin-fg-muted" />
          ) : (
            <ImagePlus className="h-5 w-5 text-admin-fg-subtle" />
          )}
          <p className="mt-2 text-xs font-medium text-admin-fg">
            {uploading ? "Processing & uploading..." : label}
          </p>
          <p className="mt-0.5 text-[11px] text-admin-fg-muted">
            JPG, PNG, WEBP, AVIF up to 5 MB
          </p>
        </div>
      )}
    </div>
  );
}
