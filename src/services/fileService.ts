import { httpClient } from '../api/httpClient';
import { environment } from '../config/environment';
import type { BaseUrl } from '../models/baseUrl';

export const fileService = {
  async getBaseStorageUrl(): Promise<BaseUrl> {
    try {
      const data = await httpClient.get<any>({
        controller: 'files',
        action: 'GetBaseStorageUrl'
      });
      const resolvedUrl = data?.url || data?.Url || environment.baseUrl.replace(/\/api\/?$/, '');
      return { url: resolvedUrl };
    } catch {
      return { url: environment.baseUrl.replace(/\/api\/?$/, '') };
    }
  }
};
