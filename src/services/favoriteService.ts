import { httpClient } from '../api/httpClient';
import type { ListFavoriteItem } from '../models/favorite';

export const favoriteService = {
  async get(): Promise<ListFavoriteItem[]> {
    const res = await httpClient.get<ListFavoriteItem[]>({
      controller: 'favorites'
    });
    return res || [];
  },

  async add(productId: string): Promise<void> {
    await httpClient.post({
      controller: 'favorites'
    }, { productId });
  },

  async remove(favoriteItemId: string): Promise<void> {
    await httpClient.delete({
      controller: 'favorites'
    }, favoriteItemId);
  },

  async removeByProductId(productId: string): Promise<void> {
    await httpClient.delete({
      controller: 'favorites',
      action: 'product'
    }, productId);
  }
};
