import { httpClient } from '../api/httpClient';
import type { CalculateDiscountRequest, CalculateDiscountResponse } from '../models/discount';

export const discountService = {
  async calculate(request: CalculateDiscountRequest): Promise<CalculateDiscountResponse> {
    const res = await httpClient.post<{ discountResponse?: CalculateDiscountResponse } | CalculateDiscountResponse>({
      controller: 'cartdiscount',
      action: 'calculate'
    }, request);

    if (res && 'discountResponse' in res && res.discountResponse) {
      return res.discountResponse;
    }
    return res as CalculateDiscountResponse;
  }
};
