export interface ListProductImage {
  id?: string;
  fileName?: string;
  path: string;
  showcase?: boolean;
}

export interface ProductCampaign {
  id: string;
  name: string;
  description?: string;
  ruleType: string;
  discountRate?: number;
  minAmount?: number;
  minQuantity?: number;
  freeQuantity?: number;
  productId?: string;
  categoryId?: string;
}

export interface ListProduct {
  id: string;
  name: string;
  stock: number;
  price: number;
  createdDate?: string | Date;
  updatedDate?: string | Date;
  productImageFiles?: ListProductImage[];
  imagePath?: string;
  categoryId?: string;
  brand?: string;
  campaigns?: ProductCampaign[];
  showOnHomepage?: boolean;
  averageRating?: number;
  reviewCount?: number;
}

export interface ProductListResponse {
  totalProductCount: number;
  products: ListProduct[];
}

export interface SearchSuggestion {
  text: string;
  type: string;
  targetId?: string;
}
