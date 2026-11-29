import { create } from 'zustand';

interface UIState {
  customize: { productId: string; editLineId?: string } | null;
  openCustomize: (productId: string, editLineId?: string) => void;
  closeCustomize: () => void;
  mobileNav: boolean;
  setMobileNav: (v: boolean) => void;
}
export const useUIStore = create<UIState>((set) => ({
  customize: null,
  openCustomize: (productId, editLineId) => set({ customize: { productId, editLineId } }),
  closeCustomize: () => set({ customize: null }),
  mobileNav: false,
  setMobileNav: (mobileNav) => set({ mobileNav }),
}));
