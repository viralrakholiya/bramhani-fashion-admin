"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button, Input, Modal, Select, Switch, toast } from "@/components/ui";
import { FormField } from "@/components/common/FormField";
import { SingleImagePicker } from "@/components/common/SingleImagePicker";
import { HOME_SECTION_META } from "@/types/storefront";
import type {
  HomeSectionItem,
  HomepageBuilderReferences,
} from "@/services/homepage";
import { saveHomeSectionConfigAction } from "./actions";

export function SectionConfigModal({
  section,
  refs,
  onClose,
  onSaved,
}: {
  section: HomeSectionItem | null;
  refs: HomepageBuilderReferences;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [config, setConfig] = React.useState<Record<string, unknown>>(() =>
    section ? structuredClone(section.config) : {}
  );
  const [saving, setSaving] = React.useState(false);

  if (!section) return null;

  const meta = HOME_SECTION_META[section.type];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveHomeSectionConfigAction(
      section.id,
      section.type,
      config
    );
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`${meta.label} saved`);
    onSaved();
    onClose();
  };

  const toggleIdInArray = (field: string, id: string) => {
    const arr = Array.isArray(config[field]) ? (config[field] as string[]) : [];
    const next = arr.includes(id)
      ? arr.filter((x) => x !== id)
      : [...arr, id];
    setConfig({ ...config, [field]: next });
  };

  const heroBanners = refs.banners.filter((b) => b.placement === "hero");
  const promoBanners = refs.banners.filter((b) => b.placement === "promo");

  return (
    <Modal
      open={Boolean(section)}
      onClose={onClose}
      title={`Configure ${meta.label}`}
      description={meta.description}
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="section-config-form" loading={saving}>
            Save Section
          </Button>
        </>
      }
    >
      <form
        id="section-config-form"
        onSubmit={handleSave}
        className="space-y-4"
      >
        {section.type === "hero" && (
          <>
            <div className="rounded-admin-md border border-admin-border bg-admin-surface-muted/40 p-3.5">
              <Switch
                checked={Boolean(config.autoplay ?? true)}
                onCheckedChange={(v) => setConfig({ ...config, autoplay: v })}
                label="Auto-advance hero slides"
              />
            </div>

            <Input
              label="Slide interval (ms)"
              type="number"
              min={2000}
              max={15000}
              step={500}
              value={String(config.intervalMs ?? 5000)}
              onChange={(e) =>
                setConfig({ ...config, intervalMs: Number(e.target.value) })
              }
            />

            <FormField
              label="Select Hero Banners"
              hint="Leave unchecked to display all active hero banners."
            >
              {heroBanners.length === 0 ? (
                <p className="text-xs text-admin-fg-muted">
                  No hero banners created yet. Add them in Banners.
                </p>
              ) : (
                <div className="space-y-2 rounded-admin-md border border-admin-border p-3 max-h-56 overflow-y-auto">
                  {heroBanners.map((b) => {
                    const checked = (
                      (config.bannerIds as string[] | undefined) ?? []
                    ).includes(b.id);
                    return (
                      <label
                        key={b.id}
                        className="flex items-center gap-3 text-sm cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleIdInArray("bannerIds", b.id)}
                          className="h-4 w-4 accent-admin-primary"
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={b.image}
                          alt={b.title || "Hero"}
                          className="h-9 w-16 rounded object-cover border border-admin-border"
                        />
                        <span className="truncate font-medium text-admin-fg">
                          {b.title || "Untitled Hero Banner"}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </FormField>
          </>
        )}

        {section.type === "usp" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-admin-fg">USP Items</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const items = Array.isArray(config.items)
                    ? [...(config.items as Array<Record<string, string>>)]
                    : [];
                  items.push({
                    id: crypto.randomUUID(),
                    icon: "Sparkles",
                    title: "",
                    description: "",
                  });
                  setConfig({ ...config, items });
                }}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add USP
              </Button>
            </div>
            {(
              (config.items as Array<{
                id: string;
                icon: string;
                title: string;
                description: string;
              }>) ?? []
            ).map((item, idx) => (
              <div
                key={item.id}
                className="grid gap-2 rounded-admin-lg border border-admin-border p-3 sm:grid-cols-12 items-start"
              >
                <div className="sm:col-span-3">
                  <Input
                    label="Icon name"
                    value={item.icon}
                    onChange={(e) => {
                      const next = [
                        ...(config.items as Array<Record<string, string>>),
                      ];
                      next[idx] = { ...item, icon: e.target.value };
                      setConfig({ ...config, items: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-4">
                  <Input
                    label="Title"
                    value={item.title}
                    onChange={(e) => {
                      const next = [
                        ...(config.items as Array<Record<string, string>>),
                      ];
                      next[idx] = { ...item, title: e.target.value };
                      setConfig({ ...config, items: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-4">
                  <Input
                    label="Description"
                    value={item.description}
                    onChange={(e) => {
                      const next = [
                        ...(config.items as Array<Record<string, string>>),
                      ];
                      next[idx] = { ...item, description: e.target.value };
                      setConfig({ ...config, items: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-1 pt-6 flex justify-end">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove USP"
                    onClick={() => {
                      const next = (
                        config.items as Array<{ id: string }>
                      ).filter((x) => x.id !== item.id);
                      setConfig({ ...config, items: next });
                    }}
                    className="text-admin-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {section.type === "categories" && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Eyebrow"
                value={String(config.eyebrow ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, eyebrow: e.target.value })
                }
              />
              <Input
                label="Section title"
                value={String(config.title ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, title: e.target.value })
                }
              />
              <Input
                label="Max categories"
                type="number"
                min={1}
                max={24}
                value={String(config.limit ?? 8)}
                onChange={(e) =>
                  setConfig({ ...config, limit: Number(e.target.value) })
                }
              />
            </div>

            <FormField
              label="Featured Categories (optional)"
              hint="Leave all unchecked to display active top-level categories."
            >
              <div className="grid gap-2 sm:grid-cols-2 max-h-48 overflow-y-auto rounded-admin-md border border-admin-border p-3">
                {refs.categories.map((cat) => {
                  const checked = (
                    (config.categoryIds as string[] | undefined) ?? []
                  ).includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className="flex items-center gap-2 text-sm cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleIdInArray("categoryIds", cat.id)}
                        className="h-4 w-4 accent-admin-primary"
                      />
                      <span className="truncate">{cat.name}</span>
                    </label>
                  );
                })}
              </div>
            </FormField>
          </>
        )}

        {(section.type === "newArrivals" ||
          section.type === "bestsellers" ||
          section.type === "featured" ||
          section.type === "carousel") && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Eyebrow"
                value={String(config.eyebrow ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, eyebrow: e.target.value })
                }
              />
              <Input
                label="Section title"
                value={String(config.title ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, title: e.target.value })
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="View All Link"
                value={String(config.viewAllHref ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, viewAllHref: e.target.value })
                }
              />
              <Select
                label="Source Collection (optional)"
                value={String(config.collectionId ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, collectionId: e.target.value })
                }
                options={[
                  { label: "Auto by section type", value: "" },
                  ...refs.collections.map((c) => ({
                    label: c.name,
                    value: c.id,
                  })),
                ]}
              />
              <Input
                label="Number of products"
                type="number"
                min={1}
                max={24}
                value={String(config.limit ?? 8)}
                onChange={(e) =>
                  setConfig({ ...config, limit: Number(e.target.value) })
                }
              />
            </div>

            <FormField
              label="Manual Product Picks (optional)"
              hint="Pick specific products to override collection/auto selection."
            >
              <div className="grid gap-1.5 sm:grid-cols-2 max-h-48 overflow-y-auto rounded-admin-md border border-admin-border p-3">
                {refs.products.map((p) => {
                  const checked = (
                    (config.productIds as string[] | undefined) ?? []
                  ).includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className="flex items-center gap-2 text-sm cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleIdInArray("productIds", p.id)}
                        className="h-4 w-4 accent-admin-primary"
                      />
                      <span className="truncate">{p.title}</span>
                    </label>
                  );
                })}
              </div>
            </FormField>
          </>
        )}

        {section.type === "promoBanner" && (
          <>
            <Select
              label="Linked Promo Banner (optional)"
              value={String(config.bannerId ?? "")}
              onChange={(e) =>
                setConfig({ ...config, bannerId: e.target.value })
              }
              options={[
                { label: "Custom inline banner config", value: "" },
                ...promoBanners.map((b) => ({
                  label: b.title || "Untitled Promo Banner",
                  value: b.id,
                })),
              ]}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Eyebrow"
                value={String(config.eyebrow ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, eyebrow: e.target.value })
                }
              />
              <Input
                label="Title"
                value={String(config.title ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, title: e.target.value })
                }
              />
            </div>

            <FormField label="Description">
              <textarea
                rows={2}
                value={String(config.description ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, description: e.target.value })
                }
                className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg focus:border-admin-ring focus:outline-none"
              />
            </FormField>

            <FormField
              label="Highlight bullets (one per line)"
            >
              <textarea
                rows={3}
                value={
                  Array.isArray(config.highlights)
                    ? (config.highlights as string[]).join("\n")
                    : ""
                }
                onChange={(e) =>
                  setConfig({
                    ...config,
                    highlights: e.target.value
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg focus:border-admin-ring focus:outline-none"
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Primary CTA label"
                value={String(config.ctaLabel ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, ctaLabel: e.target.value })
                }
              />
              <Input
                label="Primary CTA link"
                value={String(config.ctaHref ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, ctaHref: e.target.value })
                }
              />
              <Input
                label="Secondary CTA label"
                value={String(config.secondaryCtaLabel ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, secondaryCtaLabel: e.target.value })
                }
              />
              <Input
                label="Secondary CTA link"
                value={String(config.secondaryCtaHref ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, secondaryCtaHref: e.target.value })
                }
              />
            </div>

            <FormField label="Banner image (optional override)">
              <SingleImagePicker
                value={String(config.image ?? "")}
                onChange={(url) => setConfig({ ...config, image: url })}
                folder="banners"
                label="Upload promotional banner image"
              />
            </FormField>
          </>
        )}

        {section.type === "occasions" && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Eyebrow"
                value={String(config.eyebrow ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, eyebrow: e.target.value })
                }
              />
              <Input
                label="Title"
                value={String(config.title ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, title: e.target.value })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-admin-fg">Tiles</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const tiles = Array.isArray(config.tiles)
                    ? [...(config.tiles as Array<Record<string, string>>)]
                    : [];
                  tiles.push({
                    id: crypto.randomUUID(),
                    title: "",
                    subtitle: "",
                    href: "/collections/all",
                    image: "",
                  });
                  setConfig({ ...config, tiles });
                }}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add Tile
              </Button>
            </div>

            {(
              (config.tiles as Array<{
                id: string;
                title: string;
                subtitle: string;
                href: string;
                image: string;
              }>) ?? []
            ).map((tile, idx) => (
              <div
                key={tile.id}
                className="space-y-2 rounded-admin-lg border border-admin-border p-3"
              >
                <div className="grid gap-2 sm:grid-cols-3">
                  <Input
                    label="Title"
                    value={tile.title}
                    onChange={(e) => {
                      const next = [
                        ...(config.tiles as Array<Record<string, string>>),
                      ];
                      next[idx] = { ...tile, title: e.target.value };
                      setConfig({ ...config, tiles: next });
                    }}
                  />
                  <Input
                    label="Subtitle"
                    value={tile.subtitle}
                    onChange={(e) => {
                      const next = [
                        ...(config.tiles as Array<Record<string, string>>),
                      ];
                      next[idx] = { ...tile, subtitle: e.target.value };
                      setConfig({ ...config, tiles: next });
                    }}
                  />
                  <Input
                    label="Link"
                    value={tile.href}
                    onChange={(e) => {
                      const next = [
                        ...(config.tiles as Array<Record<string, string>>),
                      ];
                      next[idx] = { ...tile, href: e.target.value };
                      setConfig({ ...config, tiles: next });
                    }}
                  />
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input
                      label="Image URL"
                      value={tile.image}
                      onChange={(e) => {
                        const next = [
                          ...(config.tiles as Array<Record<string, string>>),
                        ];
                        next[idx] = { ...tile, image: e.target.value };
                        setConfig({ ...config, tiles: next });
                      }}
                    />
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove tile"
                    onClick={() => {
                      const next = (
                        config.tiles as Array<{ id: string }>
                      ).filter((t) => t.id !== tile.id);
                      setConfig({ ...config, tiles: next });
                    }}
                    className="text-admin-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {section.type === "testimonials" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Eyebrow"
              value={String(config.eyebrow ?? "")}
              onChange={(e) =>
                setConfig({ ...config, eyebrow: e.target.value })
              }
            />
            <Input
              label="Title"
              value={String(config.title ?? "")}
              onChange={(e) => setConfig({ ...config, title: e.target.value })}
            />
            <Input
              label="Number of testimonials"
              type="number"
              min={1}
              max={12}
              value={String(config.limit ?? 4)}
              onChange={(e) =>
                setConfig({ ...config, limit: Number(e.target.value) })
              }
            />
          </div>
        )}

        {section.type === "instagram" && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Eyebrow"
                value={String(config.eyebrow ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, eyebrow: e.target.value })
                }
              />
              <Input
                label="Title"
                value={String(config.title ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, title: e.target.value })
                }
              />
              <Input
                label="Social handle"
                value={String(config.handle ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, handle: e.target.value })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-admin-fg">Gallery Posts</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const posts = Array.isArray(config.posts)
                    ? [...(config.posts as Array<Record<string, string>>)]
                    : [];
                  posts.push({
                    id: crypto.randomUUID(),
                    image: "",
                    caption: "",
                    href: "/collections/all",
                  });
                  setConfig({ ...config, posts });
                }}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add Post
              </Button>
            </div>

            {(
              (config.posts as Array<{
                id: string;
                image: string;
                caption: string;
                href: string;
              }>) ?? []
            ).map((post, idx) => (
              <div
                key={post.id}
                className="grid gap-2 rounded-admin-lg border border-admin-border p-3 sm:grid-cols-12 items-end"
              >
                <div className="sm:col-span-4">
                  <Input
                    label="Image URL"
                    value={post.image}
                    onChange={(e) => {
                      const next = [
                        ...(config.posts as Array<Record<string, string>>),
                      ];
                      next[idx] = { ...post, image: e.target.value };
                      setConfig({ ...config, posts: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-4">
                  <Input
                    label="Caption"
                    value={post.caption}
                    onChange={(e) => {
                      const next = [
                        ...(config.posts as Array<Record<string, string>>),
                      ];
                      next[idx] = { ...post, caption: e.target.value };
                      setConfig({ ...config, posts: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-3">
                  <Input
                    label="Link"
                    value={post.href}
                    onChange={(e) => {
                      const next = [
                        ...(config.posts as Array<Record<string, string>>),
                      ];
                      next[idx] = { ...post, href: e.target.value };
                      setConfig({ ...config, posts: next });
                    }}
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Remove post"
                    onClick={() => {
                      const next = (
                        config.posts as Array<{ id: string }>
                      ).filter((p) => p.id !== post.id);
                      setConfig({ ...config, posts: next });
                    }}
                    className="text-admin-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {section.type === "newsletter" && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Eyebrow"
                value={String(config.eyebrow ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, eyebrow: e.target.value })
                }
              />
              <Input
                label="Title"
                value={String(config.title ?? "")}
                onChange={(e) =>
                  setConfig({ ...config, title: e.target.value })
                }
              />
            </div>
            <Input
              label="Description"
              value={String(config.description ?? "")}
              onChange={(e) =>
                setConfig({ ...config, description: e.target.value })
              }
            />
            <Input
              label="Submit button label"
              value={String(config.ctaLabel ?? "Subscribe")}
              onChange={(e) =>
                setConfig({ ...config, ctaLabel: e.target.value })
              }
            />
          </div>
        )}
      </form>
    </Modal>
  );
}
