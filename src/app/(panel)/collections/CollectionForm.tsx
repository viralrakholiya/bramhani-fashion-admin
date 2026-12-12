"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Check, Package } from "lucide-react";
import { Badge, Button, Input, Switch, toast } from "@/components/ui";
import { FormField } from "@/components/common/FormField";
import { SearchInput } from "@/components/common/SearchInput";
import { SeoPreviewCard } from "@/components/common/SeoPreviewCard";
import { SingleImagePicker } from "@/components/common/SingleImagePicker";
import { cn, formatCurrency, slugify } from "@/lib/utils";
import type {
  CollectionDetail,
  PickerProduct,
} from "@/services/collections";
import { saveCollectionAction } from "./actions";

const formSchema = z.object({
  name: z.string().trim().min(1, "Collection name is required").max(120),
  slug: z.string().trim().max(140),
  h1Tag: z.string().trim().max(160),
  description: z.string().max(3000),
  seoTitle: z.string().trim().max(200),
  seoDesc: z.string().trim().max(400),
  banner: z.string(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

export function CollectionForm({
  initial,
  products,
  currency,
}: {
  initial?: CollectionDetail | null;
  products: PickerProduct[];
  currency: string;
}) {
  const router = useRouter();
  const isEditing = Boolean(initial);
  const [slugTouched, setSlugTouched] = React.useState(Boolean(initial));
  const [selectedIds, setSelectedIds] = React.useState<string[]>(
    initial?.productIds ?? []
  );
  const [productSearch, setProductSearch] = React.useState("");

  const form = useForm<z.input<typeof formSchema>, unknown, FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initial?.name ?? "",
      slug: initial?.slug ?? "",
      h1Tag: initial?.h1Tag ?? "",
      description: initial?.description ?? "",
      seoTitle: initial?.seoTitle ?? "",
      seoDesc: initial?.seoDesc ?? "",
      banner: initial?.banner ?? "",
      sortOrder: initial?.sortOrder ?? 0,
      isActive: initial?.isActive ?? true,
    },
  });

  const watchedName = useWatch({ control: form.control, name: "name" });
  const watchedSlug = useWatch({ control: form.control, name: "slug" });
  const watchedH1 = useWatch({ control: form.control, name: "h1Tag" });
  const watchedDesc = useWatch({ control: form.control, name: "description" });
  const watchedSeoTitle = useWatch({ control: form.control, name: "seoTitle" });
  const watchedSeoDesc = useWatch({ control: form.control, name: "seoDesc" });

  React.useEffect(() => {
    if (!slugTouched) {
      form.setValue("slug", slugify(watchedName || ""));
    }
  }, [watchedName, slugTouched, form]);

  const selectedSet = React.useMemo(
    () => new Set(selectedIds),
    [selectedIds]
  );

  const filteredProducts = React.useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.sku?.toLowerCase().includes(q) ?? false)
    );
  }, [products, productSearch]);

  const toggleProduct = (productId: string) => {
    setSelectedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const onSubmit = async (values: FormValues) => {
    const res = await saveCollectionAction(initial?.id ?? null, {
      name: values.name,
      slug: values.slug || slugify(values.name),
      h1Tag: values.h1Tag || null,
      description: values.description || null,
      seoTitle: values.seoTitle || null,
      seoDesc: values.seoDesc || null,
      banner: values.banner || null,
      sortOrder: values.sortOrder,
      isActive: values.isActive,
      productIds: selectedIds,
    });

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(isEditing ? "Collection updated" : "Collection created");
    router.push("/collections");
    router.refresh();
  };

  const onInvalid = () => {
    const first = Object.values(form.formState.errors)[0];
    toast.error(first?.message || "Please check required collection fields.");
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit, onInvalid)}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/collections"
            aria-label="Back to collections"
            className="inline-flex h-9 w-9 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
              {isEditing ? `Edit ${initial?.name}` : "New Collection"}
            </h1>
            <p className="text-sm text-admin-fg-muted">
              Configure collection details, storefront SEO tags, and manually
              select featured products.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Link href="/collections">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" loading={form.formState.isSubmitting}>
            {isEditing ? "Save Collection" : "Create Collection"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Collection Details
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Collection name"
                placeholder="e.g. Seasonal Edit, Best Sellers"
                error={form.formState.errors.name?.message}
                {...form.register("name")}
              />
              <Input
                label="URL slug"
                placeholder="auto-generated"
                hint="Storefront URL: /collections/<slug>"
                error={form.formState.errors.slug?.message}
                {...form.register("slug", {
                  onChange: () => setSlugTouched(true),
                })}
              />
            </div>

            <FormField label="Description">
              <textarea
                rows={3}
                placeholder="Short story or merchandising note for this collection..."
                className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg shadow-admin-sm placeholder:text-admin-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
                {...form.register("description")}
              />
            </FormField>
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-admin-fg">
                  Products in Collection
                </h2>
                <p className="text-xs text-admin-fg-muted">
                  Manually pick which products belong to this collection.
                </p>
              </div>
              <Badge variant="info">{selectedIds.length} selected</Badge>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <SearchInput
                value={productSearch}
                onChange={setProductSearch}
                placeholder="Search products by title or SKU..."
                className="w-full sm:max-w-xs"
              />
              {selectedIds.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedIds([])}
                >
                  Clear selection
                </Button>
              )}
            </div>

            {products.length === 0 ? (
              <p className="rounded-admin-md border border-dashed border-admin-border p-6 text-center text-sm text-admin-fg-muted">
                No products exist in the catalog yet. Create products first, then
                add them here.
              </p>
            ) : filteredProducts.length === 0 ? (
              <p className="rounded-admin-md border border-dashed border-admin-border p-6 text-center text-sm text-admin-fg-muted">
                No products match &ldquo;{productSearch}&rdquo;.
              </p>
            ) : (
              <div className="max-h-96 divide-y divide-admin-border overflow-y-auto rounded-admin-lg border border-admin-border">
                {filteredProducts.map((p) => {
                  const checked = selectedSet.has(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProduct(p.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                        checked
                          ? "bg-admin-primary-soft/70"
                          : "hover:bg-admin-surface-hover"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                            checked
                              ? "border-admin-primary bg-admin-primary text-admin-primary-fg"
                              : "border-admin-border-strong bg-admin-surface"
                          )}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        {p.thumbnail ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.thumbnail}
                            alt={p.title}
                            className="h-9 w-9 shrink-0 rounded-admin-sm border border-admin-border object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-admin-sm border border-admin-border bg-admin-surface-muted text-admin-fg-subtle">
                            <Package className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-admin-fg">
                            {p.title}
                          </p>
                          <p className="truncate text-xs text-admin-fg-muted">
                            {formatCurrency(p.price, currency)}
                            {p.sku ? ` · ${p.sku}` : ""}
                          </p>
                        </div>
                      </div>
                      <Badge variant={p.isActive ? "success" : "neutral"}>
                        {p.isActive ? "Active" : "Draft"}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <div>
              <h2 className="text-base font-semibold text-admin-fg">
                Storefront SEO & Headings
              </h2>
              <p className="text-xs text-admin-fg-muted">
                Customize H1 heading, meta title, and meta description for this
                collection landing page.
              </p>
            </div>

            <SeoPreviewCard
              title={watchedSeoTitle}
              fallbackTitle={watchedH1 || watchedName || "Collection Title"}
              slugPath={`/collections/${watchedSlug || "collection-slug"}`}
              description={watchedSeoDesc}
              fallbackDescription={watchedDesc}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Page H1 tag (optional)"
                placeholder="Defaults to collection name"
                {...form.register("h1Tag")}
              />
              <Input
                label="Meta title (SEO title)"
                placeholder="50–60 characters recommended"
                {...form.register("seoTitle")}
              />
            </div>

            <FormField label="Meta description">
              <textarea
                rows={2}
                placeholder="Summary for search engines (140–160 characters)..."
                className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg shadow-admin-sm placeholder:text-admin-fg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
                {...form.register("seoDesc")}
              />
            </FormField>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Visibility & Order
            </h2>
            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="Active on storefront"
                  description="Show this collection on storefront pages."
                />
              )}
            />
            <Input
              label="Sort order"
              type="number"
              min={0}
              error={form.formState.errors.sortOrder?.message}
              {...form.register("sortOrder")}
            />
          </section>

          <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
            <h2 className="text-base font-semibold text-admin-fg">
              Collection Banner
            </h2>
            <Controller
              control={form.control}
              name="banner"
              render={({ field }) => (
                <SingleImagePicker
                  value={field.value}
                  onChange={field.onChange}
                  folder="collections"
                  label="Upload collection banner"
                  aspectClass="h-44"
                />
              )}
            />
          </section>
        </div>
      </div>
    </form>
  );
}
