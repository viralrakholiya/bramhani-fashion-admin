"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Copy, Plus, X } from "lucide-react";
import { Badge, Button, Input, Select, Switch, toast } from "@/components/ui";
import { FormField } from "@/components/common/FormField";
import { RichTextEditor } from "@/components/common/RichTextEditor";
import { SeoPreviewCard } from "@/components/common/SeoPreviewCard";
import { slugify } from "@/lib/utils";
import type { CategoryListItem } from "@/services/categories";
import type { CollectionListItem } from "@/services/collections";
import type { ProductDetail } from "@/services/products";
import {
  duplicateProductAction,
  saveProductAction,
} from "@/app/(panel)/products/actions";
import { ImageUploader, type ImageItem } from "./ImageUploader";
import { VariantEditor, type VariantRow } from "./VariantEditor";
import { AttributeEditor, type AttributePair } from "./AttributeEditor";

const formSchema = z.object({
  title: z.string().trim().min(1, "Product title is required").max(200),
  slug: z.string().trim().max(220),
  description: z.string(),
  fabricCare: z.string().max(4000),
  categoryId: z.string(),
  price: z.coerce.number().min(0, "Price must be 0 or greater"),
  comparePrice: z.string(),
  sku: z.string().trim().max(80),
  seoTitle: z.string().trim().max(200),
  seoDesc: z.string().trim().max(400),
  isActive: z.boolean(),
  isNew: z.boolean(),
  isBestseller: z.boolean(),
  isFeatured: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

export function ProductForm({
  initial,
  categories,
  collections,
}: {
  initial?: ProductDetail | null;
  categories: CategoryListItem[];
  collections: CollectionListItem[];
}) {
  const router = useRouter();
  const isEditing = Boolean(initial);

  const [slugTouched, setSlugTouched] = React.useState(Boolean(initial));
  const [duplicating, setDuplicating] = React.useState(false);

  const [tags, setTags] = React.useState<string[]>(initial?.tags ?? []);
  const [tagInput, setTagInput] = React.useState("");

  const [collectionIds, setCollectionIds] = React.useState<string[]>(
    initial?.collectionIds ?? []
  );

  const [images, setImages] = React.useState<ImageItem[]>(() =>
    (initial?.images ?? []).map((img, idx) => ({
      ...img,
      clientId: img.id ?? `img-${idx}`,
    }))
  );

  const [variants, setVariants] = React.useState<VariantRow[]>(() =>
    (initial?.variants ?? []).map((v, idx) => ({
      ...v,
      clientId: v.id ?? `var-${idx}`,
    }))
  );

  const [attributes, setAttributes] = React.useState<AttributePair[]>(() =>
    Object.entries(initial?.attributes ?? {}).map(([key, value]) => ({
      id: crypto.randomUUID(),
      key,
      value,
    }))
  );

  const form = useForm<z.input<typeof formSchema>, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initial?.title ?? "",
      slug: initial?.slug ?? "",
      description: initial?.description ?? "",
      fabricCare: initial?.fabricCare ?? "",
      categoryId: initial?.categoryId ?? "",
      price: initial?.price ?? 0,
      comparePrice:
        initial?.comparePrice !== null && initial?.comparePrice !== undefined
          ? String(initial.comparePrice)
          : "",
      sku: initial?.sku ?? "",
      seoTitle: initial?.seoTitle ?? "",
      seoDesc: initial?.seoDesc ?? "",
      isActive: initial?.isActive ?? true,
      isNew: initial?.isNew ?? false,
      isBestseller: initial?.isBestseller ?? false,
      isFeatured: initial?.isFeatured ?? false,
    },
  });

  const watchedTitle = useWatch({ control: form.control, name: "title" });
  const watchedSlug = useWatch({ control: form.control, name: "slug" });
  const watchedSku = useWatch({ control: form.control, name: "sku" });
  const watchedSeoTitle = useWatch({
    control: form.control,
    name: "seoTitle",
  });
  const watchedSeoDesc = useWatch({ control: form.control, name: "seoDesc" });

  React.useEffect(() => {
    if (!slugTouched) {
      form.setValue("slug", slugify(watchedTitle || ""));
    }
  }, [watchedTitle, slugTouched, form]);

  const availableColors = React.useMemo(
    () =>
      Array.from(
        new Set(
          variants.map((v) => v.color?.trim()).filter(Boolean) as string[]
        )
      ),
    [variants]
  );

  const addTag = () => {
    const clean = tagInput.trim();
    if (!clean) return;
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
    }
    setTagInput("");
  };

  const toggleCollection = (id: string) => {
    setCollectionIds((prev) =>
      prev.includes(id) ? prev.filter((cid) => cid !== id) : [...prev, id]
    );
  };

  const handleDuplicate = async () => {
    if (!initial) return;
    setDuplicating(true);
    const res = await duplicateProductAction(initial.id);
    setDuplicating(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Product duplicated as draft");
    router.push(`/products/${res.id}/edit`);
    router.refresh();
  };

  const onSubmit = async (values: FormValues) => {
    const compareNum = values.comparePrice.trim()
      ? Number(values.comparePrice)
      : null;
    if (compareNum !== null && (Number.isNaN(compareNum) || compareNum < 0)) {
      toast.error("Compare-at price must be a valid non-negative number.");
      return;
    }

    const attrRecord: Record<string, string> = {};
    for (const pair of attributes) {
      const k = pair.key.trim();
      const v = pair.value.trim();
      if (k && v) {
        attrRecord[k] = v;
      }
    }

    const res = await saveProductAction(initial?.id ?? null, {
      title: values.title,
      slug: values.slug || slugify(values.title),
      description: values.description || null,
      fabricCare: values.fabricCare || null,
      categoryId: values.categoryId || null,
      price: values.price,
      comparePrice: compareNum,
      sku: values.sku || null,
      tags,
      attributes: attrRecord,
      isNew: values.isNew,
      isBestseller: values.isBestseller,
      isFeatured: values.isFeatured,
      isActive: values.isActive,
      seoTitle: values.seoTitle || null,
      seoDesc: values.seoDesc || null,
      collectionIds,
      images: images.map((img, idx) => ({
        url: img.url,
        alt: img.alt || null,
        color: img.color || null,
        sortOrder: idx,
      })),
      variants: variants.map((v) => ({
        id: v.id,
        size: v.size || null,
        color: v.color || null,
        colorHex: v.colorHex || null,
        sku: v.sku || null,
        price: v.price ?? null,
        stock: v.stock,
      })),
    });

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(isEditing ? "Product saved" : "Product created");
    router.push("/products");
    router.refresh();
  };

  const categoryOptions = [
    { label: "Uncategorized", value: "" },
    ...categories.map((c) => ({
      label: `${"— ".repeat(c.depth)}${c.name}`,
      value: c.id,
    })),
  ];

  const onInvalid = () => {
    const first = Object.values(form.formState.errors)[0];
    toast.error(first?.message || "Please check required product fields.");
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit, onInvalid)}
      className="space-y-6"
    >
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
              {isEditing ? initial?.title : "New Product"}
            </h1>
            <p className="text-sm text-admin-fg-muted">
              {isEditing
                ? "Edit catalog details, media, variants, and storefront attributes."
                : "Create a new catalog product with variants, media, and attributes."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isEditing && (
            <Button
              variant="outline"
              onClick={handleDuplicate}
              loading={duplicating}
              leftIcon={<Copy className="h-4 w-4" />}
            >
              Duplicate
            </Button>
          )}
          <Link href="/products">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" loading={form.formState.isSubmitting}>
            {isEditing ? "Save Product" : "Create Product"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Basic Details
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Product title"
                placeholder="e.g. Classic Everyday Essential"
                error={form.formState.errors.title?.message}
                {...form.register("title")}
              />
              <Input
                label="URL slug"
                placeholder="auto-generated"
                error={form.formState.errors.slug?.message}
                {...form.register("slug", {
                  onChange: () => setSlugTouched(true),
                })}
              />
            </div>

            <FormField label="Description">
              <Controller
                control={form.control}
                name="description"
                render={({ field }) => (
                  <RichTextEditor
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Describe key features, materials, dimensions, and usage..."
                  />
                )}
              />
            </FormField>

            <FormField
              label="Materials & Care"
              hint="Displayed on the product detail accordion on your storefront."
            >
              <textarea
                rows={3}
                placeholder="e.g. Wipe clean with a damp cloth or cold gentle wash."
                className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg shadow-admin-sm placeholder:text-admin-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
                {...form.register("fabricCare")}
              />
            </FormField>
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <div>
              <h2 className="text-base font-semibold text-admin-fg">Media</h2>
              <p className="text-xs text-admin-fg-muted">
                Upload product images, drag to reorder, and optionally link each
                image to a colour variant.
              </p>
            </div>
            <ImageUploader
              images={images}
              onChange={setImages}
              availableColors={availableColors}
            />
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <div>
              <h2 className="text-base font-semibold text-admin-fg">
                Variants & Inventory
              </h2>
              <p className="text-xs text-admin-fg-muted">
                Configure sizes, colours, SKUs, price overrides, and stock
                counts.
              </p>
            </div>
            <VariantEditor
              variants={variants}
              onChange={setVariants}
              baseSku={watchedSku}
            />
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <div>
              <h2 className="text-base font-semibold text-admin-fg">
                Dynamic Attributes
              </h2>
              <p className="text-xs text-admin-fg-muted">
                Store custom product attributes as key/value pairs for storefront
                specification tables and filters.
              </p>
            </div>
            <AttributeEditor
              attributes={attributes}
              onChange={setAttributes}
            />
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <div>
              <h2 className="text-base font-semibold text-admin-fg">
                Search Engine Listing (SEO)
              </h2>
              <p className="text-xs text-admin-fg-muted">
                Customize how this product appears in search engine results.
              </p>
            </div>

            <SeoPreviewCard
              title={watchedSeoTitle}
              fallbackTitle={watchedTitle || "Product title preview"}
              slugPath={`/products/${watchedSlug || "product-slug"}`}
              description={watchedSeoDesc}
            />

            <Input
              label="SEO title"
              placeholder="Defaults to product title"
              {...form.register("seoTitle")}
            />

            <FormField label="SEO meta description">
              <textarea
                rows={2}
                placeholder="Concise summary for search engines (140–160 characters)..."
                className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg shadow-admin-sm placeholder:text-admin-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
                {...form.register("seoDesc")}
              />
            </FormField>
          </section>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Status & Merchandising
            </h2>
            <div className="space-y-3.5">
              <Controller
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    label="Active"
                    description="Visible and purchasable on storefront"
                  />
                )}
              />
              <Controller
                control={form.control}
                name="isNew"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    label="New arrival"
                  />
                )}
              />
              <Controller
                control={form.control}
                name="isBestseller"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    label="Bestseller"
                  />
                )}
              />
              <Controller
                control={form.control}
                name="isFeatured"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    label="Featured"
                  />
                )}
              />
            </div>
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Pricing & SKU
            </h2>
            <Input
              label="Selling price"
              type="number"
              min={0}
              step="0.01"
              error={form.formState.errors.price?.message}
              {...form.register("price")}
            />
            <Input
              label="Compare-at price"
              type="number"
              min={0}
              step="0.01"
              placeholder="Original price (optional)"
              hint="Shown struck through to highlight a discount."
              {...form.register("comparePrice")}
            />
            <Input
              label="Base SKU"
              placeholder="e.g. SKU-1042"
              {...form.register("sku")}
            />
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Organization
            </h2>
            <Select
              label="Category"
              options={categoryOptions}
              {...form.register("categoryId")}
            />

            <FormField label="Collections">
              {collections.length === 0 ? (
                <p className="text-xs text-admin-fg-muted">
                  No collections created yet.
                </p>
              ) : (
                <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-admin-md border border-admin-border p-2.5">
                  {collections.map((col) => {
                    const checked = collectionIds.includes(col.id);
                    return (
                      <label
                        key={col.id}
                        className="flex items-center gap-2 text-sm text-admin-fg cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCollection(col.id)}
                          className="h-4 w-4 rounded border-admin-border-strong accent-admin-primary"
                        />
                        <span className="truncate">{col.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </FormField>

            <FormField label="Tags">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  placeholder="Add tag & press Enter"
                  className="h-9 flex-1 rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 text-sm text-admin-fg placeholder:text-admin-fg-subtle focus:border-admin-ring focus:outline-none"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={addTag}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Add
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <Badge key={tag} variant="neutral" className="gap-1 pr-1">
                      <span>{tag}</span>
                      <button
                        type="button"
                        aria-label={`Remove tag ${tag}`}
                        onClick={() =>
                          setTags((prev) => prev.filter((t) => t !== tag))
                        }
                        className="rounded-full p-0.5 hover:bg-admin-surface-hover cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </FormField>
          </section>
        </div>
      </div>
    </form>
  );
}
