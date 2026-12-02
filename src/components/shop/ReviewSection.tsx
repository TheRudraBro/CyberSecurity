import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  increment,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BadgeCheck, Flag, ImagePlus, MessageSquare, X } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { uploadImage, validateImage } from '@/hooks/useUpload';
import { useAuthStore } from '@/store/auth';
import { Button } from '@/components/ui/button';
import { Field, Select, Textarea } from '@/components/ui/form';
import { EmptyState, Skeleton, Stars, StarInput } from '@/components/ui/misc';
import { SafeImg } from '@/components/common/SafeImg';
import { errMessage, formatDate } from '@/lib/utils';
import type { Order, Product, Review } from '@/lib/types';

const schema = z.object({
  rating: z.number().min(1, 'Choose a star rating').max(5),
  reviewText: z.string().trim().min(10, 'Write at least 10 characters').max(1000),
});
type Values = z.infer<typeof schema>;

function withTimeout<T>(promise: Promise<T>, ms = 15000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(
        () =>
          reject(
            new Error(
              'Image upload timed out. Enable Firebase Storage in Firebase Console or submit without photos.'
            )
          ),
        ms
      )
    ),
  ]);
}

function useEligibility(productId: string) {
  const uid = useAuthStore((s) => s.user?.uid);
  const orders = useCollection<Order>(
    uid ? query(collection(db, 'orders'), where('userId', '==', uid)) : null,
    [uid]
  );
  const mine = useCollection<Review>(
    uid ? query(collection(db, 'reviews'), where('userId', '==', uid)) : null,
    [uid]
  );

  const myProductReviews = useMemo(
    () => mine.data.filter((r) => r.productId === productId),
    [mine.data, productId]
  );

  const deliveredOrders = useMemo(
    () => orders.data.filter((o) => o.orderStatus === 'delivered'),
    [orders.data]
  );

  const reviewedOrderIds = useMemo(
    () => new Set(myProductReviews.map((r) => r.orderId).filter(Boolean)),
    [myProductReviews]
  );

  const eligibleOrders = useMemo(
    () =>
      deliveredOrders.filter(
        (o) => o.items.some((i) => i.productId === productId) && !reviewedOrderIds.has(o.id)
      ),
    [deliveredOrders, productId, reviewedOrderIds]
  );

  const hasReviewed = myProductReviews.length > 0;
  const canReview = eligibleOrders.length > 0 || !hasReviewed;

  return {
    eligibleOrders,
    canReview,
    hasReviewed,
    loading: orders.loading || mine.loading,
  };
}

