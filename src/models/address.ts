export const AddressType = {
  Delivery: 0,
  Billing: 1,
  Both: 2
} as const;

export type AddressType = typeof AddressType[keyof typeof AddressType];

export const AddressCategory = {
  Home: 0,
  Work: 1,
  Other: 2
} as const;

export type AddressCategory = typeof AddressCategory[keyof typeof AddressCategory];

export interface Address {
  id: string;
  userId: string;
  addressType: AddressType;
  category: AddressCategory;
  closedDays?: string;
  title: string;
  isDefault: boolean;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  province: string;
  district: string;
  neighborhood: string;
  postalCode: string;
  addressDetail: string;
}

export interface CreateAddress {
  addressType: AddressType;
  category: AddressCategory;
  closedDays?: string;
  title: string;
  isDefault?: boolean;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  province: string;
  district: string;
  neighborhood: string;
  postalCode: string;
  addressDetail: string;
}

export interface UpdateAddress extends CreateAddress {
  id: string;
}
