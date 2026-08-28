import { httpClient } from '../api/httpClient';
import type { ListProduct, ListProductImage, ProductListResponse, SearchSuggestion } from '../models/product';

export const productService = {
  async read(
    page: number = 0,
    size: number = 20,
    categoryId?: string,
    sortType?: string,
    searchTerm?: string,
    isShowcase?: boolean,
    brand?: string,
    productIds?: string
  ): Promise<ProductListResponse> {
    let queryString = `page=${page}&size=${size}`;
    if (categoryId) queryString += `&categoryId=${categoryId}`;
    if (sortType) queryString += `&sortType=${sortType}`;
    if (searchTerm) queryString += `&search=${encodeURIComponent(searchTerm)}`;
    if (isShowcase) queryString += `&isShowcase=true`;
    if (brand) queryString += `&brand=${encodeURIComponent(brand)}`;
    if (productIds) queryString += `&productIds=${productIds}`;

    return await httpClient.get<ProductListResponse>({
      controller: 'products',
      queryString
    });
  },

  async readById(id: string): Promise<ListProduct> {
    return await httpClient.get<ListProduct>({
      controller: 'products'
    }, id);
  },

  async readImages(id: string): Promise<ListProductImage[]> {
    return await httpClient.get<ListProductImage[]>({
      controller: 'products',
      action: 'GetProductImages'
    }, id);
  },

  async getSearchSuggestions(q: string): Promise<SearchSuggestion[]> {
    return await httpClient.get<SearchSuggestion[]>({
      controller: 'products',
      action: 'search-suggestions',
      queryString: `q=${encodeURIComponent(q)}`
    });
  },

  async create(product: { name: string; stock: number; price: number; categoryId?: string; brand?: string }): Promise<any> {
    return await httpClient.post({
      controller: 'products'
    }, product);
  },

  async update(product: { id: string; name: string; stock: number; price: number; categoryId?: string; brand?: string }): Promise<any> {
    return await httpClient.put({
      controller: 'products'
    }, product);
  },

  async changeShowcaseStatus(id: string, showOnHomepage: boolean): Promise<any> {
    return await httpClient.put({
      controller: 'products',
      action: 'change-showcase'
    }, { id, showOnHomepage });
  },

  async uploadImages(productId: string, formData: FormData): Promise<any> {
    return await httpClient.post({
      controller: 'products',
      action: 'Upload',
      queryString: `id=${productId}`
    }, formData);
  },

  async deleteImage(productId: string, imageId: string): Promise<any> {
    return await httpClient.delete({
      controller: 'products',
      action: 'DeleteProductImage',
      queryString: `imageId=${imageId}`
    }, productId);
  },

  async changeShowcaseImage(imageId: string, productId: string): Promise<any> {
    return await httpClient.get({
      controller: 'products',
      action: 'ChangeShowcaseImage',
      queryString: `imageId=${imageId}&productId=${productId}`
    });
  },

  async readImages(id: string): Promise<ListProductImage[]> {
    return await httpClient.get<ListProductImage[]>({
      controller: 'products',
      action: 'getproductimages'
    }, id);
  },

  async delete(id: string): Promise<any> {
    return await httpClient.delete({
      controller: 'products'
    }, id);
  }
};



