export interface RewardRule {
  id: string;
  name: string;
  minTotalSpent: number;
  periodInDays: number;
  rewardDiscountType: 'Amount' | 'Percentage' | 'FreeShipping' | string;
  rewardDiscountValue: number;
  rewardMaxDiscountAmount?: number;
  couponValidityDays: number;
  couponMinCartAmount: number;
  isActive: boolean;
  createdDate?: Date | string;
}

export interface CreateRewardRule {
  name: string;
  minTotalSpent: number;
  periodInDays: number;
  rewardDiscountType: string;
  rewardDiscountValue: number;
  rewardMaxDiscountAmount?: number;
  couponValidityDays: number;
  couponMinCartAmount: number;
  isActive: boolean;
}
