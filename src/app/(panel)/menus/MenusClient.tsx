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
  Image as ImageIcon,
  Menu as MenuIcon,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Tabs,
  toast,
} from "@/components/ui";
import { FormField } from "@/components/common/FormField";
import { SingleImagePicker } from "@/components/common/SingleImagePicker";
import { cn } from "@/lib/utils";
import type { MenuItemNode, MenuWithTree } from "@/services/menus";
import {
  deleteMenuItemAction,
  reorderMenuItemsAction,
  saveMenuItemAction,
} from "./actions";

function SortableMenuRow({
  item,
  depth,
  onAddChild,
  onEdit,
  onDelete,
  onReorderChildren,
}: {
  item: MenuItemNode;
  depth: number;
  onAddChild: (parent: MenuItemNode) => void;
  onEdit: (item: MenuItemNode) => void;
  onDelete: (item: MenuItemNode) => void;
  onReorderChildren: (orderedIds: string[]) => Promise<void>;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const childSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleChildDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = item.children.findIndex((c) => c.id === active.id);
    const newIndex = item.children.findIndex((c) => c.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(item.children, oldIndex, newIndex);
    await onReorderChildren(reordered.map((c) => c.id));
  };

  return (
    <div ref={setNodeRef} style={style} className="space-y-2">
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 rounded-admin-lg border border-admin-border bg-admin-surface px-3.5 py-2.5 shadow-admin-sm",
          isDragging && "z-20 opacity-90 shadow-admin-lg ring-2 ring-admin-ring"
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            aria-label="Drag to reorder item"
            {...attributes}
            {...listeners}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-admin-sm text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>

          {item.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image}
              alt={item.label}
              className="h-8 w-8 shrink-0 rounded border border-admin-border object-cover"
            />
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm text-admin-fg truncate">
                {item.label}
              </span>
              {depth === 1 && (
                <Badge variant="neutral">Column / Sub-item</Badge>
              )}
              {depth >= 2 && <Badge variant="info">Link</Badge>}
            </div>
            <p className="text-xs text-admin-fg-muted truncate">{item.link}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {depth < 2 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onAddChild(item)}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              {depth === 0 ? "Add Column / Sub" : "Add Link"}
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Edit ${item.label}`}
            onClick={() => onEdit(item)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Delete ${item.label}`}
            onClick={() => onDelete(item)}
            className="text-admin-danger hover:bg-admin-danger-bg/60 hover:text-admin-danger"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {item.children.length > 0 && (
        <div className="ml-6 border-l-2 border-admin-border pl-4 space-y-2">
          <DndContext
            sensors={childSensors}
            collisionDetection={closestCenter}
            onDragEnd={handleChildDragEnd}
          >
            <SortableContext
              items={item.children.map((c) => c.id)}
              strategy={verticalListSortingStrategy}
            >
              {item.children.map((child) => (
                <SortableMenuRow
                  key={child.id}
                  item={child}
                  depth={depth + 1}
                  onAddChild={onAddChild}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onReorderChildren={onReorderChildren}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}
    </div>
  );
}

const MENU_TAB_LABELS: Record<string, string> = {
  header: "Header Mega-Menu",
  "footer-1": "Footer Column 1",
  "footer-2": "Footer Column 2",
};

export function MenusClient({ menus }: { menus: MenuWithTree[] }) {
  const router = useRouter();
  const [activeMenuName, setActiveMenuName] = React.useState(
    menus[0]?.name ?? "header"
  );

  const activeMenu = React.useMemo(
    () => menus.find((m) => m.name === activeMenuName) ?? menus[0],
    [menus, activeMenuName]
  );

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<MenuItemNode | null>(null);
  const [parentTarget, setParentTarget] = React.useState<MenuItemNode | null>(
    null
  );
  const [label, setLabel] = React.useState("");
  const [link, setLink] = React.useState("");
  const [image, setImage] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<MenuItemNode | null>(
    null
  );
  const [deleting, setDeleting] = React.useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const openCreateRoot = () => {
    setEditing(null);
    setParentTarget(null);
    setLabel("");
    setLink("/collections/all");
    setImage("");
    setModalOpen(true);
  };

  const openAddChild = (parent: MenuItemNode) => {
    setEditing(null);
    setParentTarget(parent);
    setLabel("");
    setLink("/collections/all");
    setImage("");
    setModalOpen(true);
  };

  const openEdit = (item: MenuItemNode) => {
    setEditing(item);
    setParentTarget(null);
    setLabel(item.label);
    setLink(item.link);
    setImage(item.image ?? "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMenu) return;

    setSaving(true);
    const res = await saveMenuItemAction(editing?.id ?? null, {
      menuId: activeMenu.id,
      parentId: editing ? editing.parentId : parentTarget?.id ?? null,
      label,
      link,
      image: image || null,
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(editing ? "Menu item updated" : "Menu item added");
    setModalOpen(false);
    router.refresh();
  };

  const handleReorder = async (orderedIds: string[]) => {
    const res = await reorderMenuItemsAction(orderedIds);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Menu order saved");
    router.refresh();
  };

  const handleRootDragEnd = async (event: DragEndEvent) => {
    if (!activeMenu) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = activeMenu.items.findIndex((i) => i.id === active.id);
    const newIndex = activeMenu.items.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(activeMenu.items, oldIndex, newIndex);
    await handleReorder(reordered.map((i) => i.id));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteMenuItemAction(deleteTarget.id);
    setDeleting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Menu item deleted");
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
            Navigation Menus
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Configure header mega-menus (with optional featured images &
            columns) and footer navigation links.
          </p>
        </div>
        <Button
          onClick={openCreateRoot}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Add Top Item
        </Button>
      </div>

      <Tabs
        value={activeMenu?.name ?? "header"}
        onValueChange={setActiveMenuName}
        items={menus.map((m) => ({
          value: m.name,
          label: MENU_TAB_LABELS[m.name] ?? m.name,
          badge: m.items.length,
        }))}
      />

      {!activeMenu || activeMenu.items.length === 0 ? (
        <EmptyState
          icon={<MenuIcon className="h-5 w-5" />}
          title="No items in this menu"
          description="Add top-level navigation links, mega-menu columns, and nested links."
          action={
            <Button
              onClick={openCreateRoot}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add Top Item
            </Button>
          }
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleRootDragEnd}
        >
          <SortableContext
            items={activeMenu.items.map((i) => i.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-3">
              {activeMenu.items.map((item) => (
                <SortableMenuRow
                  key={item.id}
                  item={item}
                  depth={0}
                  onAddChild={openAddChild}
                  onEdit={openEdit}
                  onDelete={setDeleteTarget}
                  onReorderChildren={handleReorder}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing
            ? `Edit "${editing.label}"`
            : parentTarget
              ? `Add Item under "${parentTarget.label}"`
              : "Add Top-Level Menu Item"
        }
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="menu-item-form" loading={saving}>
              {editing ? "Save Changes" : "Add Item"}
            </Button>
          </>
        }
      >
        <form id="menu-item-form" onSubmit={handleSave} className="space-y-4">
          <Input
            label="Label"
            required
            placeholder="e.g. New Arrivals, Featured, Care Guide"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <Input
            label="Link URL"
            required
            placeholder="/collections/new-arrivals or #"
            hint="Use '#' for mega-menu column headings."
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
          <FormField
            label="Featured image (optional)"
            hint="Displayed as the mega-menu editorial card on top-level header items."
          >
            <SingleImagePicker
              value={image}
              onChange={setImage}
              folder="general"
              label="Upload mega-menu featured image"
              aspectClass="h-32"
            />
          </FormField>
          {image && (
            <p className="flex items-center gap-1.5 text-xs text-admin-fg-muted">
              <ImageIcon className="h-3.5 w-3.5" />
              <span className="truncate">{image}</span>
            </p>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete "${deleteTarget?.label}"?`}
        description="This removes the menu item and any nested columns or links underneath it."
        confirmLabel="Delete Item"
      />
    </div>
  );
}
