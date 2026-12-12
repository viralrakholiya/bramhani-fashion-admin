"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  LayoutTemplate,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Modal,
  Switch,
  toast,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  HOME_SECTION_META,
  HOME_SECTION_TYPES,
  type HomeSectionType,
} from "@/types/storefront";
import type {
  HomeSectionItem,
  HomepageBuilderReferences,
} from "@/services/homepage";
import {
  addHomeSectionAction,
  deleteHomeSectionAction,
  reorderHomeSectionsAction,
  toggleHomeSectionAction,
} from "./actions";
import { SectionConfigModal } from "./SectionConfigModal";

function SortableSectionCard({
  section,
  index,
  onEdit,
  onToggle,
  onDelete,
}: {
  section: HomeSectionItem;
  index: number;
  onEdit: () => void;
  onToggle: (next: boolean) => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const meta = HOME_SECTION_META[section.type];
  const titlePreview =
    typeof section.config.title === "string" && section.config.title.trim()
      ? section.config.title.trim()
      : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 rounded-admin-xl border border-admin-border bg-admin-surface px-4 py-3.5 shadow-admin-sm transition-shadow",
        isDragging && "z-20 opacity-90 shadow-admin-lg ring-2 ring-admin-ring"
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Drag to reorder section"
          {...attributes}
          {...listeners}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface-muted/60 text-admin-fg-muted hover:text-admin-fg cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-admin-fg-subtle">
              #{index + 1}
            </span>
            <p className="font-semibold text-admin-fg">{meta.label}</p>
            <Badge variant="neutral">{section.type}</Badge>
          </div>
          <p className="mt-0.5 text-xs text-admin-fg-muted truncate">
            {titlePreview ? `Title: "${titlePreview}"` : meta.description}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch
          checked={section.isActive}
          onCheckedChange={onToggle}
          label={section.isActive ? "Visible" : "Hidden"}
        />
        <Button
          size="sm"
          variant="outline"
          onClick={onEdit}
          leftIcon={<Pencil className="h-3.5 w-3.5" />}
        >
          Configure
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Delete section"
          onClick={onDelete}
          className="text-admin-danger hover:bg-admin-danger-bg/60 hover:text-admin-danger"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function HomepageClient({
  initialSections,
  refs,
}: {
  initialSections: HomeSectionItem[];
  refs: HomepageBuilderReferences;
}) {
  const router = useRouter();
  const [sections, setSections] =
    React.useState<HomeSectionItem[]>(initialSections);
  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<HomeSectionItem | null>(null);
  const [deleteTarget, setDeleteTarget] =
    React.useState<HomeSectionItem | null>(null);
  const [busy, setBusy] = React.useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sections.findIndex((s) => s.id === active.id);
    const newIndex = sections.findIndex((s) => s.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(sections, oldIndex, newIndex);
    setSections(reordered);

    const res = await reorderHomeSectionsAction(reordered.map((s) => s.id));
    if (!res.ok) {
      toast.error(res.error);
      setSections(initialSections);
      return;
    }
    toast.success("Homepage section order saved");
    router.refresh();
  };

  const handleAdd = async (type: HomeSectionType) => {
    setBusy(true);
    const res = await addHomeSectionAction(type);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Added ${HOME_SECTION_META[type].label}`);
    setAddModalOpen(false);
    router.refresh();
  };

  const handleToggle = async (section: HomeSectionItem, next: boolean) => {
    setSections((prev) =>
      prev.map((s) => (s.id === section.id ? { ...s, isActive: next } : s))
    );
    const res = await toggleHomeSectionAction(section.id, next);
    if (!res.ok) {
      toast.error(res.error);
      setSections(initialSections);
      return;
    }
    toast.success(`Section ${next ? "enabled" : "disabled"}`);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    const res = await deleteHomeSectionAction(deleteTarget.id);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Section removed");
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
            Homepage Builder
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Add, drag to reorder, toggle visibility, and configure every section
            on your storefront homepage.
          </p>
        </div>
        <Button
          onClick={() => setAddModalOpen(true)}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Add Section
        </Button>
      </div>

      {sections.length === 0 ? (
        <EmptyState
          icon={<LayoutTemplate className="h-5 w-5" />}
          title="No homepage sections configured"
          description="Add sections to compose your storefront homepage layout."
          action={
            <Button
              onClick={() => setAddModalOpen(true)}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add First Section
            </Button>
          }
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={sections.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-3">
              {sections.map((section, idx) => (
                <SortableSectionCard
                  key={section.id}
                  section={section}
                  index={idx}
                  onEdit={() => setEditing(section)}
                  onToggle={(next) => handleToggle(section, next)}
                  onDelete={() => setDeleteTarget(section)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Homepage Section"
        description="Choose a section type matching the storefront layout contract."
        size="xl"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {HOME_SECTION_TYPES.map((type) => {
            const meta = HOME_SECTION_META[type];
            return (
              <button
                key={type}
                type="button"
                disabled={busy}
                onClick={() => handleAdd(type)}
                className="flex flex-col items-start rounded-admin-lg border border-admin-border bg-admin-surface p-3.5 text-left transition-colors hover:border-admin-fg-subtle hover:bg-admin-surface-hover cursor-pointer disabled:opacity-50"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-admin-fg">
                    {meta.label}
                  </span>
                  <Badge variant="neutral">{type}</Badge>
                </div>
                <p className="mt-1 text-xs text-admin-fg-muted">
                  {meta.description}
                </p>
              </button>
            );
          })}
        </div>
      </Modal>

      <SectionConfigModal
        key={editing?.id ?? "none"}
        section={editing}
        refs={refs}
        onClose={() => setEditing(null)}
        onSaved={() => router.refresh()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Remove homepage section?"
        description="This removes the section block from your storefront homepage layout."
        confirmLabel="Remove Section"
      />
    </div>
  );
}
