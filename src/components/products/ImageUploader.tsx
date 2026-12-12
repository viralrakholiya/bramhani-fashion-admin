"use client";

import * as React from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ImagePlus, Link2, Loader2, Trash2 } from "lucide-react";
import { Badge, Button, toast } from "@/components/ui";
import { cn } from "@/lib/utils";
import { isSafeImageUrl } from "@/lib/validation";
import type { ProductImageInput } from "@/services/products";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export interface ImageItem extends ProductImageInput {
  clientId: string;
}

function SortableImageCard({
  item,
  index,
  availableColors,
  onChange,
  onRemove,
}: {
  item: ImageItem;
  index: number;
  availableColors: string[];
  onChange: (updated: ImageItem) => void;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.clientId });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const colorListId = React.useId();

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-col overflow-hidden rounded-admin-lg border border-admin-border bg-admin-surface shadow-admin-sm transition-shadow",
        isDragging && "z-20 opacity-85 shadow-admin-lg ring-2 ring-admin-ring"
      )}
    >
      <div className="relative aspect-[4/3] w-full bg-admin-surface-muted overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.url}
          alt={item.alt || `Product image ${index + 1}`}
          className="h-full w-full object-cover"
        />

        <div className="absolute left-2 top-2 flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Drag to reorder image"
            {...attributes}
            {...listeners}
            className="inline-flex h-7 w-7 items-center justify-center rounded-admin-sm bg-admin-surface/90 text-admin-fg shadow-admin-sm hover:bg-admin-surface cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
          {index === 0 && <Badge variant="accent">Primary</Badge>}
        </div>

        <button
          type="button"
          aria-label="Remove image"
          onClick={onRemove}
          className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-admin-sm bg-admin-surface/90 text-admin-danger shadow-admin-sm hover:bg-admin-danger hover:text-admin-primary-fg cursor-pointer transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-2 p-2.5">
        <input
          type="text"
          value={item.alt ?? ""}
          onChange={(e) => onChange({ ...item, alt: e.target.value })}
          placeholder="Alt text (accessibility / SEO)"
          className="h-8 w-full rounded-admin-sm border border-admin-border bg-admin-surface px-2.5 text-xs text-admin-fg placeholder:text-admin-fg-subtle focus:border-admin-ring focus:outline-none"
        />
        <div>
          <input
            type="text"
            list={colorListId}
            value={item.color ?? ""}
            onChange={(e) => onChange({ ...item, color: e.target.value })}
            placeholder="Assign to colour (optional)"
            className="h-8 w-full rounded-admin-sm border border-admin-border bg-admin-surface px-2.5 text-xs text-admin-fg placeholder:text-admin-fg-subtle focus:border-admin-ring focus:outline-none"
          />
          {availableColors.length > 0 && (
            <datalist id={colorListId}>
              {availableColors.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          )}
        </div>
      </div>
    </div>
  );
}

export function ImageUploader({
  images,
  onChange,
  availableColors,
}: {
  images: ImageItem[];
  onChange: (next: ImageItem[]) => void;
  availableColors: string[];
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploadingCount, setUploadingCount] = React.useState(0);
  const [dragOver, setDragOver] = React.useState(false);
  const [urlInput, setUrlInput] = React.useState("");

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!isSafeImageUrl(trimmed)) {
      toast.error("Enter a valid https:// URL or /uploads/... image path.");
      return;
    }
    const next = [
      ...images,
      {
        clientId: crypto.randomUUID(),
        url: trimmed,
        alt: "",
        color: "",
        sortOrder: images.length,
      },
    ];
    onChange(next);
    setUrlInput("");
    toast.success("Image URL added");
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    const validFiles: File[] = [];
    for (const f of files) {
      if (!ALLOWED_TYPES.has(f.type.toLowerCase())) {
        toast.error(`${f.name}: Only JPG, PNG, WEBP, or AVIF images are allowed.`);
        continue;
      }
      if (f.size > MAX_BYTES) {
        toast.error(`${f.name}: Exceeds 5 MB file size limit.`);
        continue;
      }
      validFiles.push(f);
    }

    if (validFiles.length === 0) return;

    setUploadingCount((c) => c + validFiles.length);
    const uploaded: ImageItem[] = [];

    for (const file of validFiles) {
      try {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "products");

        const res = await fetch("/api/upload", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(`${file.name}: ${data.error || "Upload failed"}`);
        } else {
          uploaded.push({
            clientId: crypto.randomUUID(),
            url: data.url,
            alt: "",
            color: "",
            sortOrder: images.length + uploaded.length,
          });
        }
      } catch {
        toast.error(`${file.name}: Network error while uploading.`);
      } finally {
        setUploadingCount((c) => Math.max(0, c - 1));
      }
    }

    if (uploaded.length > 0) {
      const merged = [...images, ...uploaded].map((item, idx) => ({
        ...item,
        sortOrder: idx,
      }));
      onChange(merged);
      toast.success(
        `Uploaded ${uploaded.length} image${uploaded.length > 1 ? "s" : ""}`
      );
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = images.findIndex((i) => i.clientId === active.id);
    const newIndex = images.findIndex((i) => i.clientId === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(images, oldIndex, newIndex).map(
      (item, idx) => ({
        ...item,
        sortOrder: idx,
      })
    );
    onChange(reordered);
  };

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-admin-xl border-2 border-dashed px-6 py-7 text-center transition-colors cursor-pointer",
          dragOver
            ? "border-admin-primary bg-admin-primary-soft"
            : "border-admin-border-strong bg-admin-surface-muted/40 hover:border-admin-fg-subtle hover:bg-admin-surface-hover"
        )}
      >
        {uploadingCount > 0 ? (
          <Loader2 className="h-6 w-6 animate-spin text-admin-fg-muted" />
        ) : (
          <ImagePlus className="h-6 w-6 text-admin-fg-subtle" />
        )}
        <p className="mt-2 text-sm font-medium text-admin-fg">
          {uploadingCount > 0
            ? `Optimizing and uploading ${uploadingCount} image${uploadingCount > 1 ? "s" : ""}...`
            : "Drag & drop product images or click to browse"}
        </p>
        <p className="mt-1 text-xs text-admin-fg-muted">
          JPG, PNG, WEBP, AVIF up to 5 MB each. Drag cards below to reorder.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-admin-fg-subtle" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="Or paste image URL (https://...)"
            aria-label="Paste product image URL"
            className="h-9 w-full rounded-admin-md border border-admin-border-strong bg-admin-surface pl-8 pr-3 text-xs text-admin-fg placeholder:text-admin-fg-subtle focus:border-admin-ring focus:outline-none"
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleAddUrl}
          disabled={!urlInput.trim()}
        >
          Add URL
        </Button>
      </div>

      {images.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={images.map((i) => i.clientId)}
            strategy={rectSortingStrategy}
          >
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {images.map((img, idx) => (
                <SortableImageCard
                  key={img.clientId}
                  item={img}
                  index={idx}
                  availableColors={availableColors}
                  onChange={(updated) => {
                    onChange(
                      images.map((i) =>
                        i.clientId === updated.clientId ? updated : i
                      )
                    );
                  }}
                  onRemove={() => {
                    onChange(
                      images
                        .filter((i) => i.clientId !== img.clientId)
                        .map((item, newIdx) => ({ ...item, sortOrder: newIdx }))
                    );
                  }}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
