import { httpClient } from '../api/httpClient';
import type { DiscountCoupon, CreateDiscountCoupon } from '../models/coupon';

export const couponService = {
  async getAllDiscountCoupons(): Promise<DiscountCoupon[]> {
    const res = await httpClient.get<{ coupons: DiscountCoupon[] }>({
      controller: 'discountcoupons'
    });
    return res.coupons || [];
  },

  async getPublicCoupons(): Promise<DiscountCoupon[]> {
    const res = await httpClient.get<{ coupons: DiscountCoupon[] }>({
      controller: 'discountcoupons',
      action: 'public'
    });
    return res.coupons || [];
  },

  async getMyCoupons(): Promise<DiscountCoupon[]> {
    const res = await httpClient.get<{ coupons: DiscountCoupon[] }>({
      controller: 'discountcoupons',
      action: 'my-coupons'
    });
    return res.coupons || [];
  },

  async createDiscountCoupon(coupon: CreateDiscountCoupon): Promise<void> {
    await httpClient.post({
      controller: 'discountcoupons'
    }, coupon);
  },

  async deleteDiscountCoupon(id: string): Promise<void> {
    await httpClient.delete({
      controller: 'discountcoupons'
    }, id);
  },

  async assignCouponToUsers(couponId: string, userIds: string[]): Promise<{ success: boolean; message: string }> {
    return await httpClient.post({
      controller: 'discountcoupons',
      action: 'assign-to-users'
    }, { couponId, userIds });
  }
};
