import { httpClient } from '../api/httpClient';
import type { Category, CategoryListResponse } from '../models/category';

export const categoryService = {
  async getAll(): Promise<CategoryListResponse> {
    return await httpClient.get<CategoryListResponse>({
      controller: 'categories'
    });
  },

  async getById(id: string): Promise<Category> {
    return await httpClient.get<Category>({
      controller: 'categories'
    }, id);
  },

  async create(category: { name: string; parentCategoryId?: string; showOnHomepage?: boolean; homepageOrder?: number }): Promise<any> {
    return await httpClient.post({
      controller: 'categories'
    }, category);
  },

  async update(category: { id: string; name: string; parentCategoryId?: string; showOnHomepage?: boolean; homepageOrder?: number }): Promise<any> {
    return await httpClient.put({
      controller: 'categories'
    }, category);
  },

  async changeShowcaseStatus(categoryId: string, showOnHomepage: boolean): Promise<any> {
    return await httpClient.put({
      controller: 'categories',
      action: 'change-showcase'
    }, { id: categoryId, showOnHomepage });
  },

  async updateCategoryOrder(orders: { id: string; order: number }[]): Promise<any> {
    return await httpClient.put({
      controller: 'categories',
      action: 'update-order'
    }, { orders });
  },

  async delete(id: string): Promise<any> {
    return await httpClient.delete({
      controller: 'categories'
    }, id);
  }
};


