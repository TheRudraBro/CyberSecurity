import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { deleteImageByUrl, uploadImage } from '@/hooks/useUpload';
import { STORE_CATEGORIES, STORE_PRODUCTS } from '@/data/storeData';
import { cn, errMessage } from '@/lib/utils';
import type { Category, Product } from '@/lib/types';

export function useAllProducts() {
  const { data: remote, loading, error } = useCollection<Product & { isDeleted?: boolean }>(
    collection(db, 'products'),
    []
  );

  const data = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of STORE_PRODUCTS) {
      map.set(p.id, p);
    }
    for (const r of remote) {
      if (r.isDeleted) {
        map.delete(r.id);
      } else {
        const base = map.get(r.id);
        map.set(r.id, base ? { ...base, ...r, isDemo: false } : r);
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? 0;
      const tb = b.createdAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
  }, [remote]);

  return { data, loading, error };
}

export function useAllCategories() {
  const { data: remote, loading, error } = useCollection<Category & { isDeleted?: boolean }>(
    collection(db, 'categories'),
    []
  );

  const data = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of STORE_CATEGORIES) {
      map.set(c.id, c);
    }
    for (const r of remote) {
      if (r.isDeleted) {
        map.delete(r.id);
      } else {
        const base = map.get(r.id);
        map.set(r.id, base ? { ...base, ...r, isDemo: false } : r);
      }
    }
    return Array.from(map.values()).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [remote]);

  return { data, loading, error };
}

export const Table = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('overflow-x-auto rounded-panel border border-border', className)}>
    <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
  </div>
);
export const Th = ({ children, className }: { children?: ReactNode; className?: string }) => (
  <th className={cn('whitespace-nowrap border-b border-border bg-secondary px-4 py-3 text-xs font-semibold text-muted-foreground', className)}>
    {children}
  </th>
);
export const Td = ({ children, className, ...p }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn('border-b border-border px-4 py-3 align-middle last:border-b-0', className)} {...p}>
    {children}
  </td>
);

export function Section({ title, description, children, action }: { title: string; description?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-panel border border-border p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Multi/single image uploader. First image is the cover. */
export function ImageUploader({ images, onChange, folder, max = 8, allowSvg, square }: { images: string[]; onChange: (v: string[]) => void; folder: string; max?: number; allowSvg?: boolean; square?: boolean }) {
  const [busy, setBusy] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const add = async (files: FileList | null) => {
    if (!files) return;
    const list = Array.from(files).slice(0, max - images.length);
    setBusy(list.length);
    const urls: string[] = [];
    for (const f of list) {
      try {
        urls.push(await uploadImage(f, folder));
      } catch (e) {
        toast.error(`${f.name}: ${errMessage(e)}`);
      }
      setBusy((b) => b - 1);
    }
    onChange([...images, ...urls]);
  };
  const move = (i: number, d: number) => {
    const a = [...images];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    onChange(a);
  };
  return (
    <div className="flex flex-wrap gap-3">
      {images.map((src, i) => (
        <div key={`${src}-${i}`} className={cn('group relative overflow-hidden rounded-media border border-border bg-secondary', square ? 'h-24 w-24' : 'h-32 w-28')}>
          <img src={src} alt="" className="h-full w-full object-cover" />
          {i === 0 && images.length > 1 && <span className="absolute left-1 top-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">Cover</span>}
          <button type="button" aria-label="Remove image" onClick={() => { deleteImageByUrl(src); onChange(images.filter((_, k) => k !== i)); }} className="absolute right-1 top-1 rounded-full bg-background p-1 shadow">
            <X className="h-3 w-3" />
          </button>
          {images.length > 1 && (
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-background/90 px-1 py-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
              <button type="button" aria-label="Move earlier" onClick={() => move(i, -1)}><ArrowLeft className="h-4 w-4" /></button>
              <button type="button" aria-label="Move later" onClick={() => move(i, 1)}><ArrowRight className="h-4 w-4" /></button>
            </div>
          )}
        </div>
      ))}
      {Array.from({ length: busy }, (_, i) => (
        <div key={`b${i}`} className={cn('flex items-center justify-center rounded-media border border-dashed border-border', square ? 'h-24 w-24' : 'h-32 w-28')}>
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ))}
      {images.length + busy < max && (
        <button type="button" onClick={() => input.current?.click()} className={cn('flex flex-col items-center justify-center gap-1 rounded-media border border-dashed border-border text-xs text-muted-foreground hover:border-foreground hover:text-foreground', square ? 'h-24 w-24' : 'h-32 w-28')}>
          <ImagePlus className="h-5 w-5" />Upload
        </button>
      )}
      <input ref={input} type="file" multiple={max > 1} accept={`image/jpeg,image/png,image/webp,image/gif${allowSvg ? ',image/svg+xml' : ''}`} className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

export const NumInput = ({ value, onChange, ...p }: { value: number | undefined; onChange: (n: number | undefined) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) => (
  <input
    type="number"
    min={0}
    inputMode="numeric"
    value={value ?? ''}
    onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
    className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/70"
    {...p}
  />
);