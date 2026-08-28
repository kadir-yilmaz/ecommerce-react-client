export interface ListFavoriteItem {
  favoriteItemId: string;
  productId: string;
  name?: string;
  price?: number;
  imagePath?: string;
  brand?: string;
}

export interface CreateFavoriteItem {
  productId: string;
}
