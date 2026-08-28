export interface OrderDiscount {
  discountName: string;
  discountType: string;
  discountAmount: number;
}

export interface OrderItem {
  id?: string;
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  imagePath?: string;
  totalPrice?: number;
}

export interface ListOrder {
  id: string;
  orderCode: string;
  userName: string;
  basePrice?: number;
  totalDiscount?: number;
  totalPrice: number;
  createdDate: string | Date;
  completed: boolean;
  status: number; // 0: Pending, 1: Preparing, 2: Shipped, 3: Delivered, 4: Cancelled
  cargoCompany?: string;
  trackingNumber?: string;
  orderDiscounts?: OrderDiscount[];
  orderItems?: OrderItem[];
  address?: string;
  description?: string;
}

export interface SingleOrder extends ListOrder {
  basketItems?: OrderItem[];
}

export interface CreateOrder {
  contactName: string;
  phoneNumber: string;
  city: string;
  district: string;
  neighborhood: string;
  postalCode: string;
  addressLine: string;
  cardHolderName: string;
  cardNumber: string;
  expireMonth: string;
  expireYear: string;
  cvv: string;
  couponCode?: string;
}
