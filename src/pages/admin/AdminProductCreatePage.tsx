import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { productService } from '../../services/productService';
import { useCategoryStore } from '../../store/useCategoryStore';
import { notify } from '../../utils/notification';
import brandsData from '../../assets/brands.json';

export const AdminProductCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const { categories, loadCategories } = useCategoryStore();

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [stock, setStock] = useState<number | ''>('');
  const [selectedMainCategoryId, setSelectedMainCategoryId] = useState('');
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState('');

  // Brand autocomplete state
  const [filteredBrands, setFilteredBrands] = useState<string[]>([]);
  const [showBrandSuggestions, setShowBrandSuggestions] = useState(false);

  // New images state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Filter main categories and subcategories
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      const newFiles = [...selectedFiles, ...filesArray];
      setSelectedFiles(newFiles);

      const newPreviews = filesArray.map((file) => URL.createObjectURL(file));
      setImagePreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const handleRemoveImage = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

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
      // 1. Create product
      const res = await productService.create({
        name: name.trim(),
        brand: brand.trim() || undefined,
        price: Number(price),
        stock: Number(stock),
        categoryId: finalCategoryId
      });

      const newProductId = res?.id || res?.data?.id || res?.Id;

      // 2. Upload images if any selected
      if (newProductId && selectedFiles.length > 0) {
        const formData = new FormData();
        selectedFiles.forEach((file) => {
          formData.append('files', file);
        });
        await productService.uploadImages(newProductId, formData);
      }

      notify.success('Ürün Oluşturuldu', `"${name}" başarıyla eklendi.`);
      navigate('/admin/products');
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'Ürün oluşturulurken bir hata meydana geldi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="admin-product-form-container">
      {/* Header */}
      <div className="admin-form-page-header">
        <h2>Create New Product</h2>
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

          {/* Images Section */}
          <div className="admin-form-group" style={{ marginTop: '1.2rem' }}>
            <label className="admin-form-label" style={{ fontSize: '0.95rem' }}>Images</label>
            <div className="admin-file-upload-box">
              <input
                type="file"
                multiple
                accept="image/*"
                id="product-images-input"
                className="admin-file-input-hidden"
                onChange={handleFileChange}
              />
              <label htmlFor="product-images-input" className="admin-file-upload-btn">
                <i className="fa-solid fa-cloud-arrow-up" style={{ marginRight: '8px' }} />
                Dosyaları Seç
              </label>
              <span className="admin-file-selected-text">
                {selectedFiles.length === 0 ? 'Dosya seçilmedi' : `${selectedFiles.length} dosya seçildi`}
              </span>
            </div>
          </div>

          {/* New Image Previews */}
          {imagePreviews.length > 0 && (
            <div className="admin-image-previews-grid">
              {imagePreviews.map((preview, i) => (
                <div key={i} className="admin-image-preview-card">
                  <img src={preview} alt="preview" />
                  <button
                    type="button"
                    className="admin-image-delete-btn"
                    onClick={() => handleRemoveImage(i)}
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
              <i className="fa-solid fa-plus" />
              <span>{isSubmitting ? 'Creating Product...' : 'Create Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
