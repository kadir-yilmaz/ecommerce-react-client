import type { ProductCampaign } from './product';

export interface ListBasketItem {
  basketItemId: string;
  name: string;
  price: number;
  quantity: number;
  productId: string;
  categoryId?: string;
  imagePath?: string;
  brand?: string;
  campaigns?: ProductCampaign[];
}

export interface CreateBasketItem {
  productId: string;
  quantity: number;
}

export interface UpdateBasketItem {
  basketItemId: string;
  quantity: number;
}
