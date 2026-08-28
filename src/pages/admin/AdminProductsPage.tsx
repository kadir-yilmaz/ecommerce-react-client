import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { productService } from '../../services/productService';
import { fileService } from '../../services/fileService';
import { useCategoryStore } from '../../store/useCategoryStore';
import { formatCurrency } from '../../utils/formatters';
import { getProductImageUrl } from '../../utils/imageUtils';
import { notify } from '../../utils/notification';
import type { ListProduct } from '../../models/product';
import type { BaseUrl } from '../../models/baseUrl';

const PAGE_SIZE = 20;

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<ListProduct[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [baseUrl, setBaseUrl] = useState<BaseUrl | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedMainCategoryId, setSelectedMainCategoryId] = useState('');
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState('');
  const [showcaseOnly, setShowcaseOnly] = useState(false);

  // Toggling state tracker
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Delete Confirm Modal State
  const [deleteTargetProduct, setDeleteTargetProduct] = useState<ListProduct | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { categories, loadCategories } = useCategoryStore();

  // Separate main categories and subcategories
  const mainCategories = useMemo(() => {
    return categories.filter((c) => !c.parentCategoryId);
  }, [categories]);

  const subCategories = useMemo(() => {
    if (!selectedMainCategoryId) return [];
    return categories.filter(
      (c) => (c.parentCategoryId || '').toLowerCase() === selectedMainCategoryId.toLowerCase()
    );
  }, [categories, selectedMainCategoryId]);

  // Debounce search term
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(0);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Determine active category for query
  const activeCategoryId = useMemo(() => {
    return selectedSubCategoryId || selectedMainCategoryId || '';
  }, [selectedMainCategoryId, selectedSubCategoryId]);

  const loadData = useCallback(async (page = 0) => {
    setIsLoading(true);
    try {
      const [prodRes, baseRes] = await Promise.all([
        productService.read(
          page,
          PAGE_SIZE,
          activeCategoryId || undefined,
          undefined,
          debouncedSearch || undefined,
          showcaseOnly ? true : undefined
        ),
        fileService.getBaseStorageUrl().catch(() => ({ url: '' }))
      ]);

      setProducts(prodRes.products || []);
      setTotalCount(prodRes.totalProductCount || 0);
      setBaseUrl(baseRes);
      setCurrentPage(page);
    } catch {
      notify.error('Hata', 'Ürünler yüklenemedi.');
    } finally {
      setIsLoading(false);
    }
  }, [activeCategoryId, debouncedSearch, showcaseOnly]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadData(0);
  }, [loadData]);

  // Main category selection handler
  const handleMainCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedMainCategoryId(e.target.value);
    setSelectedSubCategoryId('');
    setCurrentPage(0);
  };

  // Subcategory selection handler
  const handleSubCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedSubCategoryId(e.target.value);
    setCurrentPage(0);
  };

  // Toggle Showcase status
  const handleToggleShowcase = async (productId: string, currentStatus: boolean) => {
    setTogglingId(productId);
    const newStatus = !currentStatus;

    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, showOnHomepage: newStatus } : p))
    );

    try {
      await productService.changeShowcaseStatus(productId, newStatus);
      notify.success(
        newStatus ? 'Vitrine Eklendi' : 'Vitrinden Kaldırıldı',
        newStatus ? 'Ürün ana sayfada sergileniyor.' : 'Ürün ana sayfadan kaldırıldı.'
      );
    } catch {
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, showOnHomepage: currentStatus } : p))
      );
      notify.error('Hata', 'Vitrin durumu güncellenemedi.');
    } finally {
      setTogglingId(null);
    }
  };

  // Reset all filters
  const handleClearFilters = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setSelectedMainCategoryId('');
    setSelectedSubCategoryId('');
    setShowcaseOnly(false);
    setCurrentPage(0);
  };

  // Handle Delete Confirmation
  const handleConfirmDelete = async () => {
    if (!deleteTargetProduct) return;
    setIsDeleting(true);
    try {
      await productService.delete(deleteTargetProduct.id);
      notify.success('Ürün Silindi', `"${deleteTargetProduct.name}" başarıyla silindi.`);
      setDeleteTargetProduct(null);
      await loadData(currentPage);
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'Ürün silinirken bir hata oluştu.');
    } finally {
      setIsDeleting(false);
    }
  };

  const selectedMainCategoryName = useMemo(() => {
    if (!selectedMainCategoryId) return '';
    return categories.find((c) => c.id === selectedMainCategoryId)?.name || '';
  }, [selectedMainCategoryId, categories]);

  const selectedSubCategoryName = useMemo(() => {
    if (!selectedSubCategoryId) return '';
    return categories.find((c) => c.id === selectedSubCategoryId)?.name || '';
  }, [selectedSubCategoryId, categories]);

  const hasActiveFilters = Boolean(searchTerm || selectedMainCategoryId || selectedSubCategoryId || showcaseOnly);
  const totalPages = Math.ceil(totalCount / PAGE_SIZE) || 1;

  return (
    <div className="admin-page-container">
      {/* Page Header */}
      <div className="admin-page-header">
        <div className="header-left">
          <h2 className="admin-page-title">Ürün Yönetimi</h2>
          <p className="admin-page-subtitle">Sistemdeki ürünleri filtreleyin, düzenleyin ve vitrin durumlarını yönetin ({totalCount} ürün)</p>
        </div>
        <div className="header-actions">
          <Link
            to="/admin/products/create"
            className="btn-create-product"
          >
            <i className="fa-solid fa-plus" />
            <span>Yeni Ürün Ekle</span>
          </Link>
        </div>
      </div>

      {/* Toolbar Card: Search Bar, Category Filters & Showcase Toggle */}
      <div className="admin-toolbar-card">
        {/* Search Bar */}
        <div className="admin-search-wrapper">
          <i className="fa-solid fa-magnifying-glass search-icon" />
          <input
            type="text"
            className="admin-search-input"
            placeholder="Ürün adı, marka veya anahtar kelime ile ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              className="admin-search-clear-btn"
              onClick={() => setSearchTerm('')}
              title="Aramayı temizle"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          )}
        </div>

        {/* Main Category Dropdown */}
        <div className="admin-filter-group">
          <select
            className="admin-filter-select"
            value={selectedMainCategoryId}
            onChange={handleMainCategoryChange}
          >
            <option value="">Tüm Ana Kategoriler</option>
            {mainCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Subcategory Dropdown */}
        <div className="admin-filter-group">
          <select
            className="admin-filter-select"
            value={selectedSubCategoryId}
            onChange={handleSubCategoryChange}
            disabled={!selectedMainCategoryId || subCategories.length === 0}
          >
            <option value="">
              {!selectedMainCategoryId
                ? 'Önce Ana Kategori Seçin'
                : subCategories.length === 0
                ? 'Alt Kategori Yok'
                : 'Tüm Alt Kategoriler'}
            </option>
            {subCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Showcase Filter Switch */}
        <div
          className={`admin-showcase-filter-chip ${showcaseOnly ? 'active' : ''}`}
          onClick={() => {
            setShowcaseOnly(!showcaseOnly);
            setCurrentPage(0);
          }}
          title="Yalnızca vitrinde (ana sayfada) sergilenen ürünleri filtrele"
        >
          <i className={`fa-solid ${showcaseOnly ? 'fa-star' : 'fa-star-half-stroke'}`} style={{ color: showcaseOnly ? '#f59e0b' : '#94a3b8' }} />
          <span>Sadece Vitrin</span>
          {showcaseOnly && <i className="fa-solid fa-check check-icon" style={{ marginLeft: '4px' }} />}
        </div>
      </div>

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="admin-active-filters-bar" style={{ marginBottom: '1.2rem' }}>
          <span className="filters-label">Aktif Filtreler:</span>
          {searchTerm && (
            <span className="filter-chip">
              Arama: <strong>"{searchTerm}"</strong>
              <button type="button" onClick={() => setSearchTerm('')}>
                <i className="fa-solid fa-xmark" />
              </button>
            </span>
          )}
          {selectedMainCategoryId && (
            <span className="filter-chip">
              Ana: <strong>{selectedMainCategoryName}</strong>
              <button
                type="button"
                onClick={() => {
                  setSelectedMainCategoryId('');
                  setSelectedSubCategoryId('');
                }}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </span>
          )}
          {selectedSubCategoryId && (
            <span className="filter-chip">
              Alt: <strong>{selectedSubCategoryName}</strong>
              <button type="button" onClick={() => setSelectedSubCategoryId('')}>
                <i className="fa-solid fa-xmark" />
              </button>
            </span>
          )}
          {showcaseOnly && (
            <span className="filter-chip showcase-chip">
              <i className="fa-solid fa-star" /> Vitrin Ürünleri
              <button type="button" onClick={() => setShowcaseOnly(false)}>
                <i className="fa-solid fa-xmark" />
              </button>
            </span>
          )}
          <button type="button" className="btn-clear-all-filters" onClick={handleClearFilters}>
            Filtreleri Temizle
          </button>
        </div>
      )}

      {/* Table & Data */}
      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
          <div style={{ width: '36px', height: '36px', border: '3px dashed var(--secondary-color, #f27a1a)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : products.length === 0 ? (
        <div className="admin-table-card" style={{ padding: '3.5rem 1rem', textAlign: 'center' }}>
          <i className="fa-solid fa-box-open" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '1rem' }} />
          <h4 style={{ color: '#1e293b', marginBottom: '6px' }}>Ürün Bulunamadı</h4>
          <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
            {hasActiveFilters
              ? 'Seçilen filtrelere uygun ürün bulunamadı. Filtreleri temizlemeyi deneyin.'
              : 'Henüz kayıtlı ürün bulunmuyor.'}
          </p>
          {hasActiveFilters && (
            <button type="button" className="btn-outline" style={{ marginTop: '1rem' }} onClick={handleClearFilters}>
              Filtreleri Sıfırla
            </button>
          )}
        </div>
      ) : (
        <div className="admin-table-card">
          <div className="admin-table-wrapper">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th style={{ width: '64px' }}>Görsel</th>
                  <th>Ürün Adı</th>
                  <th>Marka</th>
                  <th>Kategori</th>
                  <th>Fiyat</th>
                  <th>Stok Durumu</th>
                  <th style={{ width: '90px', textAlign: 'center' }}>Vitrin</th>
                  <th style={{ width: '100px', textAlign: 'center' }}>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {products.map((prod) => {
                  const cat = categories.find((c) => c.id === prod.categoryId);
                  const parentCat = cat?.parentCategoryId
                    ? categories.find((c) => c.id === cat.parentCategoryId)
                    : null;

                  return (
                    <tr key={prod.id}>
                      <td>
                        <img
                          src={getProductImageUrl(prod.imagePath, baseUrl?.url)}
                          alt={prod.name}
                          className="admin-prod-thumb"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/assets/default-product.png';
                          }}
                        />
                      </td>
                      <td>
                        <strong style={{ color: '#1e293b', display: 'block', fontSize: '0.92rem' }}>
                          {prod.name}
                        </strong>
                      </td>
                      <td>
                        {prod.brand ? (
                          <span style={{ fontWeight: 600, color: '#475569' }}>{prod.brand}</span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>-</span>
                        )}
                      </td>
                      <td>
                        {cat ? (
                          <span style={{ display: 'inline-flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 600, color: '#1e293b' }}>{cat.name}</span>
                            {parentCat && (
                              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                                {parentCat.name}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>-</span>
                        )}
                      </td>
                      <td>
                        <strong style={{ color: '#0f172a' }}>{formatCurrency(prod.price)}</strong>
                      </td>
                      <td>
                        <span className={`stock-chip ${prod.stock > 10 ? 'in-stock' : prod.stock > 0 ? 'low-stock' : 'out-stock'}`}>
                          {prod.stock > 0 ? `${prod.stock} Adet` : 'Tükendi'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                          <label className="admin-toggle-switch" title={prod.showOnHomepage ? 'Vitrinden Kaldır' : 'Vitrine Ekle'}>
                            <input
                              type="checkbox"
                              checked={Boolean(prod.showOnHomepage)}
                              disabled={togglingId === prod.id}
                              onChange={() => handleToggleShowcase(prod.id, Boolean(prod.showOnHomepage))}
                            />
                            <span className="admin-toggle-slider" />
                          </label>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              color: prod.showOnHomepage ? '#6366f1' : '#94a3b8'
                            }}
                          >
                            {prod.showOnHomepage ? 'Vitrinde' : 'Kapalı'}
                          </span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div className="admin-action-btn-group">
                          <Link
                            to={`/admin/products/edit/${prod.id}`}
                            className="admin-action-btn edit"
                            title="Ürünü Düzenle"
                          >
                            <i className="fa-solid fa-pen-to-square" />
                          </Link>
                          <button
                            type="button"
                            className="admin-action-btn delete"
                            title="Ürünü Sil"
                            onClick={() => setDeleteTargetProduct(prod)}
                          >
                            <i className="fa-solid fa-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="admin-pagination-row">
            <button
              type="button"
              disabled={currentPage <= 0}
              onClick={() => setCurrentPage((prev) => Math.max(0, prev - 1))}
              className="page-btn"
            >
              <i className="fa-solid fa-chevron-left" style={{ marginRight: '4px' }} /> Önceki
            </button>
            <span className="page-indicator">
              Sayfa <strong>{currentPage + 1}</strong> / {totalPages} ({totalCount} toplam ürün)
            </span>
            <button
              type="button"
              disabled={currentPage + 1 >= totalPages}
              onClick={() => setCurrentPage((prev) => prev + 1)}
              className="page-btn"
            >
              Sonraki <i className="fa-solid fa-chevron-right" style={{ marginLeft: '4px' }} />
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetProduct && (
        <div className="admin-modal-overlay" onClick={() => setDeleteTargetProduct(null)}>
          <div className="admin-modal-card confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header" style={{ background: '#fef2f2' }}>
              <h3 style={{ color: '#ef4444' }}>
                <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }} />
                Ürünü Sil
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setDeleteTargetProduct(null)}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ color: '#334155', fontSize: '0.95rem', margin: '0 0 12px 0' }}>
                <strong>"{deleteTargetProduct.name}"</strong> adlı ürünü silmek istediğinize emin misiniz?
              </p>
              <p style={{ color: '#64748b', fontSize: '0.85rem', margin: 0 }}>
                Bu işlem geri alınamaz ve ürüne ait kayıtlar sistemden kaldırılacaktır.
              </p>
            </div>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn-outline"
                style={{ padding: '8px 18px' }}
                onClick={() => setDeleteTargetProduct(null)}
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={isDeleting}
                className="btn-primary"
                style={{ background: '#ef4444', borderColor: '#ef4444', padding: '8px 22px' }}
                onClick={handleConfirmDelete}
              >
                {isDeleting ? 'Siliniyor...' : 'Evet, Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
