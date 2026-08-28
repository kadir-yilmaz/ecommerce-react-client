import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productService } from '../../services/productService';
import { fileService } from '../../services/fileService';
import { useCategoryStore } from '../../store/useCategoryStore';
import { getProductImageUrl } from '../../utils/imageUtils';
import { notify } from '../../utils/notification';
import type { ListProductImage } from '../../models/product';
import type { BaseUrl } from '../../models/baseUrl';
import brandsData from '../../assets/brands.json';

export const AdminProductEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { categories, loadCategories } = useCategoryStore();

  const [isLoading, setIsLoading] = useState(true);
  const [baseUrl, setBaseUrl] = useState<BaseUrl | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [stock, setStock] = useState<number | ''>('');
  const [selectedMainCategoryId, setSelectedMainCategoryId] = useState('');
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState('');

  // Brand autocomplete
  const [filteredBrands, setFilteredBrands] = useState<string[]>([]);
  const [showBrandSuggestions, setShowBrandSuggestions] = useState(false);

  // Existing Images State
  const [existingImages, setExistingImages] = useState<ListProductImage[]>([]);

  // New Images State
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);

  // Submitting State
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Categories & Product Data
  const loadProductData = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const [prod, prodImages, baseRes] = await Promise.all([
        productService.readById(id),
        productService.readImages(id).catch(() => []),
        fileService.getBaseStorageUrl().catch(() => ({ url: '' }))
      ]);

      setBaseUrl(baseRes);
      setName(prod.name || '');
      setBrand(prod.brand || '');
      setPrice(prod.price || 0);
      setStock(prod.stock || 0);
      setExistingImages(prodImages || []);

      // Category matching
      if (prod.categoryId && categories.length > 0) {
        const cat = categories.find((c) => c.id === prod.categoryId);
        if (cat) {
          if (cat.parentCategoryId) {
            setSelectedMainCategoryId(cat.parentCategoryId);
            setSelectedSubCategoryId(cat.id);
          } else {
            setSelectedMainCategoryId(cat.id);
            setSelectedSubCategoryId('');
          }
        }
      }
    } catch {
      notify.error('Hata', 'Ürün bilgileri yüklenemedi.');
    } finally {
      setIsLoading(false);
    }
  }, [id, categories]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    if (categories.length > 0) {
      loadProductData();
    }
  }, [categories, loadProductData]);

  // Main & Sub categories
  const mainCategories = useMemo(() => {
    return categories.filter((c) => !c.parentCategoryId);
  }, [categories]);

  const subCategories = useMemo(() => {
    if (!selectedMainCategoryId) return [];
    return categories.filter(
      (c) => (c.parentCategoryId || '').toLowerCase() === selectedMainCategoryId.toLowerCase()
    );
  }, [categories, selectedMainCategoryId]);

  const handleBrandChange = (val: string) => {
    setBrand(val);
    if (!val.trim()) {
      setFilteredBrands([]);
      setShowBrandSuggestions(false);
      return;
    }
    const matches = (brandsData as string[]).filter((b) =>
      b.toLowerCase().includes(val.toLowerCase())
    ).slice(0, 8);
    setFilteredBrands(matches);
    setShowBrandSuggestions(matches.length > 0);
  };

  const handleSelectBrand = (brandName: string) => {
    setBrand(brandName);
    setShowBrandSuggestions(false);
  };

  const handleMainCategoryChange = (val: string) => {
    setSelectedMainCategoryId(val);
    setSelectedSubCategoryId('');
  };

  // Delete existing image
  const handleDeleteExistingImage = async (imageId: string) => {
    if (!id) return;
    if (!window.confirm('Bu görseli silmek istediğinize emin misiniz?')) return;
    try {
      await productService.deleteImage(id, imageId);
      setExistingImages((prev) => prev.filter((img) => img.id !== imageId));
      notify.success('Görsel Silindi', 'Ürün görseli başarıyla kaldırıldı.');
    } catch {
      notify.error('Hata', 'Görsel silinemedi.');
    }
  };

  // Set as showcase image
  const handleSetShowcase = async (imageId: string) => {
    if (!id) return;
    try {
      await productService.changeShowcaseImage(imageId, id);
      setExistingImages((prev) =>
        prev.map((img) => ({
          ...img,
          showcase: img.id === imageId
        }))
      );
      notify.success('Vitrin Görseli Değiştirildi', 'Seçilen görsel ana vitrin görseli yapıldı.');
    } catch {
      notify.error('Hata', 'Vitrin görseli değiştirilemedi.');
    }
  };

  // Select new files
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      const newFiles = [...selectedFiles, ...filesArray];
      setSelectedFiles(newFiles);

      const newPreviews = filesArray.map((file) => URL.createObjectURL(file));
      setNewImagePreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const handleRemoveNewImage = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setNewImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    if (!name.trim()) {
      notify.error('Hata', 'Lütfen ürün adını giriniz.');
      return;
    }
    if (price === '' || price <= 0) {
      notify.error('Hata', 'Fiyat 0 dan büyük olmalıdır.');
      return;
    }
    if (stock === '' || stock < 0) {
      notify.error('Hata', 'Stok bilgisi zorunludur.');
      return;
    }

    const finalCategoryId = selectedSubCategoryId || selectedMainCategoryId || undefined;

    setIsSubmitting(true);
    try {
      // 1. Update product details
      await productService.update({
        id,
        name: name.trim(),
        brand: brand.trim() || undefined,
        price: Number(price),
        stock: Number(stock),
        categoryId: finalCategoryId
      });

      // 2. Upload new images if any
      if (selectedFiles.length > 0) {
        const formData = new FormData();
        selectedFiles.forEach((file) => {
          formData.append('files', file);
        });
        await productService.uploadImages(id, formData);
      }

      notify.success('Ürün Güncellendi', `"${name}" başarıyla güncellendi.`);
      navigate('/admin/products');
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'Ürün güncellenirken bir hata oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '5rem 0' }}>
        <div style={{ width: '40px', height: '40px', border: '3px dashed var(--secondary-color, #f27a1a)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  return (
    <div className="admin-product-form-container">
      {/* Header */}
      <div className="admin-form-page-header">
        <h2>Edit Product</h2>
        <Link to="/admin/products" className="btn-outline back-btn">
          <i className="fa-solid fa-arrow-left" /> Back to List
        </Link>
      </div>

      {/* Main Card */}
      <div className="admin-panel-card" style={{ marginTop: '1rem' }}>
        <form onSubmit={handleSubmit} className="admin-product-form">
          {/* Row 1: Brand & Name */}
          <div className="admin-form-row">
            {/* Brand */}
            <div className="admin-form-group position-relative">
              <label className="admin-form-label">Brand</label>
              <input
                type="text"
                className="admin-form-control"
                placeholder="Marka adı..."
                value={brand}
                onChange={(e) => handleBrandChange(e.target.value)}
                onFocus={() => {
                  if (brand.trim()) setShowBrandSuggestions(true);
                }}
                onBlur={() => setTimeout(() => setShowBrandSuggestions(false), 200)}
              />
              <span className="admin-form-hint">Opsiyonel</span>

              {showBrandSuggestions && filteredBrands.length > 0 && (
                <div className="admin-autocomplete-dropdown">
                  {filteredBrands.map((b) => (
                    <div
                      key={b}
                      className="admin-autocomplete-item"
                      onClick={() => handleSelectBrand(b)}
                    >
                      {b}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Name */}
            <div className="admin-form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="admin-form-label">
                  Name <span className="req">*</span>
                </label>
                <span className="admin-char-counter">{name.length} / 150</span>
              </div>
              <input
                type="text"
                required
                maxLength={150}
                className="admin-form-control"
                placeholder="Ürün adı..."
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          </div>

          {/* Row 2: Stock & Price */}
          <div className="admin-form-row">
            {/* Stock */}
            <div className="admin-form-group">
              <label className="admin-form-label">
                Stock <span className="req">*</span>
              </label>
              <input
                type="number"
                required
                min="0"
                className="admin-form-control"
                placeholder="Stok miktarı"
                value={stock}
                onChange={(e) => setStock(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
              />
            </div>

            {/* Price */}
            <div className="admin-form-group">
              <label className="admin-form-label">
                Price <span className="req">*</span>
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                className="admin-form-control"
                placeholder="Fiyat (TL)"
                value={price}
                onChange={(e) => setPrice(e.target.value === '' ? '' : parseFloat(e.target.value))}
              />
            </div>
          </div>

          {/* Row 3: Categories */}
          <div className="admin-form-row">
            {/* Main Category */}
            <div className="admin-form-group">
              <label className="admin-form-label">Ana Kategori</label>
              <select
                className="admin-form-control"
                value={selectedMainCategoryId}
                onChange={(e) => handleMainCategoryChange(e.target.value)}
              >
                <option value="">-- Ana Kategori Seçiniz --</option>
                {mainCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Sub Category */}
            <div className="admin-form-group">
              <label className="admin-form-label">Alt Kategori</label>
              <select
                className="admin-form-control"
                value={selectedSubCategoryId}
                onChange={(e) => setSelectedSubCategoryId(e.target.value)}
                disabled={!selectedMainCategoryId}
              >
                <option value="">
                  {!selectedMainCategoryId
                    ? '-- Önce Ana Kategori Seçiniz --'
                    : subCategories.length === 0
                    ? '-- Alt Kategori Yok --'
                    : '-- Alt Kategori Seçiniz --'}
                </option>
                {subCategories.map((subCat) => (
                  <option key={subCat.id} value={subCat.id}>
                    {subCat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Current Images Section */}
          <div className="admin-form-group" style={{ marginTop: '1.2rem' }}>
            <label className="admin-form-label" style={{ fontSize: '0.95rem' }}>Current Images</label>
            {existingImages.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '6px 0 12px 0' }}>
                No images attached to this product yet.
              </p>
            ) : (
              <div className="admin-existing-images-grid">
                {existingImages.map((img, idx) => (
                  <div
                    key={img.id || idx}
                    className={`admin-image-card ${img.showcase ? 'showcase-selected' : ''}`}
                  >
                    {/* Delete Button */}
                    <button
                      type="button"
                      className="admin-image-delete-btn"
                      onClick={() => img.id && handleDeleteExistingImage(img.id)}
                      title="Görseli Sil"
                    >
                      &times;
                    </button>

                    {/* Image Preview */}
                    <div className="admin-image-card-thumb">
                      <img
                        src={getProductImageUrl(img.path, baseUrl?.url)}
                        alt="Product visual"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/assets/default-product.png';
                        }}
                      />
                    </div>

                    {/* Showcase Radio */}
                    <div className="admin-image-card-footer">
                      <label className="admin-showcase-radio-label">
                        <input
                          type="radio"
                          name="updateShowcase"
                          checked={Boolean(img.showcase)}
                          onChange={() => img.id && handleSetShowcase(img.id)}
                        />
                        <span>Vitrin Yap</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add New Images Section */}
          <div className="admin-form-group" style={{ marginTop: '1.2rem' }}>
            <label className="admin-form-label" style={{ fontSize: '0.95rem' }}>Add New Images</label>
            <div className="admin-file-upload-box">
              <input
                type="file"
                multiple
                accept="image/*"
                id="edit-product-images-input"
                className="admin-file-input-hidden"
                onChange={handleFileChange}
              />
              <label htmlFor="edit-product-images-input" className="admin-file-upload-btn">
                <i className="fa-solid fa-cloud-arrow-up" style={{ marginRight: '8px' }} />
                Dosyaları Seç
              </label>
              <span className="admin-file-selected-text">
                {selectedFiles.length === 0 ? 'Dosya seçilmedi' : `${selectedFiles.length} dosya seçildi`}
              </span>
            </div>
          </div>

          {/* New Image Previews */}
          {newImagePreviews.length > 0 && (
            <div className="admin-image-previews-grid">
              {newImagePreviews.map((preview, i) => (
                <div key={i} className="admin-image-preview-card">
                  <img src={preview} alt="preview" />
                  <button
                    type="button"
                    className="admin-image-delete-btn"
                    onClick={() => handleRemoveNewImage(i)}
                    title="Görseli Kaldır"
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Footer Actions */}
          <div className="admin-form-footer">
            <Link to="/admin/products" className="btn-outline" style={{ padding: '9px 24px' }}>
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary"
              style={{ padding: '9px 28px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <i className="fa-solid fa-floppy-disk" />
              <span>{isSubmitting ? 'Updating Product...' : 'Update Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
