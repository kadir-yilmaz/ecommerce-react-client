import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { productService } from '../../../services/productService';
import { fileService } from '../../../services/fileService';
import { useCategoryStore } from '../../../store/useCategoryStore';
import { ProductCard } from '../../../components/shared/ProductCard';
import { parseSlug, base62ToUuid, generateCategoryUrl } from '../../../utils/slugUtils';
import type { ListProduct } from '../../../models/product';
import type { BaseUrl } from '../../../models/baseUrl';
import type { CategoryTreeNode } from '../../../models/category';

const SORT_OPTIONS = [
  { value: '', label: 'Önerilen Sıralama' },
  { value: 'price_asc', label: 'En Düşük Fiyat' },
  { value: 'price_desc', label: 'En Yüksek Fiyat' },
  { value: 'newest', label: 'En Yeniler' },
  { value: 'bestseller', label: 'Çok Satanlar' }
];

const PAGE_SIZE = 12;

interface ProductsPageProps {
  categoryIdFromSlug?: string;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({ categoryIdFromSlug }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { pageNo, slug } = useParams<{ pageNo?: string; slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const parsedSlug = useMemo(() => parseSlug(slug), [slug]);

  const categoryIdParam = useMemo(() => {
    if (categoryIdFromSlug) return categoryIdFromSlug;
    if (parsedSlug.type === 'category' && parsedSlug.id) return parsedSlug.id;
    const cat = searchParams.get('category');
    return cat ? (cat.includes('-') ? cat : base62ToUuid(cat)) : '';
  }, [categoryIdFromSlug, parsedSlug, searchParams]);

  const searchParam = searchParams.get('q') || searchParams.get('search') || '';
  const pageParam = searchParams.get('page');
  const currentPage = Math.max(1, parseInt(pageParam || pageNo || '1', 10));

  const brandParam = searchParams.get('brand') || '';
  const sortParam = searchParams.get('sort') || '';
  const minPriceParam = searchParams.get('minPrice') || '';
  const maxPriceParam = searchParams.get('maxPrice') || '';

  const { categoryTree, loadCategories, categories } = useCategoryStore();

  const [products, setProducts] = useState<ListProduct[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [baseUrl, setBaseUrl] = useState<BaseUrl | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Local price filter state
  const [minPrice, setMinPrice] = useState(minPriceParam);
  const [maxPrice, setMaxPrice] = useState(maxPriceParam);

  useEffect(() => {
    loadCategories();
    fileService.getBaseStorageUrl().then(setBaseUrl).catch(() => {});
  }, [loadCategories]);

  useEffect(() => {
    setMinPrice(minPriceParam);
    setMaxPrice(maxPriceParam);
  }, [minPriceParam, maxPriceParam]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const fetchProducts = async () => {
      try {
        const data = await productService.read(
          currentPage - 1,
          PAGE_SIZE,
          categoryIdParam || undefined,
          sortParam || undefined,
          searchParam || undefined,
          undefined,
          brandParam || undefined
        );

        if (!isMounted) return;

        let filtered = (data?.products || []).map((p) => ({
          ...p,
          imagePath: p.productImageFiles?.length
            ? p.productImageFiles.find((img) => img.showcase)?.path ?? p.productImageFiles[0].path
            : p.imagePath || ''
        }));

        // Client-side price filter if backend doesn't support query params for price
        if (minPriceParam) {
          const min = parseFloat(minPriceParam);
          if (!isNaN(min)) filtered = filtered.filter((p) => p.price >= min);
        }
        if (maxPriceParam) {
          const max = parseFloat(maxPriceParam);
          if (!isNaN(max)) filtered = filtered.filter((p) => p.price <= max);
        }

        setProducts(filtered);
        setTotalCount(data?.totalProductCount || 0);
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, [currentPage, categoryIdParam, searchParam, brandParam, sortParam, minPriceParam, maxPriceParam]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE) || 1;

  const getPageUrl = (page: number) => {
    const newParams = new URLSearchParams(searchParams);
    if (page > 1) {
      newParams.set('page', page.toString());
    } else {
      newParams.delete('page');
    }

    if (location.pathname.startsWith('/products') && !location.pathname.includes('-c-')) {
      const q = newParams.toString();
      return `/products/${page}${q ? `?${q}` : ''}`;
    }

    const q = newParams.toString();
    return `${location.pathname}${q ? `?${q}` : ''}`;
  };

  const navigateToPage = (page: number) => {
    navigate(getPageUrl(page));
  };

  const updateParam = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.delete('page'); // Reset to page 1 on filter change
    setSearchParams(newParams);

    if (location.pathname.startsWith('/products') && !location.pathname.includes('-c-')) {
      const q = newParams.toString();
      navigate(`/products/1${q ? `?${q}` : ''}`);
    } else {
      const q = newParams.toString();
      navigate(`${location.pathname}${q ? `?${q}` : ''}`);
    }
  };

  const handleCategorySelect = (category: { id: string; name?: string } | null) => {
    if (!category || !category.id) {
      // Clear category filter -> go to all products
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('category');
      newParams.delete('page');
      const q = newParams.toString();
      navigate(`/products/1${q ? `?${q}` : ''}`);
    } else {
      const catUrl = generateCategoryUrl(category);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('category');
      newParams.delete('page');
      const q = newParams.toString();
      navigate(`${catUrl}${q ? `?${q}` : ''}`);
    }
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
    setMinPrice('');
    setMaxPrice('');
    navigate('/products/1');
  };

  const handlePriceApply = () => {
    const newParams = new URLSearchParams(searchParams);
    if (minPrice) newParams.set('minPrice', minPrice);
    else newParams.delete('minPrice');

    if (maxPrice) newParams.set('maxPrice', maxPrice);
    else newParams.delete('maxPrice');

    newParams.delete('page');
    setSearchParams(newParams);

    if (location.pathname.startsWith('/products') && !location.pathname.includes('-c-')) {
      const q = newParams.toString();
      navigate(`/products/1${q ? `?${q}` : ''}`);
    } else {
      const q = newParams.toString();
      navigate(`${location.pathname}${q ? `?${q}` : ''}`);
    }
  };

  const selectedCategoryName = useMemo(() => {
    if (!categoryIdParam) return '';
    const cat = categories.find((c) => c.id.toLowerCase() === categoryIdParam.toLowerCase());
    return cat ? cat.name : '';
  }, [categoryIdParam, categories]);

  const isParentOfSelected = (node: CategoryTreeNode): boolean => {
    if (!categoryIdParam) return false;
    if (node.id.toLowerCase() === categoryIdParam.toLowerCase()) return true;
    if (!node.children || node.children.length === 0) return false;
    return node.children.some((child) => isParentOfSelected(child));
  };

  const hasActiveFilters = Boolean(
    categoryIdParam || searchParam || brandParam || sortParam || minPriceParam || maxPriceParam
  );

  return (
    <section className="products-page-container">
      {/* Top Sort & Filter Bar */}
      <div className="products-top-bar">
        <div className="top-bar-left">
          <button
            type="button"
            className="mobile-filter-trigger"
            onClick={() => setSidebarOpen(true)}
          >
            <i className="fa-solid fa-sliders" /> Filtreler
          </button>
          <span className="results-count">
            {isLoading ? 'Yükleniyor...' : `${totalCount} ürün listeleniyor`}
          </span>
        </div>

        <div className="top-bar-right">
          <div className="sort-wrapper">
            <i className="fa-solid fa-arrow-down-short-wide sort-icon" />
            <select
              value={sortParam}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="sort-select"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="active-filters-bar">
          {selectedCategoryName && (
            <span className="filter-chip" onClick={() => handleCategorySelect(null)}>
              Kategori: {selectedCategoryName}
              <i className="fa-solid fa-xmark" />
            </span>
          )}
          {searchParam && (
            <span
              className="filter-chip"
              onClick={() => {
                const p = new URLSearchParams(searchParams);
                p.delete('q');
                p.delete('search');
                setSearchParams(p);
                if (location.pathname === '/ara') {
                  navigate('/products/1');
                }
              }}
            >
              Arama: "{searchParam}"
              <i className="fa-solid fa-xmark" />
            </span>
          )}
          {brandParam && (
            <span className="filter-chip" onClick={() => updateParam('brand', '')}>
              Marka: {brandParam}
              <i className="fa-solid fa-xmark" />
            </span>
          )}
          {(minPriceParam || maxPriceParam) && (
            <span
              className="filter-chip"
              onClick={() => {
                const p = new URLSearchParams(searchParams);
                p.delete('minPrice');
                p.delete('maxPrice');
                setSearchParams(p);
                setMinPrice('');
                setMaxPrice('');
              }}
            >
              Fiyat: {minPriceParam || '0'} - {maxPriceParam || '∞'} TL
              <i className="fa-solid fa-xmark" />
            </span>
          )}
          <button type="button" onClick={clearAllFilters} className="clear-all-chip-btn">
            Tümünü Temizle
          </button>
        </div>
      )}

      {/* Sidebar Mobile Overlay */}
      {sidebarOpen && (
        <div className="sidebar-mobile-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main Content Layout */}
      <div className="products-main-layout">
        {/* Filter Sidebar */}
        <aside className={`products-filter-sidebar ${sidebarOpen ? 'open' : ''}`}>
          <div className="sidebar-mobile-header">
            <h4>Filtreler</h4>
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={() => setSidebarOpen(false)}
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>

          {/* Categories Filter */}
          <div className="filter-group">
            <h4 className="filter-group-title">
              <i className="fa-solid fa-layer-group" style={{ marginRight: '8px', color: 'var(--secondary-color)' }} />
              Kategoriler
            </h4>
            <ul className="category-filter-list">
              <li className={`cat-item ${categoryIdParam === '' ? 'active' : ''}`}>
                <button type="button" onClick={() => handleCategorySelect(null)}>
                  Tüm Kategoriler
                </button>
              </li>
              {categoryTree.map((root) => (
                <li
                  key={root.id}
                  className={`cat-item root ${
                    categoryIdParam.toLowerCase() === root.id.toLowerCase() || isParentOfSelected(root) ? 'active' : ''
                  }`}
                >
                  <button type="button" onClick={() => handleCategorySelect(root)}>
                    {root.name}
                  </button>

                  {/* Level 2 */}
                  {root.children && root.children.length > 0 && isParentOfSelected(root) && (
                    <ul className="cat-sublist">
                      {root.children.map((child) => (
                        <li
                          key={child.id}
                          className={`cat-subitem ${
                            categoryIdParam.toLowerCase() === child.id.toLowerCase() || isParentOfSelected(child) ? 'active' : ''
                          }`}
                        >
                          <button type="button" onClick={() => handleCategorySelect(child)}>
                            {child.name}
                          </button>

                          {/* Level 3 */}
                          {child.children && child.children.length > 0 && isParentOfSelected(child) && (
                            <ul className="cat-sublist-level3">
                              {child.children.map((subchild) => (
                                <li
                                  key={subchild.id}
                                  className={`cat-subitem ${
                                    categoryIdParam.toLowerCase() === subchild.id.toLowerCase() ? 'active' : ''
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleCategorySelect(subchild)}
                                  >
                                    {subchild.name}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Price Filter */}
          <div className="filter-group">
            <h4 className="filter-group-title">Fiyat Aralığı (TL)</h4>
            <div className="price-inputs-row">
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="price-filter-input"
              />
              <span className="price-separator">-</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="price-filter-input"
              />
              <button type="button" onClick={handlePriceApply} className="price-apply-btn">
                <i className="fa-solid fa-arrow-right" />
              </button>
            </div>
          </div>
        </aside>

        {/* Products Grid & Pagination */}
        <div className="products-grid-wrapper">
          {isLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem 0' }}>
              <div style={{ width: '44px', height: '44px', border: '4px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            </div>
          ) : products.length === 0 ? (
            <div className="empty-state" style={{ padding: '4rem 2rem' }}>
              <i className="fa-solid fa-box-open" style={{ fontSize: '48px', color: '#cbd5e1', marginBottom: '16px' }} />
              <h3 style={{ fontSize: '1.2rem', color: '#1e293b', marginBottom: '8px' }}>Aradığınız Kriterlere Uygun Ürün Bulunamadı</h3>
              <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                Filtrelerinizi değiştirmeyi veya temizlemeyi deneyebilirsiniz.
              </p>
              {hasActiveFilters && (
                <button type="button" onClick={clearAllFilters} className="btn-primary" style={{ display: 'inline-flex', width: 'auto', padding: '10px 24px' }}>
                  Filtreleri Temizle
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="products-grid">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    baseUrl={baseUrl?.url}
                    variant="standard"
                    showAddToCart={true}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="products-pagination">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => navigateToPage(Math.max(1, currentPage - 1))}
                    className="page-btn nav-btn"
                  >
                    <i className="fa-solid fa-chevron-left" />
                  </button>

                  {Array.from({ length: totalPages }).map((_, i) => {
                    const page = i + 1;
                    if (
                      page === 1 ||
                      page === totalPages ||
                      (page >= currentPage - 2 && page <= currentPage + 2)
                    ) {
                      return (
                        <Link
                          key={page}
                          to={getPageUrl(page)}
                          className={`page-btn ${page === currentPage ? 'active' : ''}`}
                        >
                          {page}
                        </Link>
                      );
                    }
                    if (page === currentPage - 3 || page === currentPage + 3) {
                      return (
                        <span key={page} className="page-dots">
                          ...
                        </span>
                      );
                    }
                    return null;
                  })}

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => navigateToPage(Math.min(totalPages, currentPage + 1))}
                    className="page-btn nav-btn"
                  >
                    <i className="fa-solid fa-chevron-right" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
};
