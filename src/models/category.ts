export interface Category {
  id: string;
  name: string;
  parentCategoryId?: string | null;
  showOnHomepage?: boolean;
  homepageOrder?: number;
  productCount?: number;
  totalProductCount?: number;
}

export interface CategoryTreeNode extends Category {
  children: CategoryTreeNode[];
  expanded?: boolean;
}

export interface CategoryListResponse {
  categories: Category[];
}
