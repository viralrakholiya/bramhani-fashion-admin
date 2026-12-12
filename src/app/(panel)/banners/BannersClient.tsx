"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Image as ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Select,
  Switch,
  Tabs,
  toast,
} from "@/components/ui";
import { FormField } from "@/components/common/FormField";
import { SingleImagePicker } from "@/components/common/SingleImagePicker";
import { BANNER_PLACEMENTS, type BannerPlacement } from "@/types/storefront";
import type { BannerItem } from "@/services/banners";
import {
  deleteBannerAction,
  saveBannerAction,
  toggleBannerActiveAction,
} from "./actions";

const formSchema = z.object({
  placement: z.enum(BANNER_PLACEMENTS),
  title: z.string().trim().max(160),
  subtitle: z.string().trim().max(300),
  image: z.string().trim().min(1, "Desktop image is required"),
  mobileImage: z.string().trim(),
  ctaText: z.string().trim().max(80),
  ctaLink: z.string().trim().max(250),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

const PLACEMENT_LABELS: Record<BannerPlacement, string> = {
  hero: "Hero",
  promo: "Promo",
  popup: "Popup",
};

export function BannersClient({ banners }: { banners: BannerItem[] }) {
  const router = useRouter();
  const [tab, setTab] = React.useState<string>("all");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<BannerItem | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<BannerItem | null>(
    null
  );
  const [deleting, setDeleting] = React.useState(false);

  const form = useForm<z.input<typeof formSchema>, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      placement: "hero",
      title: "",
      subtitle: "",
      image: "",
      mobileImage: "",
      ctaText: "",
      ctaLink: "",
      sortOrder: 0,
      isActive: true,
    },
  });

  const filtered = React.useMemo(() => {
    if (tab === "all") return banners;
    return banners.filter((b) => b.placement === tab);
  }, [banners, tab]);

  const openCreate = () => {
    setEditing(null);
    const defaultPlacement: BannerPlacement =
      tab === "promo" || tab === "popup" ? tab : "hero";
    form.reset({
      placement: defaultPlacement,
      title: "",
      subtitle: "",
      image: "",
      mobileImage: "",
      ctaText: "",
      ctaLink: "",
      sortOrder: filtered.length,
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (b: BannerItem) => {
    setEditing(b);
    const safePlacement: BannerPlacement =
      b.placement === "promo" || b.placement === "popup" ? b.placement : "hero";
    form.reset({
      placement: safePlacement,
      title: b.title ?? "",
      subtitle: b.subtitle ?? "",
      image: b.image,
      mobileImage: b.mobileImage ?? "",
      ctaText: b.ctaText ?? "",
      ctaLink: b.ctaLink ?? "",
      sortOrder: b.sortOrder,
      isActive: b.isActive,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: FormValues) => {
    const res = await saveBannerAction(editing?.id ?? null, {
      placement: values.placement,
      title: values.title || null,
      subtitle: values.subtitle || null,
      image: values.image,
      mobileImage: values.mobileImage || null,
      ctaText: values.ctaText || null,
      ctaLink: values.ctaLink || null,
      sortOrder: values.sortOrder,
      isActive: values.isActive,
    });

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(editing ? "Banner updated" : "Banner created");
    setModalOpen(false);
    router.refresh();
  };

  const handleToggle = async (b: BannerItem, next: boolean) => {
    const res = await toggleBannerActiveAction(b.id, next);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Banner ${next ? "activated" : "disabled"}`);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteBannerAction(deleteTarget.id);
    setDeleting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Banner deleted");
    setDeleteTarget(null);
    router.refresh();
  };

  const onInvalid = () => {
    const first = Object.values(form.formState.errors)[0];
    toast.error(first?.message || "Please check required banner fields.");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
            Banners
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Manage hero slides, promotional banners, and storefront popups with
            desktop and mobile artwork.
          </p>
        </div>
        <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
          New Banner
        </Button>
      </div>

      <Tabs
        value={tab}
        onValueChange={setTab}
        items={[
          { value: "all", label: "All", badge: banners.length },
          {
            value: "hero",
            label: "Hero",
            badge: banners.filter((b) => b.placement === "hero").length,
          },
          {
            value: "promo",
            label: "Promo",
            badge: banners.filter((b) => b.placement === "promo").length,
          },
          {
            value: "popup",
            label: "Popup",
            badge: banners.filter((b) => b.placement === "popup").length,
          },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="h-5 w-5" />}
          title="No banners in this placement"
          description="Upload desktop and mobile banners to feature in your homepage sections and popups."
          action={
            <Button
              onClick={openCreate}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add Banner
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((b) => (
            <article
              key={b.id}
              className="flex flex-col overflow-hidden rounded-admin-xl border border-admin-border bg-admin-surface shadow-admin-sm"
            >
              <div className="relative aspect-[16/9] bg-admin-surface-muted overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={b.image}
                  alt={b.title || "Banner artwork"}
                  className="h-full w-full object-cover"
                />
                <div className="absolute left-3 top-3 flex items-center gap-1.5">
                  <Badge variant="accent">
                    {PLACEMENT_LABELS[b.placement as BannerPlacement] ??
                      b.placement}
                  </Badge>
                  <Badge variant="neutral">Order {b.sortOrder}</Badge>
                </div>
                {b.mobileImage && (
                  <span className="absolute right-3 top-3 rounded-admin-sm bg-admin-surface/90 px-2 py-0.5 text-[11px] font-medium text-admin-fg shadow-admin-sm">
                    + Mobile image
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-4 space-y-4">
                <div className="space-y-1">
                  <h2 className="font-semibold text-admin-fg truncate">
                    {b.title || "Untitled banner"}
                  </h2>
                  {b.subtitle && (
                    <p className="text-xs text-admin-fg-muted line-clamp-2">
                      {b.subtitle}
                    </p>
                  )}
                  {(b.ctaText || b.ctaLink) && (
                    <p className="pt-1 text-xs text-admin-fg-subtle truncate">
                      CTA: {b.ctaText || "Link"} → {b.ctaLink || "/"}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-admin-border pt-3">
                  <Switch
                    checked={b.isActive}
                    onCheckedChange={(checked) => handleToggle(b, checked)}
                    label={b.isActive ? "Active" : "Hidden"}
                  />
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Edit banner"
                      onClick={() => openEdit(b)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete banner"
                      onClick={() => setDeleteTarget(b)}
                      className="text-admin-danger hover:bg-admin-danger-bg/60 hover:text-admin-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Banner" : "New Banner"}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="banner-form"
              loading={form.formState.isSubmitting}
            >
              {editing ? "Save Changes" : "Create Banner"}
            </Button>
          </>
        }
      >
        <form
          id="banner-form"
          onSubmit={form.handleSubmit(onSubmit, onInvalid)}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Placement"
              options={[
                { label: "Hero Slider", value: "hero" },
                { label: "Promotional Banner", value: "promo" },
                { label: "Popup Modal", value: "popup" },
              ]}
              {...form.register("placement")}
            />
            <Input
              label="Sort order"
              type="number"
              min={0}
              error={form.formState.errors.sortOrder?.message}
              {...form.register("sortOrder")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Title (optional)"
              placeholder="e.g. Seasonal Collection"
              {...form.register("title")}
            />
            <Input
              label="Subtitle (optional)"
              placeholder="Supporting line under heading"
              {...form.register("subtitle")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="CTA button text"
              placeholder="e.g. Shop Collection"
              {...form.register("ctaText")}
            />
            <Input
              label="CTA link"
              placeholder="/collections/new-arrivals"
              {...form.register("ctaLink")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Desktop image"
              required
              error={form.formState.errors.image?.message}
            >
              <Controller
                control={form.control}
                name="image"
                render={({ field }) => (
                  <SingleImagePicker
                    value={field.value}
                    onChange={field.onChange}
                    folder="banners"
                    label="Upload desktop banner"
                  />
                )}
              />
            </FormField>

            <FormField label="Mobile image (optional)">
              <Controller
                control={form.control}
                name="mobileImage"
                render={({ field }) => (
                  <SingleImagePicker
                    value={field.value}
                    onChange={field.onChange}
                    folder="banners"
                    label="Upload mobile banner"
                  />
                )}
              />
            </FormField>
          </div>

          <div className="rounded-admin-md border border-admin-border bg-admin-surface-muted/40 p-3.5">
            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="Active on storefront"
                />
              )}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete banner?"
        description="This removes the banner artwork from its placement."
        confirmLabel="Delete Banner"
      />
    </div>
  );
}
