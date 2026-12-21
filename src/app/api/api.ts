import axios from 'axios';
import { BASE_URL } from './apiUrls';
import tokenStorage from './tokenstorage';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const AUTH_SKIP_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh-token',
];

function isAuthRoute(url?: string): boolean {
  if (!url) return false;
  return AUTH_SKIP_PATHS.some((path) => url.includes(path));
}

apiClient.interceptors.request.use(
  async (config) => {
    if (!isAuthRoute(config.url)) {
      const token = await tokenStorage.getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token!);
    }
  });
  failedQueue = [];
};

function isAuthTokenExpiredError(error: any): boolean {
  const status = error.response?.status;
  if (status === 401) return true;

  if (status === 403) {
    const message = String(error.response?.data?.message || '').toLowerCase();
    return (
      message.includes('invalid or expired token') ||
      message.includes('token expired') ||
      message.includes('jwt expired')
    );
  }

  return false;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      originalRequest &&
      !isAuthRoute(originalRequest.url) &&
      isAuthTokenExpiredError(error) &&
      !originalRequest._retry
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await tokenStorage.getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const response = await axios.post(`${BASE_URL}/auth/refresh-token`, {
          refreshToken,
        });

        const payload = response.data?.data ?? response.data;
        const accessToken: string | undefined = payload?.accessToken;
        // Fallback to existing refreshToken if backend doesn't return a new one
        const newRefreshToken: string = payload?.refreshToken ?? refreshToken;

        if (!accessToken) {
          throw new Error('Refresh response did not include an accessToken');
        }

        await tokenStorage.setTokens(accessToken, newRefreshToken);

        apiClient.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        processQueue(null, accessToken);
        isRefreshing = false;

        return apiClient(originalRequest);
      } catch (refreshError: any) {
        console.error('[api] Refresh token failed:', {
          message: refreshError?.message,
          status: refreshError?.response?.status,
          data: refreshError?.response?.data,
        });

        processQueue(refreshError, null);
        isRefreshing = false;

        await tokenStorage.clearTokens();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);