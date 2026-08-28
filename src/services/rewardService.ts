import { httpClient } from '../api/httpClient';
import type { RewardRule } from '../models/reward';

export const rewardService = {
  async getAllRewardRules(): Promise<RewardRule[]> {
    const res = await httpClient.get<{ rules: RewardRule[] }>({
      controller: 'rewardrules'
    });
    return res.rules || [];
  },

  async getActiveRewardRules(): Promise<RewardRule[]> {
    const res = await httpClient.get<{ rules: RewardRule[] }>({
      controller: 'rewardrules',
      action: 'active'
    });
    return res.rules || [];
  },

  async getActive(): Promise<RewardRule[]> {
    return this.getActiveRewardRules();
  }
};
