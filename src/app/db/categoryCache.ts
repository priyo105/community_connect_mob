import AsyncStorage from '@react-native-async-storage/async-storage';
import { CategoryItem, categoryService } from '../api/categoryService';

const CATEGORIES_STORAGE_KEY = '@app_job_categories_v1';
const CATEGORIES_UPDATED_AT_KEY = '@app_job_categories_updated_at_v1';

export interface CategoryOption {
  id: string;
  label: string;
  slug: string;
}

type Listener = (items: CategoryItem[]) => void;

let memoryCategories: CategoryItem[] = [];
const listeners = new Set<Listener>();

function normalizeActiveCategories(items?: CategoryItem[]): CategoryItem[] {
  if (!Array.isArray(items)) return [];
  return items.filter(
    (item) => item && item._id && item.name && item.isActive !== false
  );
}

function emit(items: CategoryItem[]) {
  memoryCategories = items;
  listeners.forEach((fn) => fn(items));
}

export const categoryCache = {
  getMemoryCategories(): CategoryItem[] {
    return memoryCategories;
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async loadFromStorage(): Promise<CategoryItem[]> {
    try {
      const raw = await AsyncStorage.getItem(CATEGORIES_STORAGE_KEY);
      if (!raw) return memoryCategories;
      const parsed = JSON.parse(raw);
      const active = normalizeActiveCategories(parsed);
      emit(active);
      return active;
    } catch (error) {
      console.warn('[categoryCache] Failed to read local categories:', error);
      return memoryCategories;
    }
  },

  async saveToStorage(items: CategoryItem[]): Promise<CategoryItem[]> {
    const active = normalizeActiveCategories(items);
    emit(active);
    try {
      await AsyncStorage.multiSet([
        [CATEGORIES_STORAGE_KEY, JSON.stringify(active)],
        [CATEGORIES_UPDATED_AT_KEY, new Date().toISOString()],
      ]);
    } catch (error) {
      console.warn('[categoryCache] Failed to save local categories:', error);
    }
    return active;
  },

  async refreshFromApi(): Promise<CategoryItem[]> {
    const res = await categoryService.getCategories();
    const list = Array.isArray(res)
      ? (res as unknown as CategoryItem[])
      : res?.categories;
    return categoryCache.saveToStorage(list ?? []);
  },

  async clearStorage(): Promise<void> {
    emit([]);
    try {
      await AsyncStorage.multiRemove([
        CATEGORIES_STORAGE_KEY,
        CATEGORIES_UPDATED_AT_KEY,
      ]);
    } catch (error) {
      console.warn('[categoryCache] Failed to clear local categories:', error);
    }
  },

  toDropdownOptions(items: CategoryItem[]): CategoryOption[] {
    return items.map((item) => ({
      id: item._id,
      label: item.name,
      slug: item.slug,
    }));
  },
};