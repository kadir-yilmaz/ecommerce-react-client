import axios from 'axios';
import { environment } from '../config/environment';

export const axiosInstance = axios.create({
  baseURL: environment.baseUrl,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request Interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const guestBasketId = localStorage.getItem('guest_basket_id');
    if (guestBasketId && config.headers) {
      config.headers['Basket-Id'] = guestBasketId;
    }

    if (config.data instanceof FormData && config.headers) {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    // If 401 Unauthorized, we can handle refresh token or session clearing if needed
    if (error.response && error.response.status === 401) {
      // Optional: Handle token refresh or logout
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
