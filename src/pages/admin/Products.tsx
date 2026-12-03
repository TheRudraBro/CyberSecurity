import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox, Field, Input, Select, Switch, Textarea } from '@/components/ui/form';
import { EmptyState, ErrorState, PageHeading, Skeleton } from '@/components/ui/misc';
import { ImageUploader, NumInput, Section, Table, Td, Th, useAllCategories, useAllProducts } from './shared';
import { useCatalogStore } from '@/store/catalog';
import { STORE_CATEGORIES, STORE_PRODUCTS } from '@/data/storeData';
import { fromPrice } from '@/lib/pricing';
import { totalStock } from '@/lib/filters';
import { EDITION_LABEL, KIT_LABEL, SLEEVE_LABEL } from '@/lib/constants';
import { deleteImageByUrl } from '@/hooks/useUpload';
import { errMessage, formatBDT, slugify } from '@/lib/utils';
import type { EntityType, Edition, KitType, Product, Sleeve } from '@/lib/types';

function stripUndefined(obj: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(obj as Record<string, unknown>).filter(([, v]) => v !== undefined)
  );
}

export function ProductsList() {
  const { data, loading, error } = useAllProducts();
  const { data: cats } = useAllCategories();
  const settings = useCatalogStore((s) => s.settings);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [status, setStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  const rows = useMemo(
    () =>
      data.filter(
        (p) =>
          (!q || `${p.name} ${p.clubOrCountry} ${p.season}`.toLowerCase().includes(q.toLowerCase())) &&
          (!cat || p.categoryId === cat) &&
          (!status ||
            (status === 'published'
              ? p.isActive
              : status === 'draft'
                ? !p.isActive
                : totalStock(p) <= 0))
      ),
    [data, q, cat, status]
  );

  const syncDefaultsToDb = async () => {
    setSyncing(true);
    try {
      for (const c of STORE_CATEGORIES) {
        await setDoc(doc(db, 'categories', c.id), stripUndefined({ ...c, isDemo: false }), { merge: true });
      }
      for (const p of STORE_PRODUCTS) {
        const current = data.find((x) => x.id === p.id) ?? p;
        await setDoc(
          doc(db, 'products', current.id),
          stripUndefined({
            ...current,
            isDemo: false,
            createdAt: current.createdAt ?? serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
          { merge: true }
        );
      }
      toast.success('All jerseys and categories synced to database!');
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setSyncing(false);
    }
  };

  const remove = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      const isBuiltIn = STORE_PRODUCTS.some((sp) => sp.id === p.id);
      if (isBuiltIn) {
        await setDoc(doc(db, 'products', p.id), { isDeleted: true, isActive: false }, { merge: true });
      } else {
        await deleteDoc(doc(db, 'products', p.id));
      }
      p.images.forEach(deleteImageByUrl);
      toast.success('Product deleted');
    } catch (e) {
      toast.error(errMessage(e));
    }
  };

  const flip = (p: Product, f: 'isActive' | 'isFeatured' | 'isBestSeller') =>
    setDoc(
      doc(db, 'products', p.id),
      stripUndefined({ ...p, [f]: !p[f], isDemo: false, updatedAt: serverTimestamp() }),
      { merge: true }
    ).catch((e) => toast.error(errMessage(e)));

  return (
    <div>
      <PageHeading
        title="Products"
        description={`${data.length} jerseys in your catalogue.`}
        action={
          <Link to="/admin/products/new" className={buttonVariants()}>
            <Plus className="h-4 w-4" />
            New jersey
          </Link>
        }
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_200px_180px_auto]">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-10"
            placeholder="Search products"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search products"
          />
        </div>
        <Select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Unpublished</option>
          <option value="out">Out of stock</option>
        </Select>
        <Button variant="outline" loading={syncing} onClick={syncDefaultsToDb}>
          <RefreshCw className="h-4 w-4" />
          Sync all to DB
        </Button>
      </div>
      {error ? (
        <ErrorState message={error} />
      ) : loading ? (
        <Skeleton className="h-64" />
      ) : rows.length === 0 ? (
        <EmptyState icon={Search} title="No products found" description="Adjust the filters or add a new jersey." />
      ) : (
        <Table className="min-w-[900px]">
          <thead>
            <tr>
              <Th>Product</Th>
              <Th>Category</Th>
              <Th>Price</Th>
              <Th>Stock</Th>
              <Th>Featured</Th>
              <Th>Best seller</Th>
              <Th>Published</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const stock = totalStock(p);
              return (
                <tr key={p.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <img src={p.images[0]} alt="" className="h-14 w-11 rounded-media bg-secondary object-cover" />
                      <div>
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {EDITION_LABEL[p.edition]}, {p.season}
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td>{cats.find((c) => c.id === p.categoryId)?.name ?? p.categoryId}</Td>
                  <Td className="tabular-nums">{formatBDT(fromPrice(p, settings).price)}</Td>
                  <Td>
                    <span className={stock <= 0 ? 'font-semibold text-danger' : ''}>
                      {stock <= 0 ? 'Out of stock' : stock}
                    </span>
                  </Td>
                  <Td>
                    <Switch checked={p.isFeatured} onChange={() => flip(p, 'isFeatured')} label="Featured" />
                  </Td>
                  <Td>
                    <Switch checked={p.isBestSeller} onChange={() => flip(p, 'isBestSeller')} label="Best seller" />
                  </Td>
                  <Td>
                    <Switch checked={p.isActive} onChange={() => flip(p, 'isActive')} label="Published" />
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Link
                        to={`/admin/products/${p.id}`}
                        aria-label={`Edit ${p.name}`}
                        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${p.name}`}
                        onClick={() => remove(p)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}

const blank = (): Partial<Product> => ({
  name: '',
  categoryId: '',
  clubOrCountry: '',
  entityType: 'club',
  season: '',
  kitType: 'home',
  edition: 'fan',
  description: '',
  images: [],
  sleeveOptions: ['half', 'full'],
  prices: {},
  discountPrices: {},
  sizesAndStock: { S: 10, M: 15, L: 15, XL: 10 },
  isFeatured: false,
  isBestSeller: false,
  isTrending: false,
  isActive: true,
});

export function ProductForm() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const nav = useNavigate();
  const { data: products, loading } = useAllProducts();
  const { data: cats } = useAllCategories();
  const settings = useCatalogStore((s) => s.settings);
  const existing = products.find((p) => p.id === id);
  const [f, setF] = useState<Partial<Product> | null>(isNew ? blank() : null);
  const [slug, setSlug] = useState('');
  const [busy, setBusy] = useState(false);
  const [customSize, setCustomSize] = useState('');
  const form = f ?? (existing ? ({ ...existing } as Partial<Product>) : null);

  if (!isNew && loading && !existing) return <Skeleton className="h-96" />;
  if (!form) return <ErrorState message="Product not found." />;

  const set = <K extends keyof Product>(k: K, v: Product[K]) => setF({ ...form, [k]: v });
  const clubs = [...new Set(products.map((p) => p.clubOrCountry))];
  const setPrice = (k: 'prices' | 'discountPrices', s: Sleeve, n: number | undefined) =>
    setF({ ...form, [k]: { ...(form[k] ?? {}), [s]: n } });
  const toggleSleeve = (s: Sleeve) => {
    const cur = form.sleeveOptions ?? [];
    set('sleeveOptions', cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]);
  };
  const defaults = settings.defaultPrices[form.edition ?? 'fan'];

  const validate = () => {
    if (!form.name?.trim()) return 'Enter a product name.';
    if (!form.categoryId) return 'Choose a category.';
    if (!form.clubOrCountry?.trim()) return 'Enter the club or national team.';
    if (!form.season?.trim()) return 'Enter the season, e.g. 26/27.';
    if (!form.sleeveOptions?.length) return 'Offer at least one sleeve type.';
    if (!form.images?.length) return 'Upload at least one product image.';
    for (const s of form.sleeveOptions) {
      const list = form.prices?.[s] ?? defaults[s];
      const d = form.discountPrices?.[s];
      if (d !== undefined && d >= list) {
        return `The ${s} sleeve discount price must be lower than ${formatBDT(list)}.`;
      }
    }
    if (isNew) {
      const s = slugify(slug || form.name);
      if (!s) return 'Enter a valid name.';
      if (products.some((p) => p.id === s)) return 'A product with this URL slug already exists.';
    }
    return null;
  };

  const save = async () => {
    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }
    setBusy(true);
    const clean = (o?: Partial<Record<Sleeve, number>>) =>
      Object.fromEntries(
        Object.entries(o ?? {}).filter(([, val]) => val !== undefined && !Number.isNaN(val))
      );

    const data = {
      name: form.name!.trim(),
      categoryId: form.categoryId,
      clubOrCountry: form.clubOrCountry!.trim(),
      entityType: form.entityType ?? 'club',
      season: form.season!.trim(),
      kitType: form.kitType ?? 'home',
      edition: form.edition ?? 'fan',
      description: form.description ?? '',
      images: form.images,
      sleeveOptions: form.sleeveOptions,
      prices: clean(form.prices),
      discountPrices: clean(form.discountPrices),
      sizesAndStock: form.sizesAndStock ?? {},
      isFeatured: !!form.isFeatured,
      isBestSeller: !!form.isBestSeller,
      isTrending: !!form.isTrending,
      isActive: !!form.isActive,
      isDemo: false,
      updatedAt: serverTimestamp(),
    };

    try {
      if (isNew) {
        const s = slugify(slug || form.name!);
        await setDoc(
          doc(db, 'products', s),
          stripUndefined({
            ...data,
            id: s,
            slug: s,
            reserved: {},
            ratingAvg: 0,
            ratingCount: 0,
            soldCount: 0,
            createdAt: serverTimestamp(),
          })
        );
      } else {
        await setDoc(
          doc(db, 'products', id!),
          stripUndefined({
            ...(existing ?? {}),
            ...data,
            id: id!,
            slug: existing?.slug || id!,
            createdAt: existing?.createdAt ?? serverTimestamp(),
          })
        );
      }
      toast.success(isNew ? 'Product created' : 'Product saved');
      nav('/admin/products');
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const stockMap = form.sizesAndStock ?? {};
  const addSize = (s: string) => {
    const v = s.trim().toUpperCase();
    if (v && !(v in stockMap)) set('sizesAndStock', { ...stockMap, [v]: 0 });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeading
        title={isNew ? 'New jersey' : 'Edit jersey'}
        description={isNew ? 'Add a product to the storefront.' : form.name}
        action={
          <Link to="/admin/products" className={buttonVariants({ variant: 'outline' })}>
            Back to products
          </Link>
        }
      />
      <Section title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product name" className="sm:col-span-2">
            <Input
              value={form.name ?? ''}
              onChange={(e) => set('name', e.target.value)}
              placeholder="Real Madrid Home 26/27 Player Edition"
            />
          </Field>
          {isNew && (
            <Field label="URL slug" hint="Used in the product link. Cannot be changed later.">
              <Input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={slugify(form.name ?? '') || 'auto-from-name'}
              />
            </Field>
          )}
          <Field label="Category">
            <Select value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
              <option value="">Select category</option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Type">
            <Select value={form.entityType} onChange={(e) => set('entityType', e.target.value as EntityType)}>
              <option value="club">Football club</option>
              <option value="national">National team</option>
            </Select>
          </Field>
          <Field label={form.entityType === 'national' ? 'National team' : 'Club'}>
            <Input list="clubs" value={form.clubOrCountry ?? ''} onChange={(e) => set('clubOrCountry', e.target.value)} />
            <datalist id="clubs">
              {clubs.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Season">
            <Input
              value={form.season ?? ''}
              onChange={(e) => set('season', e.target.value)}
              placeholder="26/27 or 2026 or 1998"
            />
          </Field>
          <Field label="Kit">
            <Select value={form.kitType} onChange={(e) => set('kitType', e.target.value as KitType)}>
              {(Object.keys(KIT_LABEL) as KitType[]).map((k) => (
                <option key={k} value={k}>
                  {KIT_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Edition">
            <Select value={form.edition} onChange={(e) => set('edition', e.target.value as Edition)}>
              {(Object.keys(EDITION_LABEL) as Edition[]).map((k) => (
                <option key={k} value={k}>
                  {EDITION_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <Textarea rows={4} value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} />
          </Field>
        </div>
      </Section>
      <Section
        title="Images"
        description="The first image is the cover. Add a back view as the second image for the hover effect."
      >
        <ImageUploader images={form.images ?? []} onChange={(v) => set('images', v)} folder="products" />
      </Section>
      <Section
        title="Sleeves and pricing"
        description={`Leave a price empty to use the ${EDITION_LABEL[form.edition ?? 'fan']} default from Settings.`}
      >
        <div className="space-y-4">
          {(['half', 'full'] as Sleeve[]).map((s) => (
            <div key={s} className="grid items-end gap-3 sm:grid-cols-[170px_1fr_1fr]">
              <label className="flex items-center gap-2.5 pb-3 text-sm font-medium">
                <Checkbox checked={form.sleeveOptions?.includes(s)} onChange={() => toggleSleeve(s)} />
                {SLEEVE_LABEL[s]}
              </label>
              <Field label="Price (BDT)">
                <NumInput
                  value={form.prices?.[s]}
                  onChange={(n) => setPrice('prices', s, n)}
                  placeholder={String(defaults[s])}
                  disabled={!form.sleeveOptions?.includes(s)}
                />
              </Field>
              <Field label="Discount price (optional)">
                <NumInput
                  value={form.discountPrices?.[s]}
                  onChange={(n) => setPrice('discountPrices', s, n)}
                  placeholder="No discount"
                  disabled={!form.sleeveOptions?.includes(s)}
                />
              </Field>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Sizes and stock" description="Set available sizes and stock quantity for this jersey.">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Object.keys(stockMap).map((s) => (
              <div key={s} className="rounded-lg border border-border p-3">
                <div className="mb-2 flex items-center justify-between text-sm font-bold">
                  {s}
                  <button
                    type="button"
                    aria-label={`Remove size ${s}`}
                    className="text-xs font-normal text-muted-foreground hover:text-danger"
                    onClick={() => {
                      const rest = { ...stockMap };
                      delete rest[s];
                      set('sizesAndStock', rest);
                    }}
                  >
                    Remove
                  </button>
                </div>
                <NumInput
                  value={stockMap[s]}
                  onChange={(n) => set('sizesAndStock', { ...stockMap, [s]: Math.max(0, Math.floor(n ?? 0)) })}
                  aria-label={`Stock for ${s}`}
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {settings.sizes
              .filter((s) => !(s in stockMap))
              .map((s) => (
                <Button key={s} variant="outline" size="sm" onClick={() => addSize(s)}>
                  <Plus className="h-3.5 w-3.5" />
                  {s}
                </Button>
              ))}
            <div className="flex gap-2">
              <Input
                className="h-9 w-28"
                placeholder="Custom"
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                maxLength={6}
                aria-label="Custom size"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  addSize(customSize);
                  setCustomSize('');
                }}
              >
                Add size
              </Button>
            </div>
          </div>
        </div>
      </Section>
      <Section title="Visibility">
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ['isActive', 'Published', 'Visible on the storefront'],
              ['isFeatured', 'Featured', 'Highlighted in collections'],
              ['isBestSeller', 'Best seller', 'Shown in Best sellers'],
              ['isTrending', 'Trending', 'Shown in Trending jerseys'],
            ] as const
          ).map(([k, t, d]) => (
            <div key={k} className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
              <div>
                <p className="text-sm font-semibold">{t}</p>
                <p className="text-xs text-muted-foreground">{d}</p>
              </div>
              <Switch checked={!!form[k]} onChange={(v) => set(k, v)} label={t} />
            </div>
          ))}
        </div>
      </Section>
      <div className="sticky bottom-0 -mx-4 flex justify-end gap-3 border-t border-border bg-background p-4 sm:-mx-6 lg:-mx-8 lg:px-8">
        <Button variant="outline" onClick={() => nav('/admin/products')}>
          Cancel
        </Button>
        <Button size="lg" loading={busy} onClick={save}>
          {isNew ? 'Create jersey' : 'Save changes'}
        </Button>
      </div>
    </div>
  );
}