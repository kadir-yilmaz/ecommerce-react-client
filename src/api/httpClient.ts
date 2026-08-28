import type { AxiosRequestConfig } from 'axios';
import axiosInstance from './axiosInstance';

export interface RequestParameters {
  controller: string;
  action?: string;
  queryString?: string;
  headers?: Record<string, string>;
  baseUrl?: string;
  fullEndPoint?: string;
}

function buildUrl(req: RequestParameters, id?: string): string {
  if (req.fullEndPoint) return req.fullEndPoint;
  let url = `${req.baseUrl ? req.baseUrl : ''}/${req.controller}${req.action ? `/${req.action}` : ''}`;
  if (id) url += `/${id}`;
  if (req.queryString) url += `?${req.queryString}`;
  return url;
}

export const httpClient = {
  async get<T>(req: RequestParameters, id?: string, config?: AxiosRequestConfig): Promise<T> {
    const url = buildUrl(req, id);
    const response = await axiosInstance.get<T>(url, {
      headers: req.headers,
      ...config
    });
    return response.data;
  },

  async post<T, B = any>(req: RequestParameters, body?: B, config?: AxiosRequestConfig): Promise<T> {
    const url = buildUrl(req);
    const response = await axiosInstance.post<T>(url, body, {
      headers: req.headers,
      ...config
    });
    return response.data;
  },

  async put<T, B = any>(req: RequestParameters, body?: B, config?: AxiosRequestConfig): Promise<T> {
    const url = buildUrl(req);
    const response = await axiosInstance.put<T>(url, body, {
      headers: req.headers,
      ...config
    });
    return response.data;
  },

  async delete<T>(req: RequestParameters, id?: string, config?: AxiosRequestConfig): Promise<T> {
    const url = buildUrl(req, id);
    const response = await axiosInstance.delete<T>(url, {
      headers: req.headers,
      ...config
    });
    return response.data;
  }
};
