import { apiClient } from './api';
import { JOBS_BASE_URL } from './apiUrls';

export interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoriesResponse {
  categories: CategoryItem[];
}

export const categoryService = {
  // GET /api/categories
  getCategories: async (): Promise<CategoriesResponse> => {
    try {
      const response = await apiClient.get<CategoriesResponse>('/api/categories', {
        baseURL: JOBS_BASE_URL,
      });
      return response.data;
    } catch (error: any) {
      console.error('[categoryService] GET /api/categories FAILED:', {
        message: error?.message,
        status: error?.response?.status,
        data: error?.response?.data,
        url: `${error?.config?.baseURL || ''}${error?.config?.url || ''}`,
      });
      throw error;
    }
  },
};