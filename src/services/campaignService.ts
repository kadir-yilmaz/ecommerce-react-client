import { httpClient } from '../api/httpClient';
import type { Campaign } from '../models/campaign';

export const campaignService = {
  async getAllCampaigns(): Promise<Campaign[]> {
    const res = await httpClient.get<{ campaigns: Campaign[] }>({
      controller: 'campaigns'
    });
    return res.campaigns || [];
  },

  async getActiveCampaigns(): Promise<Campaign[]> {
    const res = await httpClient.get<{ campaigns: Campaign[] }>({
      controller: 'campaigns',
      action: 'active'
    });
    return res.campaigns || [];
  },

  async getActive(): Promise<Campaign[]> {
    return this.getActiveCampaigns();
  },

  async getCampaignById(id: string): Promise<Campaign> {
    return await httpClient.get<Campaign>({
      controller: 'campaigns',
      action: 'detail'
    }, id);
  }
};
