import { httpClient } from '../api/httpClient';
import type { ProductReview, ReviewListResponse } from '../models/review';

export const reviewService = {
  async getUserReviews(): Promise<ProductReview[]> {
    const res = await httpClient.get<ProductReview[]>({
      controller: 'productreviews',
      action: 'my-reviews'
    });
    return res || [];
  },

  async getUnreviewedProducts(): Promise<any[]> {
    const res = await httpClient.get<any[]>({
      controller: 'productreviews',
      action: 'unreviewed'
    });
    return res || [];
  },

  async getProductReviews(productId: string, page = 0, size = 10): Promise<ReviewListResponse> {
    return await httpClient.get<ReviewListResponse>({
      controller: 'productreviews',
      action: productId,
      queryString: `page=${page}&size=${size}`
    });
  },

  async canUserReview(productId: string): Promise<{ canReview: boolean; reason?: string }> {
    return await httpClient.get<{ canReview: boolean; reason?: string }>({
      controller: 'productreviews',
      action: `can-review/${productId}`
    });
  },

  async getUserReview(productId: string): Promise<{ hasReview: boolean; review?: ProductReview }> {
    return await httpClient.get<{ hasReview: boolean; review?: ProductReview }>({
      controller: 'productreviews',
      action: `user/${productId}`
    });
  },

  async createReview(productId: string, rating: number, comment: string): Promise<any> {
    return await httpClient.post({
      controller: 'productreviews'
    }, { productId, rating, comment });
  },

  async updateReview(reviewId: string, rating: number, comment: string): Promise<any> {
    return await httpClient.put({
      controller: 'productreviews'
    }, { reviewId, rating, comment });
  },

  async deleteReview(reviewId: string): Promise<any> {
    return await httpClient.delete({
      controller: 'productreviews'
    }, reviewId);
  },

  async toggleReaction(reviewId: string, isLike: boolean): Promise<any> {
    return await httpClient.post({
      controller: 'productreviews',
      action: 'react'
    }, { reviewId, isLike });
  }
};

