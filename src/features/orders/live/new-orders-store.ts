import { create } from "zustand";

/** Orders that arrived (Realtime) since the admin last opened the Orders page. Session only. */
interface NewOrdersState {
  count: number;
  add: () => void;
  reset: () => void;
}

export const useNewOrders = create<NewOrdersState>((set) => ({
  count: 0,
  add: () => set((s) => ({ count: s.count + 1 })),
  reset: () => set({ count: 0 }),
}));
