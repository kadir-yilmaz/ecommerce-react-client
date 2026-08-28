export interface ProductReview {
  id: string;
  productId: string;
  productName?: string;
  productImagePath?: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  status: number;
  hasProfanity: boolean;
  hasPriceInfo: boolean;
  adminNote?: string;
  createdDate: string | Date;
  updatedDate: string | Date;
  likeCount?: number;
  dislikeCount?: number;
  currentUserReaction?: string | null;
}

export interface ReviewListResponse {
  reviews: ProductReview[];
  totalCount: number;
  averageRating: number;
  ratingDistribution: { [key: number]: number };
}
