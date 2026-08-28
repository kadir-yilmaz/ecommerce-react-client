import { httpClient } from '../api/httpClient';
import type { Address, CreateAddress, UpdateAddress, AddressType } from '../models/address';

export const addressService = {
  async getUserAddresses(type?: AddressType): Promise<Address[]> {
    const qs = type !== undefined ? `type=${type}` : undefined;
    const res = await httpClient.get<Address[]>({
      controller: 'addresses',
      queryString: qs
    });
    return res || [];
  },

  async getAddressById(id: string): Promise<Address> {
    return await httpClient.get<Address>({
      controller: 'addresses'
    }, id);
  },

  async createAddress(createAddress: CreateAddress): Promise<Address> {
    return await httpClient.post<Address>({
      controller: 'addresses'
    }, createAddress);
  },

  async updateAddress(updateAddress: UpdateAddress): Promise<Address> {
    return await httpClient.put<Address>({
      controller: `addresses/${updateAddress.id}`
    }, updateAddress);
  },

  async deleteAddress(id: string): Promise<void> {
    await httpClient.delete({
      controller: 'addresses'
    }, id);
  },

  async setDefaultAddress(id: string, type: AddressType): Promise<any> {
    return await httpClient.post({
      controller: `addresses/${id}/set-default`,
      queryString: `type=${type}`
    }, {});
  }
};
