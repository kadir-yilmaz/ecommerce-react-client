import { create } from 'zustand';
import type { Category, CategoryTreeNode } from '../models/category';
import { categoryService } from '../services/categoryService';

function buildTree(categories: Category[], parentId: string | null = null): CategoryTreeNode[] {
  const normalizeId = (id?: string | null) => (id || '').toString().trim().toLowerCase();
  const normalizedParentId = normalizeId(parentId);

  return categories
    .filter((c) => normalizeId(c.parentCategoryId) === normalizedParentId)
    .map((c) => {
      const children = buildTree(categories, c.id);
      const childrenProductCount = children.reduce(
        (sum, child) => sum + (child.totalProductCount || 0),
        0
      );
      return {
        ...c,
        children,
        totalProductCount: (c.productCount || 0) + childrenProductCount,
        expanded: false
      };
    });
}

interface CategoryState {
  categories: Category[];
  categoryTree: CategoryTreeNode[];
  isLoading: boolean;
  loadCategories: (force?: boolean) => Promise<void>;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  categoryTree: [],
  isLoading: false,

  loadCategories: async (force = false) => {
    if (!force && get().categories.length > 0) return; // already loaded
    set({ isLoading: true });
    try {
      const res = await categoryService.getAll();
      if (res && res.categories) {
        const tree = buildTree(res.categories, null);
        set({ categories: res.categories, categoryTree: tree });
      }
    } catch (e) {
      console.error('Failed to load categories', e);
    } finally {
      set({ isLoading: false });
    }
  }
}));
