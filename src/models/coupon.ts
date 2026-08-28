export interface CouponUserDto {
  userName: string;
  isUsed: boolean;
}

export interface DiscountCoupon {
  id: string;
  code: string;
  discountType: 'Amount' | 'Percentage' | 'FreeShipping' | string;
  discountValue: number;
  maxDiscountAmount?: number;
  minCartAmount: number;
  isActive: boolean;
  expirationDate?: Date | string;
  usedCount: number;
  scope: string;
  isRewardCoupon: boolean;
  assignedUsers?: CouponUserDto[];
  isUsed?: boolean;
  isExpired?: boolean;
}

export interface CreateDiscountCoupon {
  code: string;
  discountType: string;
  discountValue?: number;
  maxDiscountAmount?: number;
  minCartAmount: number;
  isActive: boolean;
  expirationDate?: Date | string;
  scope: string;
  userIds?: string[];
}