function ReviewForm({ product, orders }: { product: Product; orders: Order[] }) {
  const { user, profile } = useAuthStore();
  const uid = user!.uid;
  const [orderId, setOrderId] = useState(orders[0]?.id ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { rating: 0, reviewText: '' },
  });
  const rating = form.watch('rating');

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...files];
    for (const f of Array.from(list)) {
      const err = validateImage(f);
      if (err) {
        toast.error(`${f.name}: ${err}`);
        continue;
      }
      if (next.length < 4) next.push(f);
      else toast.error('You can add up to 4 photos.');
    }
    setFiles(next);
  };

  const submit = form.handleSubmit(async (v) => {
    setBusy(true);
    try {
      const images =
        files.length > 0
          ? await withTimeout(
              Promise.all(files.map((f) => uploadImage(f, `reviews/${uid}`))),
              15000
            )
          : [];

      const customerName =
        profile?.name || user?.displayName || user?.email?.split('@')[0] || 'Customer';
      const customerPhoto = profile?.photoURL || user?.photoURL || '';
      const selectedOrderId = orders.length > 0 ? orderId || orders[0].id : '';

      await addDoc(collection(db, 'reviews'), {
        productId: product.id,
        productName: product.name,
        orderId: selectedOrderId,
        userId: uid,
        customerName,
        customerPhoto,
        rating: v.rating,
        reviewText: v.reviewText.trim(),
        images,
        isPublished: true,
        reportCount: 0,
        createdAt: serverTimestamp(),
      });

      try {
        const pRef = doc(db, 'products', product.id);
        const pSnap = await getDoc(pRef);
        if (pSnap.exists()) {
          const data = pSnap.data();
          const prevCount = Number(data?.ratingCount ?? 0);
          const prevAvg = Number(data?.ratingAvg ?? 0);
          const nextCount = prevCount + 1;
          const nextAvg = Number(((prevAvg * prevCount + v.rating) / nextCount).toFixed(2));
          await updateDoc(pRef, { ratingCount: nextCount, ratingAvg: nextAvg });
        }
      } catch {
        // Ignore if product only exists in demo catalog
      }

      toast.success('Thanks for your review!');
      form.reset({ rating: 0, reviewText: '' });
      setFiles([]);
    } catch (e) {
      toast.error(errMessage(e));
    } finally {
      setBusy(false);
    }
  });

  return (
    <form onSubmit={submit} className="rounded-panel border border-border bg-secondary p-5 sm:p-6" noValidate>
      <h3 className="text-lg font-bold">Write a review</h3>
      <p className="mb-4 text-sm text-muted-foreground">
        {orders.length > 0
          ? 'You bought this jersey, so your review will show a verified purchase badge.'
          : 'Share your thoughts on the fit, fabric, and print quality.'}
      </p>
      {orders.length > 1 && (
        <Field label="Which order?" className="mb-4">
          <Select value={orderId} onChange={(e) => setOrderId(e.target.value)}>
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.orderId} ({formatDate(o.createdAt)})
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Your rating" error={form.formState.errors.rating?.message} className="mb-4">
        <StarInput value={rating} onChange={(n) => form.setValue('rating', n, { shouldValidate: true })} />
      </Field>
      <Field label="Your review" error={form.formState.errors.reviewText?.message} className="mb-4">
        <Textarea
          placeholder="How are the fit, fabric and print quality?"
          aria-invalid={!!form.formState.errors.reviewText}
          {...form.register('reviewText')}
        />
      </Field>
      <div className="mb-5">
        <p className="mb-1.5 text-sm font-medium">
          Photos <span className="font-normal text-muted-foreground">(optional, up to 4)</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {files.map((f, i) => (
            <div key={i} className="relative h-20 w-20 overflow-hidden rounded-media">
              <img
                src={URL.createObjectURL(f)}
                alt=""
                className="h-full w-full object-cover"
                onLoad={(e) => URL.revokeObjectURL((e.target as HTMLImageElement).src)}
              />
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => setFiles(files.filter((_, k) => k !== i))}
                className="absolute right-1 top-1 rounded-full bg-background p-1"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          {files.length < 4 && (
            <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-media border border-dashed border-border bg-background text-xs text-muted-foreground hover:border-foreground">
              <ImagePlus className="h-5 w-5" />
              Add
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
          )}
        </div>
      </div>
      <Button type="submit" loading={busy}>
        Submit review
      </Button>
    </form>
  );
}

export function ReviewSection({ product }: { product: Product }) {
  const { user } = useAuthStore();
  const loc = useLocation();
  const [sort, setSort] = useState('recent');
  const { data: rawReviews, loading, error } = useCollection<Review>(
    query(collection(db, 'reviews'), where('productId', '==', product.id)),
    [product.id]
  );
  const { eligibleOrders, canReview, hasReviewed, loading: eligLoading } = useEligibility(product.id);
  const [reported, setReported] = useState<string[]>([]);

  const data = useMemo(
    () => rawReviews.filter((r) => r.isPublished !== false),
    [rawReviews]
  );

  const stats = useMemo(() => {
    const dist = [0, 0, 0, 0, 0];
    data.forEach((r) => {
      if (r.rating >= 1 && r.rating <= 5) dist[r.rating - 1]++;
    });
    const avg = data.length ? data.reduce((a, r) => a + r.rating, 0) / data.length : 0;
    return { dist, avg };
  }, [data]);

  const sorted = useMemo(() => {
    const a = [...data];
    const t = (r: Review) => r.createdAt?.toMillis?.() ?? 0;
    if (sort === 'high') a.sort((x, y) => y.rating - x.rating || t(y) - t(x));
    else if (sort === 'low') a.sort((x, y) => x.rating - y.rating || t(y) - t(x));
    else a.sort((x, y) => t(y) - t(x));
    return a;
  }, [data, sort]);

  const report = async (id: string) => {
    if (!user) {
      toast.info('Sign in to report a review.');
      return;
    }
    try {
      await updateDoc(doc(db, 'reviews', id), { reportCount: increment(1) });
      setReported((r) => [...r, id]);
      toast.success('Thanks. Our team will take a look.');
    } catch (e) {
      toast.error(errMessage(e));
    }
  };

  return (
    <section aria-labelledby="reviews-h" className="scroll-mt-24" id="reviews">
      <h2 id="reviews-h" className="display text-2xl sm:text-3xl">
        Customer reviews
      </h2>
      {loading ? (
        <Skeleton className="mt-6 h-40 w-full" />
      ) : error ? (
        <p className="mt-4 text-sm text-danger">Reviews could not be loaded: {error}</p>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[320px_1fr]">
          <div>
            <div className="flex items-end gap-3">
              <span className="display-wide text-6xl">{data.length ? stats.avg.toFixed(1) : '0.0'}</span>
              <div className="pb-2">
                <Stars value={stats.avg} size={18} />
                <p className="mt-1 text-sm text-muted-foreground">
                  {data.length} review{data.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <ul className="mt-5 space-y-2" aria-label="Rating distribution">
              {[5, 4, 3, 2, 1].map((s) => (
                <li key={s} className="flex items-center gap-3 text-sm">
                  <span className="w-8 tabular-nums">{s} star</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                    <span
                      className="block h-full rounded-full bg-foreground"
                      style={{ width: data.length ? `${(stats.dist[s - 1] / data.length) * 100}%` : 0 }}
                    />
                  </span>
                  <span className="w-6 text-right tabular-nums text-muted-foreground">
                    {stats.dist[s - 1]}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              {!user ? (
                <p className="text-sm text-muted-foreground">
                  <Link
                    to={`/login?redirect=${encodeURIComponent(loc.pathname)}`}
                    className="font-semibold text-foreground underline"
                  >
                    Sign in
                  </Link>{' '}
                  to write a review for this jersey.
                </p>
              ) : !eligLoading && !canReview && hasReviewed ? (
                <p className="text-sm text-muted-foreground">
                  You have already reviewed this jersey. Thank you!
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-6">
            {user && !eligLoading && canReview && (
              <ReviewForm product={product} orders={eligibleOrders} />
            )}
            {data.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No reviews yet"
                description="Be the first to share how this jersey fits and feels."
              />
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">
                    {data.length} review{data.length === 1 ? '' : 's'}
                  </p>
                  <Select
                    className="h-10 w-48"
                    aria-label="Sort reviews"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="recent">Most recent</option>
                    <option value="high">Highest rated</option>
                    <option value="low">Lowest rated</option>
                  </Select>
                </div>
                <ul className="divide-y divide-border">
                  {sorted.map((r) => (
                    <li key={r.id} className="py-6 first:pt-0">
                      <div className="flex items-start gap-3">
                        {r.customerPhoto ? (
                          <img
                            src={r.customerPhoto}
                            alt=""
                            className="h-10 w-10 rounded-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background">
                            {r.customerName.charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="font-semibold">{r.customerName}</span>
                            {r.orderId && (
                              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <BadgeCheck className="h-3.5 w-3.5" />
                                Verified purchase
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <Stars value={r.rating} size={14} />
                            <span className="text-xs text-muted-foreground">
                              {formatDate(r.createdAt)}
                            </span>
                          </div>
                        </div>
                        <button
                          aria-label="Report review"
                          disabled={reported.includes(r.id)}
                          onClick={() => report(r.id)}
                          className="rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40"
                        >
                          <Flag className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed">
                        {r.reviewText}
                      </p>
                      {r.images?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {r.images.map((src) => (
                            <a
                              key={src}
                              href={src}
                              target="_blank"
                              rel="noreferrer noopener"
                              aria-label="Open review photo"
                            >
                              <SafeImg
                                src={src}
                                alt="Customer photo"
                                className="h-20 w-20 rounded-media object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}