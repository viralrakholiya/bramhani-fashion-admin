"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { Button, Input, Switch, toast } from "@/components/ui";
import { FormField } from "@/components/common/FormField";
import { RichTextEditor } from "@/components/common/RichTextEditor";
import { SeoPreviewCard } from "@/components/common/SeoPreviewCard";
import { slugify } from "@/lib/utils";
import type { StaticPageItem } from "@/services/pages";
import { savePageAction } from "./actions";

const formSchema = z.object({
  title: z.string().trim().min(1, "Page title is required").max(160),
  slug: z.string().trim().max(180),
  h1Tag: z.string().trim().max(160),
  content: z.string().min(1, "Page content is required"),
  seoTitle: z.string().trim().max(200),
  seoDesc: z.string().trim().max(400),
  isActive: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

export function PageForm({ initial }: { initial?: StaticPageItem | null }) {
  const router = useRouter();
  const isEditing = Boolean(initial);
  const [slugTouched, setSlugTouched] = React.useState(Boolean(initial));

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: initial?.title ?? "",
      slug: initial?.slug ?? "",
      h1Tag: initial?.h1Tag ?? "",
      content: initial?.content ?? "",
      seoTitle: initial?.seoTitle ?? "",
      seoDesc: initial?.seoDesc ?? "",
      isActive: initial?.isActive ?? true,
    },
  });

  const watchedTitle = useWatch({ control: form.control, name: "title" });
  const watchedSlug = useWatch({ control: form.control, name: "slug" });
  const watchedH1 = useWatch({ control: form.control, name: "h1Tag" });
  const watchedSeoTitle = useWatch({ control: form.control, name: "seoTitle" });
  const watchedSeoDesc = useWatch({ control: form.control, name: "seoDesc" });

  React.useEffect(() => {
    if (!slugTouched) {
      form.setValue("slug", slugify(watchedTitle || ""));
    }
  }, [watchedTitle, slugTouched, form]);

  const onSubmit = async (values: FormValues) => {
    const res = await savePageAction(initial?.id ?? null, {
      title: values.title,
      slug: values.slug || slugify(values.title),
      h1Tag: values.h1Tag || null,
      content: values.content,
      seoTitle: values.seoTitle || null,
      seoDesc: values.seoDesc || null,
      isActive: values.isActive,
    });

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    toast.success(isEditing ? "Page updated" : "Page created");
    router.push("/pages");
    router.refresh();
  };

  const onInvalid = () => {
    const first = Object.values(form.formState.errors)[0];
    toast.error(first?.message || "Please check required page fields.");
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit, onInvalid)}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/pages"
            aria-label="Back to pages"
            className="inline-flex h-9 w-9 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
              {isEditing ? `Edit ${initial?.title}` : "New Static Page"}
            </h1>
            <p className="text-sm text-admin-fg-muted">
              Content is sanitized on the server before saving.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Link href="/pages">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" loading={form.formState.isSubmitting}>
            {isEditing ? "Save Page" : "Create Page"}
          </Button>
        </div>
      </div>

      <div className="rounded-admin-xl border border-admin-border bg-admin-surface p-6 shadow-admin-sm space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Page title"
            placeholder="e.g. About Us, FAQ, Privacy Policy"
            error={form.formState.errors.title?.message}
            {...form.register("title")}
          />
          <Input
            label="URL slug"
            placeholder="auto-generated"
            hint="Accessible at /pages/<slug>"
            error={form.formState.errors.slug?.message}
            {...form.register("slug", {
              onChange: () => setSlugTouched(true),
            })}
          />
        </div>

        <FormField
          label="Page content"
          required
          error={form.formState.errors.content?.message}
        >
          <Controller
            control={form.control}
            name="content"
            render={({ field }) => (
              <RichTextEditor
                value={field.value}
                onChange={field.onChange}
                minHeightClass="min-h-[300px]"
                placeholder="Write page headings, paragraphs, lists, and policy details..."
              />
            )}
          />
        </FormField>

        <div className="space-y-4 rounded-admin-lg border border-admin-border p-4">
          <h2 className="text-sm font-semibold text-admin-fg">
            Storefront SEO & Headings
          </h2>
          <SeoPreviewCard
            title={watchedSeoTitle}
            fallbackTitle={watchedH1 || watchedTitle || "Page Title"}
            slugPath={`/pages/${watchedSlug || "page-slug"}`}
            description={watchedSeoDesc}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Page H1 tag (optional)"
              placeholder="Defaults to page title"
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
        </div>

        <div className="rounded-admin-md border border-admin-border bg-admin-surface-muted/40 p-3.5">
          <Controller
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <Switch
                checked={field.value}
                onCheckedChange={field.onChange}
                label="Published on storefront"
              />
            )}
          />
        </div>
      </div>
    </form>
  );
}
