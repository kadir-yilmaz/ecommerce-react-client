import { create } from 'zustand';
import type { ListBasketItem } from '../models/basket';
import { basketService } from '../services/basketService';
import { notify } from '../utils/notification';

interface BasketState {
  items: ListBasketItem[];
  itemCount: number;
  isLoading: boolean;

  fetchBasket: () => Promise<void>;
  addToBasket: (productId: string, quantity?: number) => Promise<void>;
  updateQuantity: (basketItemId: string, quantity: number) => Promise<void>;
  removeItem: (basketItemId: string) => Promise<void>;
  clear: () => void;
}

export const useBasketStore = create<BasketState>((set, get) => ({
  items: [],
  itemCount: 0,
  isLoading: false,

  fetchBasket: async () => {
    try {
      const items = await basketService.get();
      const count = (items || []).reduce((acc, item) => acc + item.quantity, 0);
      set({ items: items || [], itemCount: count });
    } catch {
      // Ignored for unauthenticated/empty
    }
  },

  addToBasket: async (productId: string, quantity = 1) => {
    set({ isLoading: true });
    try {
      await basketService.add({ productId, quantity });
      await get().fetchBasket();
      notify.success('Ürün sepete eklendi.');
    } catch (error: any) {
      notify.error('Sepete eklenirken hata oluştu', error?.response?.data?.message || error?.message);
    } finally {
      set({ isLoading: false });
    }
  },

  updateQuantity: async (basketItemId: string, quantity: number) => {
    try {
      await basketService.updateQuantity({ basketItemId, quantity });
      await get().fetchBasket();
    } catch (error: any) {
      notify.error('Miktar güncellenemedi', error?.response?.data?.message || error?.message);
    }
  },

  removeItem: async (basketItemId: string) => {
    try {
      await basketService.remove(basketItemId);
      await get().fetchBasket();
      notify.info('Ürün sepetten kaldırıldı.');
    } catch (error: any) {
      notify.error('Ürün silinemedi', error?.response?.data?.message || error?.message);
    }
  },

  clear: () => {
    set({ items: [], itemCount: 0 });
  }
}));
