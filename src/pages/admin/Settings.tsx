import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  limit,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { db } from "@/lib/firebase";
import { useCollection } from "@/hooks/useCollection";
import { useCatalogStore } from "@/store/catalog";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { PageHeading } from "@/components/ui/misc";
import { ImageUploader, NumInput, Section } from "./shared";
import { EDITION_LABEL, ZONE_LABEL } from "@/lib/constants";
import { PHONE_RE } from "@/lib/validation";
import { errMessage, formatDate } from "@/lib/utils";
import type { Banner, DeliveryZone, Edition, StoreSettings } from "@/lib/types";

interface Msg {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: { toDate: () => Date };
}

export default function AdminSettings() {
  const current = useCatalogStore((s) => s.settings);
  const [s, setS] = useState<StoreSettings>(current);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [size, setSize] = useState("");
  const msgs = useCollection<Msg>(
    query(
      collection(db, "contactMessages"),
      orderBy("createdAt", "desc"),
      limit(30),
    ),
    [],
  );
  useEffect(() => {
    if (!dirty) setS(current);
  }, [current, dirty]);
  const upd = (fn: (d: StoreSettings) => StoreSettings) => {
    setS((p) => fn(structuredClone(p)));
    setDirty(true);
  };

  const save = async () => {
    if (!s.storeName.trim()) return void toast.error("Enter a store name.");
    if (!PHONE_RE.test(s.bkashNumber.trim()))
      return void toast.error("Enter a valid bKash number, e.g. 01XXXXXXXXX.");
    if (!(s.advancePayment > 0))
      return void toast.error("The advance payment must be more than zero.");
    if (!/^#[0-9a-fA-F]{6}$/.test(s.accentColor))
      return void toast.error(
        "Accent colour must be a hex value like #4F0800.",
      );
    if (!s.sizes.length) return void toast.error("Keep at least one size.");
    setBusy(true);
    try {
      await setDoc(doc(db, "settings", "store"), {
        ...s,
        storeName: s.storeName.trim(),
        bkashNumber: s.bkashNumber.trim(),
      });
      toast.success("Settings saved. The storefront has updated.");
      setDirty(false);
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const banner = (i: number, patch: Partial<Banner>) =>
    upd((d) => {
      d.banners[i] = { ...d.banners[i], ...patch };
      return d;
    });

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeading
        title="Website settings"
        description="Everything here updates the storefront immediately after you save."
      />
      <Section title="Branding">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Store name">
            <Input
              value={s.storeName}
              onChange={(e) =>
                upd((d) => ({ ...d, storeName: e.target.value }))
              }
            />
          </Field>
          <Field label="Tagline">
            <Input
              value={s.tagline}
              onChange={(e) => upd((d) => ({ ...d, tagline: e.target.value }))}
            />
          </Field>
          <Field
            label="Accent colour"
            hint="Used for highlights, badges and selected states."
          >
            <div className="flex gap-2">
              <input
                type="color"
                aria-label="Pick accent colour"
                value={
                  /^#[0-9a-f]{6}$/i.test(s.accentColor)
                    ? s.accentColor
                    : "#4F0800"
                }
                onChange={(e) =>
                  upd((d) => ({ ...d, accentColor: e.target.value }))
                }
                className="h-11 w-14 cursor-pointer rounded-lg border border-border bg-background p-1"
              />
              <Input
                value={s.accentColor}
                onChange={(e) =>
                  upd((d) => ({ ...d, accentColor: e.target.value }))
                }
              />
            </div>
          </Field>
          <Field
            label="Store logo"
            hint="Optional. Replaces the ORBRIC wordmark. PNG or SVG with a transparent background."
          >
            <ImageUploader
              images={s.logoUrl ? [s.logoUrl] : []}
              onChange={(v) => upd((d) => ({ ...d, logoUrl: v[0] ?? "" }))}
              folder="branding"
              max={1}
              square
              allowSvg
            />
          </Field>
        </div>
      </Section>

      <Section
        title="Homepage banners"
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              upd((d) => ({
                ...d,
                banners: [
                  ...d.banners,
                  {
                    id: `b${Date.now()}`,
                    title: "",
                    subtitle: "",
                    image: "",
                    link: "/shop",
                    cta: "Shop now",
                  },
                ],
              }))
            }
          >
            <Plus className="h-4 w-4" />
            Add banner
          </Button>
        }
      >
        {s.banners.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No banners. Add one to show a promotion on the homepage.
          </p>
        )}
        <div className="space-y-4">
          {s.banners.map((b, i) => (
            <div key={b.id} className="rounded-lg border border-border p-4">
              <div className="mb-3 flex justify-between">
                <span className="text-sm font-bold">Banner {i + 1}</span>
                <button
                  aria-label="Remove banner"
                  onClick={() =>
                    upd((d) => ({
                      ...d,
                      banners: d.banners.filter((_, k) => k !== i),
                    }))
                  }
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Title">
                  <Input
                    value={b.title}
                    onChange={(e) => banner(i, { title: e.target.value })}
                  />
                </Field>
                <Field label="Button text">
                  <Input
                    value={b.cta}
                    onChange={(e) => banner(i, { cta: e.target.value })}
                  />
                </Field>
                <Field label="Subtitle" className="sm:col-span-2">
                  <Input
                    value={b.subtitle}
                    onChange={(e) => banner(i, { subtitle: e.target.value })}
                  />
                </Field>
                <Field label="Link">
                  <Input
                    value={b.link}
                    onChange={(e) => banner(i, { link: e.target.value })}
                    placeholder="/shop?edition=retro"
                  />
                </Field>
                <Field
                  label="Image"
                  hint="Wide image, about 1200 x 500. Keep the left side calm for text."
                >
                  <ImageUploader
                    images={b.image ? [b.image] : []}
                    onChange={(v) => banner(i, { image: v[0] ?? "" })}
                    folder="banners"
                    max={1}
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Payment and delivery">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="bKash payment number">
            <Input
              value={s.bkashNumber}
              onChange={(e) =>
                upd((d) => ({ ...d, bkashNumber: e.target.value }))
              }
              inputMode="tel"
            />
          </Field>
          <Field label="Advance payment (BDT)">
            <NumInput
              value={s.advancePayment}
              onChange={(n) => upd((d) => ({ ...d, advancePayment: n ?? 0 }))}
            />
          </Field>
          {(Object.keys(ZONE_LABEL) as DeliveryZone[]).map((z) => (
            <Field key={z} label={`Delivery: ${ZONE_LABEL[z]} (BDT)`}>
              <NumInput
                value={s.deliveryCharges[z]}
                onChange={(n) =>
                  upd((d) => {
                    d.deliveryCharges[z] = n ?? 0;
                    return d;
                  })
                }
              />
            </Field>
          ))}
        </div>
      </Section>

      <Section
        title="Default jersey prices"
        description="Used for any product without its own price. Product prices override these."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="pb-2 font-semibold">Edition</th>
                <th className="pb-2 font-semibold">Half sleeve</th>
                <th className="pb-2 font-semibold">Full sleeve</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(EDITION_LABEL) as Edition[]).map((e) => (
                <tr key={e}>
                  <td className="py-1.5 pr-4 font-medium">
                    {EDITION_LABEL[e]}
                  </td>
                  {(["half", "full"] as const).map((sl) => (
                    <td key={sl} className="py-1.5 pr-3">
                      <NumInput
                        value={s.defaultPrices[e][sl]}
                        onChange={(n) =>
                          upd((d) => {
                            d.defaultPrices[e][sl] = n ?? 0;
                            return d;
                          })
                        }
                        aria-label={`${EDITION_LABEL[e]} ${sl} sleeve price`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        title="Available sizes"
        description="The sizes offered across the store. Stock is set per product in Inventory."
      >
        <div className="flex flex-wrap items-center gap-2">
          {s.sizes.map((z) => (
            <span
              key={z}
              className="inline-flex items-center gap-1.5 rounded-full border border-border py-1 pl-3.5 pr-2 text-sm font-semibold"
            >
              {z}
              <button
                aria-label={`Remove size ${z}`}
                onClick={() =>
                  upd((d) => ({ ...d, sizes: d.sizes.filter((x) => x !== z) }))
                }
                className="rounded-full p-0.5 hover:bg-secondary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
          <Input
            className="h-9 w-24"
            placeholder="3XL"
            maxLength={6}
            value={size}
            onChange={(e) => setSize(e.target.value)}
            aria-label="New size"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const v = size.trim().toUpperCase();
                if (v && !s.sizes.includes(v))
                  upd((d) => ({ ...d, sizes: [...d.sizes, v] }));
                setSize("");
              }
            }}
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const v = size.trim().toUpperCase();
              if (v && !s.sizes.includes(v))
                upd((d) => ({ ...d, sizes: [...d.sizes, v] }));
              setSize("");
            }}
          >
            Add
          </Button>
        </div>
      </Section>

      <Section title="Contact and social links">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone">
            <Input
              value={s.contact.phone}
              onChange={(e) =>
                upd((d) => {
                  d.contact.phone = e.target.value;
                  return d;
                })
              }
            />
          </Field>
          <Field label="Email">
            <Input
              type="email"
              value={s.contact.email}
              onChange={(e) =>
                upd((d) => {
                  d.contact.email = e.target.value;
                  return d;
                })
              }
            />
          </Field>
          <Field label="Address">
            <Input
              value={s.contact.address}
              onChange={(e) =>
                upd((d) => {
                  d.contact.address = e.target.value;
                  return d;
                })
              }
            />
          </Field>
          <Field label="Opening hours">
            <Input
              value={s.contact.hours}
              onChange={(e) =>
                upd((d) => {
                  d.contact.hours = e.target.value;
                  return d;
                })
              }
            />
          </Field>
          {(["facebook", "instagram", "youtube", "x"] as const).map((k) => (
            <Field
              key={k}
              label={
                k === "x"
                  ? "X (Twitter) URL"
                  : `${k[0].toUpperCase()}${k.slice(1)} URL`
              }
            >
              <Input
                type="url"
                value={s.social[k]}
                onChange={(e) =>
                  upd((d) => {
                    d.social[k] = e.target.value;
                    return d;
                  })
                }
                placeholder="https://"
              />
            </Field>
          ))}
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-3 border-t border-border bg-background p-4 sm:-mx-6 lg:-mx-8 lg:px-8">
        {dirty && (
          <span className="text-sm text-muted-foreground">Unsaved changes</span>
        )}
        <Button
          variant="outline"
          disabled={!dirty}
          onClick={() => {
            setS(current);
            setDirty(false);
          }}
        >
          Discard
        </Button>
        <Button size="lg" loading={busy} disabled={!dirty} onClick={save}>
          Save settings
        </Button>
      </div>

      <Section
        title="Contact messages"
        description="Latest messages from the contact form."
      >
        {msgs.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">No messages.</p>
        ) : (
          <ul className="divide-y divide-border">
            {msgs.data.map((m) => (
              <li key={m.id} className="flex gap-3 py-4 first:pt-0">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold">
                    {m.name}{" "}
                    <a
                      className="font-normal underline"
                      href={`mailto:${m.email}`}
                    >
                      {m.email}
                    </a>
                  </p>
                  <p className="mt-1 whitespace-pre-line text-muted-foreground">
                    {m.message}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDate(m.createdAt as never, true)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete message"
                  onClick={() =>
                    deleteDoc(doc(db, "contactMessages", m.id)).catch((e) =>
                      toast.error(errMessage(e)),
                    )
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
