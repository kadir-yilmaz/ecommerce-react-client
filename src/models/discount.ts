export interface CalculateDiscountItem {
  productId: string;
  quantity: number;
  price: number;
  categoryId?: string;
  brand?: string;
}

export interface CalculateDiscountRequest {
  items: CalculateDiscountItem[];
  couponCode?: string;
}

export interface DiscountDetail {
  discountName: string;
  discountType: string;
  discountAmount: number;
  description?: string;
}

export interface CalculateDiscountResponse {
  originalTotal: number;
  totalDiscount: number;
  finalTotal: number;
  isShippingFree: boolean;
  shippingFee: number;
  shippingThreshold: number;
  appliedDiscounts: DiscountDetail[];
}
