import { create } from 'zustand';

type Theme = 'light' | 'dark';
const KEY = 'orbric-theme';
const initial = (): Theme => {
  try {
    const s = localStorage.getItem(KEY);
    if (s === 'light' || s === 'dark') return s;
  } catch { /* ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};
const apply = (t: Theme) => {
  document.documentElement.classList.toggle('dark', t === 'dark');
  try { localStorage.setItem(KEY, t); } catch { /* ignore */ }
};

export const useThemeStore = create<{ theme: Theme; toggle: () => void }>((set, get) => {
  const t = initial();
  if (typeof document !== 'undefined') apply(t);
  return { theme: t, toggle: () => { const n = get().theme === 'dark' ? 'light' : 'dark'; apply(n); set({ theme: n }); } };
});
