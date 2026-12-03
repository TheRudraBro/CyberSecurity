import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getCountFromServer, getDocs, limit, orderBy, query, Timestamp } from 'firebase/firestore';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { RefreshCw } from 'lucide-react';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { ErrorState, PageHeading, Panel, Skeleton } from '@/components/ui/misc';
import { StatusBadge } from '@/components/shop/OrderParts';
import { useAllProducts, Table, Td, Th } from './shared';
import { totalStock } from '@/lib/filters';
import { ORDER_STATUS } from '@/lib/constants';
import { formatBDT, formatDate } from '@/lib/utils';
import type { Order, OrderStatus } from '@/lib/types';

interface Stats {
  revenue: number;
  advance: number;
  orders: number;
  pending: number;
  completed: number;
  customers: number;
  recent: Order[];
  series: Order[];
}

const OPEN_STATUSES: OrderStatus[] = [
  'pending_payment_verification',
  'payment_verified',
  'confirmed',
  'processing',
  'shipped',
];

function toMillisSafe(ts: unknown): number {
  if (!ts) return Date.now();
  if (typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof (ts as { seconds?: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

function safeOrderStatus(status: unknown): OrderStatus {
  if (typeof status === 'string' && status in ORDER_STATUS) {
    return status as OrderStatus;
  }
  return 'pending_payment_verification';
}

export default function Dashboard() {
  const { data: rawProducts } = useAllProducts();
  const products = Array.isArray(rawProducts) ? rawProducts : [];
  const [s, setS] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [ordersSnap, customersSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(1000))),
        getCountFromServer(collection(db, 'users')),
      ]);

      const allOrders = ordersSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
      const sinceMs = Date.now() - 30 * 864e5;

      let pending = 0;
      let completed = 0;
      let revenue = 0;
      let advance = 0;

      for (const o of allOrders) {
        const st = safeOrderStatus(o.orderStatus);
        if (OPEN_STATUSES.includes(st)) pending++;
        if (st === 'delivered') {
          completed++;
          revenue += Number(o.total ?? 0);
        }
        if (o.paymentStatus === 'verified') {
          advance += Number(o.advanceAmount ?? 0);
        }
      }

      const series = allOrders
        .filter((o) => toMillisSafe(o.createdAt) >= sinceMs)
        .reverse();

      setS({
        orders: allOrders.length,
        pending,
        completed,
        customers: customersSnap.data().count,
        revenue,
        advance,
        recent: allOrders.slice(0, 6),
        series,
      });
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stock = useMemo(
    () => ({
      low: products.filter(
        (p) => p.isActive && totalStock(p) > 0 && Object.values(p.sizesAndStock ?? {}).some((n) => n > 0 && n <= 5)
      ).length,
      out: products.filter((p) => totalStock(p) <= 0).length,
    }),
    [products]
  );

  const daily = useMemo(() => {
    const days: { day: string; sales: number; orders: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5);
      days.push({ day: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), sales: 0, orders: 0 });
    }
    (s?.series ?? [])
      .filter((o) => o.orderStatus !== 'cancelled' && o.orderStatus !== 'rejected')
      .forEach((o) => {
        const idx = 29 - Math.floor((Date.now() - toMillisSafe(o.createdAt)) / 864e5);
        if (days[idx]) {
          days[idx].sales += Number(o.total ?? 0);
          days[idx].orders++;
        }
      });
    return days;
  }, [s]);

  const byStatus = useMemo(() => {
    const m: Partial<Record<OrderStatus, number>> = {};
    (s?.series ?? []).forEach((o) => {
      const st = safeOrderStatus(o.orderStatus);
      m[st] = (m[st] ?? 0) + 1;
    });
    return (Object.keys(ORDER_STATUS) as OrderStatus[]).map((k) => ({
      status: ORDER_STATUS[k].label.replace('Pending payment verification', 'Pending'),
      n: m[k] ?? 0,
    }));
  }, [s]);

  const cards = s
    ? [
        ['Total revenue', formatBDT(s.revenue), 'Delivered orders'],
        ['Advance collected', formatBDT(s.advance), 'Verified payments'],
        ['Total orders', String(s.orders), ''],
        ['Open orders', String(s.pending), 'Not yet delivered'],
        ['Completed orders', String(s.completed), ''],
        ['Customers', String(s.customers), ''],
        ['Products', String(products.length), `${products.filter((p) => p.isActive).length} published`],
        ['Low stock', String(stock.low), 'Products with a size at 5 or fewer'],
        ['Out of stock', String(stock.out), 'Products with no stock'],
      ]
    : [];

  const chart = { stroke: 'rgb(var(--foreground))', grid: 'rgb(var(--border))', text: 'rgb(var(--muted-foreground))' };
  const tip = {
    contentStyle: {
      background: 'rgb(var(--background))',
      border: '1px solid rgb(var(--border))',
      borderRadius: 10,
      fontSize: 12,
    },
  };

  return (
    <div>
      <PageHeading
        title="Overview"
        description="Live numbers from your orders and catalogue."
        action={
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />
      {error && <ErrorState message={error} onRetry={load} />}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        {!s && !error
          ? Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="h-28" />)
          : cards.map(([k, v, h]) => (
              <Panel key={k}>
                <p className="text-sm text-muted-foreground">{k}</p>
                <p className="display mt-1 text-3xl tabular-nums">{v}</p>
                {h && <p className="mt-1 text-xs text-muted-foreground">{h}</p>}
              </Panel>
            ))}
      </div>
      {s && s.pending > 0 && (
        <p className="mt-6 rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground">
          {s.pending} open order{s.pending === 1 ? '' : 's'}.{' '}
          <Link to="/admin/orders" className="underline">
            Review payments and orders
          </Link>
        </p>
      )}
      <div className="mt-8 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel>
          <h2 className="mb-4 font-bold">Sales, last 30 days</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ left: -12, right: 8 }}>
                <CartesianGrid stroke={chart.grid} vertical={false} />
                <XAxis dataKey="day" tick={{ fill: chart.text, fontSize: 11 }} interval={4} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: chart.text, fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip {...tip} formatter={(v: number) => [formatBDT(v), 'Sales']} />
                <Area type="monotone" dataKey="sales" stroke={chart.stroke} fill="rgb(var(--accent))" fillOpacity={0.55} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel>
          <h2 className="mb-4 font-bold">Orders by status, last 30 days</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStatus} layout="vertical" margin={{ left: 24, right: 8 }}>
                <CartesianGrid stroke={chart.grid} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: chart.text, fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="status" width={90} tick={{ fill: chart.text, fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip {...tip} cursor={{ fill: 'rgb(var(--secondary))' }} />
                <Bar dataKey="n" name="Orders" fill={chart.stroke} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
      <h2 className="display mb-4 mt-10 text-2xl">Latest orders</h2>
      {s &&
        (s.recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Date</Th>
                <Th>Total</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {s.recent.map((o) => (
                <tr key={o.id}>
                  <Td>
                    <Link to="/admin/orders" className="font-semibold hover:underline">
                      {o.orderId || o.id}
                    </Link>
                  </Td>
                  <Td>{o.customerDetails?.fullName || 'Customer'}</Td>
                  <Td>{formatDate(o.createdAt || Timestamp.now())}</Td>
                  <Td className="tabular-nums">{formatBDT(Number(o.total ?? 0))}</Td>
                  <Td>
                    <StatusBadge status={safeOrderStatus(o.orderStatus)} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ))}
    </div>
  );
}