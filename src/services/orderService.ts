import { httpClient } from '../api/httpClient';
import type { ListOrder, SingleOrder, CreateOrder } from '../models/order';

export const orderService = {
  async create(order: CreateOrder): Promise<any> {
    return await httpClient.post({
      controller: 'orders'
    }, order);
  },

  async getAllOrders(page = 0, size = 15): Promise<{ totalOrderCount: number; orders: ListOrder[] }> {
    const res = await httpClient.get<{ totalOrderCount: number; orders: ListOrder[] }>({
      controller: 'orders',
      queryString: `page=${page}&size=${size}`
    });
    return res || { totalOrderCount: 0, orders: [] };
  },

  async getOrdersByUser(page = 0, size = 10): Promise<{ totalOrderCount: number; orders: ListOrder[] }> {
    const res = await httpClient.get<{ totalOrderCount: number; orders: ListOrder[] }>({
      controller: 'orders',
      action: 'get-orders-by-user',
      queryString: `page=${page}&size=${size}`
    });
    return res || { totalOrderCount: 0, orders: [] };
  },

  async getOrderById(id: string): Promise<SingleOrder> {
    return await httpClient.get<SingleOrder>({
      controller: 'orders'
    }, id);
  },

  async completeOrder(id: string): Promise<any> {
    return await httpClient.get({
      controller: 'orders',
      action: 'complete-order'
    }, id);
  },

  async updateOrderStatus(id: string, status: number): Promise<any> {
    return await httpClient.put({
      controller: 'orders',
      action: `${id}/status/${status}`
    }, {});
  },

  async shipOrder(id: string, cargoCompany: string, trackingNumber: string): Promise<any> {
    return await httpClient.put({
      controller: 'orders',
      action: `${id}/ship`
    }, { cargoCompany, trackingNumber });
  },

  async deleteOrder(id: string): Promise<any> {
    return await httpClient.delete({
      controller: 'orders'
    }, id);
  }
};

