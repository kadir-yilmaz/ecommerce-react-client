import { httpClient } from '../api/httpClient';
import type { CreateBasketItem, ListBasketItem, UpdateBasketItem } from '../models/basket';

function getGuestBasketId(): string | null {
  return localStorage.getItem('guest_basket_id');
}

function setGuestBasketId(id: string): void {
  localStorage.setItem('guest_basket_id', id);
}

function generateGuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const basketService = {
  async get(): Promise<ListBasketItem[]> {
    return await httpClient.get<ListBasketItem[]>({
      controller: 'baskets'
    });
  },

  async add(basketItem: CreateBasketItem): Promise<void> {
    if (!getGuestBasketId()) {
      setGuestBasketId(generateGuid());
    }
    await httpClient.post({
      controller: 'baskets'
    }, basketItem);
  },

  async updateQuantity(basketItem: UpdateBasketItem): Promise<void> {
    await httpClient.put({
      controller: 'baskets'
    }, basketItem);
  },

  async remove(basketItemId: string): Promise<void> {
    await httpClient.delete({
      controller: 'baskets'
    }, basketItemId);
  },

  async merge(guestBasketId: string): Promise<void> {
    await httpClient.post({
      controller: 'baskets',
      action: 'merge'
    }, { guestBasketId });
  }
};
