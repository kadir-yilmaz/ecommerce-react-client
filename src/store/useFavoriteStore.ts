import { create } from 'zustand';
import type { ListFavoriteItem } from '../models/favorite';
import { favoriteService } from '../services/favoriteService';
import { notify } from '../utils/notification';

interface FavoriteState {
  items: ListFavoriteItem[];
  itemCount: number;
  isLoading: boolean;

  fetchFavorites: () => Promise<void>;
  toggleFavorite: (productId: string, isAuthenticated: boolean) => Promise<boolean>;
  isFavorite: (productId: string) => boolean;
  clear: () => void;
}

export const useFavoriteStore = create<FavoriteState>((set, get) => ({
  items: [],
  itemCount: 0,
  isLoading: false,

  fetchFavorites: async () => {
    try {
      const items = await favoriteService.get();
      set({ items: items || [], itemCount: (items || []).length });
    } catch {
      // Ignore if not logged in
    }
  },

  toggleFavorite: async (productId: string, isAuthenticated: boolean) => {
    if (!isAuthenticated) {
      notify.warning('Giriş Gerekli', 'Favorilere eklemek için lütfen giriş yapınız.');
      return false;
    }

    const currentItems = get().items;
    const existing = currentItems.find((item) => item.productId === productId);

    try {
      if (existing) {
        await favoriteService.remove(existing.favoriteItemId);
        await get().fetchFavorites();
        notify.info('Ürün favorilerden çıkarıldı.');
        return false;
      } else {
        await favoriteService.add(productId);
        await get().fetchFavorites();
        notify.success('Ürün favorilere eklendi.');
        return true;
      }
    } catch (error: any) {
      notify.error('İşlem gerçekleştirilemedi', error?.message);
      return false;
    }
  },

  isFavorite: (productId: string) => {
    return get().items.some((item) => item.productId === productId);
  },

  clear: () => {
    set({ items: [], itemCount: 0 });
  }
}));
