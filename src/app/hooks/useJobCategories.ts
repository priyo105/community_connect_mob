import { useCallback, useEffect, useMemo, useState } from 'react';
import { CategoryItem } from '../api/categoryService';
import { CategoryOption, categoryCache } from '../db/categoryCache';

export function useJobCategories(autoSync = true) {
  const [categories, setCategories] = useState<CategoryItem[]>(() =>
    categoryCache.getMemoryCategories()
  );
  const [loading, setLoading] = useState<boolean>(
    categoryCache.getMemoryCategories().length === 0
  );

  const syncCategories = useCallback(async () => {
    try {
      const fresh = await categoryCache.refreshFromApi();
      setCategories(fresh);
      return fresh;
    } catch {
      return categoryCache.getMemoryCategories();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    (async () => {
      const cached = await categoryCache.loadFromStorage();
      if (active && cached.length > 0) {
        setCategories(cached);
        setLoading(false);
      }
      if (active && autoSync) {
        await syncCategories();
      } else if (active) {
        setLoading(false);
      }
    })();

    const unsubscribe = categoryCache.subscribe((updated) => {
      if (active) {
        setCategories(updated);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [autoSync, syncCategories]);

  const dropdownOptions: CategoryOption[] = useMemo(
    () => categoryCache.toDropdownOptions(categories),
    [categories]
  );

  return {
    categories,
    dropdownOptions,
    loading,
    syncCategories,
  };
}