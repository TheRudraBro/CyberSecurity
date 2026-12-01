import { Timestamp } from 'firebase/firestore';
import type { Order } from './types';

const DEMO_ORDERS_KEY = 'orbric_demo_orders';

interface StoredDemoOrder extends Omit<Order, 'createdAt' | 'updatedAt' | 'statusHistory'> {
  createdAtMs: number;
  updatedAtMs?: number;
  statusHistory: { status: Order['orderStatus']; atMs: number; note?: string }[];
}

function readAll(): StoredDemoOrder[] {
  try {
    const raw = localStorage.getItem(DEMO_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function hydrate(s: StoredDemoOrder): Order {
  return {
    ...s,
    createdAt: Timestamp.fromMillis(s.createdAtMs),
    ...(s.updatedAtMs ? { updatedAt: Timestamp.fromMillis(s.updatedAtMs) } : {}),
    statusHistory: s.statusHistory.map((h) => ({
      status: h.status,
      at: Timestamp.fromMillis(h.atMs),
      ...(h.note ? { note: h.note } : {}),
    })),
  };
}

export function saveDemoOrder(input: Omit<Order, 'id' | 'orderId' | 'createdAt' | 'statusHistory'>): Order {
  const now = Date.now();
  const code = `ORB-${String(now).slice(-6)}`;
  const record: StoredDemoOrder = {
    ...input,
    id: code,
    orderId: code,
    createdAtMs: now,
    statusHistory: [
      {
        status: input.orderStatus,
        atMs: now,
        note: 'Demo order placed',
      },
    ],
  };

  const existing = readAll().filter((o) => o.id !== code);
  try {
    localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify([record, ...existing]));
  } catch {
    // Ignore storage quota errors in demo mode
  }

  return hydrate(record);
}

export function getDemoOrder(id: string): Order | null {
  const found = readAll().find((o) => o.id === id || o.orderId === id);
  return found ? hydrate(found) : null;
}

export function getDemoOrders(userId?: string): Order[] {
  const all = readAll().map(hydrate);
  return userId ? all.filter((o) => o.userId === userId) : all;
}