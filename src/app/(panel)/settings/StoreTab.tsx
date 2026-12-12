"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button, Input, Select, Switch, toast } from "@/components/ui";
import { FormField } from "@/components/common/FormField";
import { SingleImagePicker } from "@/components/common/SingleImagePicker";
import type { SiteSettings, SocialPlatform } from "@/types/settings";
import { saveSiteSettingAction } from "./actions";

export function StoreTab({ initial }: { initial: SiteSettings }) {
  const router = useRouter();
  const [site, setSite] = React.useState<SiteSettings>(initial);
  const [saving, setSaving] = React.useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveSiteSettingAction(site);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Store settings saved");
    router.refresh();
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-admin-fg">
            Store Identity & Contact
          </h2>
          <p className="text-xs text-admin-fg-muted">
            Brand details, logos, currency, contact channels, announcements, and
            social links.
          </p>
        </div>
        <Button type="submit" loading={saving}>
          Save Store Settings
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
          <h3 className="text-sm font-semibold text-admin-fg">
            Brand & Currency
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Store name"
              required
              value={site.brand.name}
              onChange={(e) =>
                setSite({
                  ...site,
                  brand: { ...site.brand, name: e.target.value },
                })
              }
            />
            <Input
              label="Short name"
              required
              value={site.brand.shortName}
              onChange={(e) =>
                setSite({
                  ...site,
                  brand: { ...site.brand, shortName: e.target.value },
                })
              }
            />
          </div>

          <Input
            label="Tagline"
            value={site.brand.tagline}
            onChange={(e) =>
              setSite({
                ...site,
                brand: { ...site.brand, tagline: e.target.value },
              })
            }
          />

          <FormField label="SEO / Brand Description">
            <textarea
              rows={2}
              value={site.brand.description}
              onChange={(e) =>
                setSite({
                  ...site,
                  brand: { ...site.brand, description: e.target.value },
                })
              }
              className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg focus:border-admin-ring focus:outline-none"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Currency code"
              value={site.currency.code}
              onChange={(e) =>
                setSite({
                  ...site,
                  currency: {
                    ...site.currency,
                    code: e.target.value.toUpperCase(),
                  },
                })
              }
              placeholder="e.g. USD / INR"
            />
            <Input
              label="Symbol"
              value={site.currency.symbol}
              onChange={(e) =>
                setSite({
                  ...site,
                  currency: { ...site.currency, symbol: e.target.value },
                })
              }
              placeholder="e.g. $ / ₹"
            />
            <Input
              label="Locale"
              value={site.currency.locale}
              onChange={(e) =>
                setSite({
                  ...site,
                  currency: { ...site.currency, locale: e.target.value },
                })
              }
              placeholder="e.g. en-US / en-IN"
            />
          </div>

          <Select
            label="Header logo alignment"
            value={site.brand.logoPosition}
            onChange={(e) =>
              setSite({
                ...site,
                brand: {
                  ...site.brand,
                  logoPosition: e.target.value === "left" ? "left" : "center",
                },
              })
            }
            options={[
              { label: "Center", value: "center" },
              { label: "Left", value: "left" },
            ]}
          />
        </section>

        <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
          <h3 className="text-sm font-semibold text-admin-fg">
            Contact & Support
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Support email"
              type="email"
              required
              value={site.contact.email}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, email: e.target.value },
                })
              }
            />
            <Input
              label="Support phone"
              required
              value={site.contact.phone}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, phone: e.target.value },
                })
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="WhatsApp number"
              placeholder="e.g. 15550109999"
              value={site.contact.whatsappNumber}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, whatsappNumber: e.target.value },
                })
              }
            />
            <Input
              label="Support hours"
              placeholder="Mon – Sat, 10 AM – 7 PM"
              value={site.contact.hours}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, hours: e.target.value },
                })
              }
            />
          </div>

          <Input
            label="WhatsApp prefill message"
            value={site.contact.whatsappPrefill}
            onChange={(e) =>
              setSite({
                ...site,
                contact: { ...site.contact, whatsappPrefill: e.target.value },
              })
            }
          />

          <FormField label="Store / Business address">
            <textarea
              rows={2}
              value={site.contact.address}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, address: e.target.value },
                })
              }
              className="w-full rounded-admin-md border border-admin-border-strong bg-admin-surface px-3 py-2 text-sm text-admin-fg focus:border-admin-ring focus:outline-none"
            />
          </FormField>
        </section>
      </div>

      {/* Logos & Favicon */}
      <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
        <h3 className="text-sm font-semibold text-admin-fg">
          Brand Artwork (Logos & Favicon)
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Primary Logo (Light bg)">
            <SingleImagePicker
              value={site.brand.logoLight}
              onChange={(logoLight) =>
                setSite({ ...site, brand: { ...site.brand, logoLight } })
              }
              folder="brand"
              label="Upload light logo"
              aspectClass="h-28"
            />
          </FormField>
          <FormField label="Dark Logo (Dark bg)">
            <SingleImagePicker
              value={site.brand.logoDark}
              onChange={(logoDark) =>
                setSite({ ...site, brand: { ...site.brand, logoDark } })
              }
              folder="brand"
              label="Upload dark logo"
              aspectClass="h-28"
            />
          </FormField>
          <FormField label="Favicon">
            <SingleImagePicker
              value={site.brand.favicon}
              onChange={(favicon) =>
                setSite({ ...site, brand: { ...site.brand, favicon } })
              }
              folder="brand"
              label="Upload favicon"
              aspectClass="h-28"
            />
          </FormField>
          <FormField label="Social Share OG Image">
            <SingleImagePicker
              value={site.brand.ogImage}
              onChange={(ogImage) =>
                setSite({ ...site, brand: { ...site.brand, ogImage } })
              }
              folder="brand"
              label="Upload OG image"
              aspectClass="h-28"
            />
          </FormField>
        </div>
      </section>

      {/* Announcements */}
      <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-admin-fg">
              Announcement Bar Messages
            </h3>
            <p className="text-xs text-admin-fg-muted">
              Rotating top-bar messages with individual active switches.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setSite({
                ...site,
                announcements: [
                  ...site.announcements,
                  {
                    id: crypto.randomUUID(),
                    text: "",
                    href: "",
                    isActive: true,
                  },
                ],
              })
            }
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            Add Message
          </Button>
        </div>

        <div className="space-y-2.5">
          {site.announcements.map((ann, idx) => (
            <div
              key={ann.id}
              className="grid gap-2.5 rounded-admin-lg border border-admin-border p-3 sm:grid-cols-12 items-center"
            >
              <div className="sm:col-span-6">
                <Input
                  placeholder="Announcement text..."
                  value={ann.text}
                  onChange={(e) => {
                    const next = [...site.announcements];
                    next[idx] = { ...ann, text: e.target.value };
                    setSite({ ...site, announcements: next });
                  }}
                />
              </div>
              <div className="sm:col-span-3">
                <Input
                  placeholder="Link (optional)"
                  value={ann.href ?? ""}
                  onChange={(e) => {
                    const next = [...site.announcements];
                    next[idx] = { ...ann, href: e.target.value };
                    setSite({ ...site, announcements: next });
                  }}
                />
              </div>
              <div className="sm:col-span-2 flex justify-center">
                <Switch
                  checked={ann.isActive}
                  onCheckedChange={(checked) => {
                    const next = [...site.announcements];
                    next[idx] = { ...ann, isActive: checked };
                    setSite({ ...site, announcements: next });
                  }}
                  label={ann.isActive ? "On" : "Off"}
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Remove announcement"
                  onClick={() =>
                    setSite({
                      ...site,
                      announcements: site.announcements.filter(
                        (a) => a.id !== ann.id
                      ),
                    })
                  }
                  className="text-admin-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Social Links */}
      <section className="rounded-admin-xl border border-admin-border bg-admin-surface p-5 shadow-admin-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-admin-fg">Social Links</h3>
            <p className="text-xs text-admin-fg-muted">
              Displayed in the storefront footer.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setSite({
                ...site,
                socialLinks: [
                  ...site.socialLinks,
                  {
                    platform: "instagram",
                    href: "https://instagram.com/",
                    label: "Instagram",
                  },
                ],
              })
            }
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            Add Social Link
          </Button>
        </div>

        <div className="space-y-2.5">
          {site.socialLinks.map((link, idx) => (
            <div
              key={`${link.platform}-${idx}`}
              className="grid gap-2.5 rounded-admin-lg border border-admin-border p-3 sm:grid-cols-12 items-center"
            >
              <div className="sm:col-span-3">
                <Select
                  value={link.platform}
                  onChange={(e) => {
                    const platform = e.target.value as SocialPlatform;
                    const next = [...site.socialLinks];
                    next[idx] = {
                      ...link,
                      platform,
                      label:
                        platform.charAt(0).toUpperCase() + platform.slice(1),
                    };
                    setSite({ ...site, socialLinks: next });
                  }}
                  options={[
                    { label: "Instagram", value: "instagram" },
                    { label: "Facebook", value: "facebook" },
                    { label: "Pinterest", value: "pinterest" },
                    { label: "YouTube", value: "youtube" },
                    { label: "Twitter / X", value: "twitter" },
                  ]}
                />
              </div>
              <div className="sm:col-span-3">
                <Input
                  placeholder="Label"
                  value={link.label}
                  onChange={(e) => {
                    const next = [...site.socialLinks];
                    next[idx] = { ...link, label: e.target.value };
                    setSite({ ...site, socialLinks: next });
                  }}
                />
              </div>
              <div className="sm:col-span-5">
                <Input
                  placeholder="https://..."
                  value={link.href}
                  onChange={(e) => {
                    const next = [...site.socialLinks];
                    next[idx] = { ...link, href: e.target.value };
                    setSite({ ...site, socialLinks: next });
                  }}
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Remove social link"
                  onClick={() =>
                    setSite({
                      ...site,
                      socialLinks: site.socialLinks.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-admin-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
