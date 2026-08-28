import type { ListProduct } from './product';

export interface Campaign {
  id: string;
  name: string;
  description: string;
  ruleType: string;
  minAmount?: number;
  discountRate?: number;
  minQuantity?: number;
  freeQuantity?: number;
  productId?: string;
  categoryId?: string;
  brand?: string;
  endDate?: Date | string;
  isActive: boolean;
  product?: ListProduct;
}

export interface CreateCampaign {
  name: string;
  description: string;
  ruleType: string;
  minAmount?: number;
  discountRate?: number;
  minQuantity?: number;
  freeQuantity?: number;
  productId?: string;
  categoryId?: string;
  brand?: string;
  endDate?: Date | string;
  isActive: boolean;
}

export interface UpdateCampaign extends CreateCampaign {
  id: string;
}
