import React, { useState, useEffect, useMemo } from 'react';
import { useCategoryStore } from '../../store/useCategoryStore';
import { categoryService } from '../../services/categoryService';
import { notify } from '../../utils/notification';
import type { Category, CategoryTreeNode } from '../../models/category';

export const AdminCategoriesPage: React.FC = () => {
  const { categories, loadCategories, isLoading } = useCategoryStore();

  // Expanded nodes map
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});

  // Add / Edit Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formCategoryId, setFormCategoryId] = useState<string | null>(null);
  const [formCategoryName, setFormCategoryName] = useState('');
  const [formParentCategoryId, setFormParentCategoryId] = useState('');
  const [formShowOnHomepage, setFormShowOnHomepage] = useState(false);
  const [formHomepageOrder, setFormHomepageOrder] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirm Modal State
  const [deleteTargetCategory, setDeleteTargetCategory] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Sort / Order Modal State
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [orderList, setOrderList] = useState<Category[]>([]);
  const [isSavingOrder, setIsSavingOrder] = useState(false);

  // Toggling showcase state tracker
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Build tree from flat categories
  const categoryTree = useMemo<CategoryTreeNode[]>(() => {
    if (!categories || categories.length === 0) return [];

    const map = new Map<string, CategoryTreeNode>();
    categories.forEach((cat) => {
      map.set(cat.id, {
        ...cat,
        children: [],
        expanded: true
      });
    });

    const roots: CategoryTreeNode[] = [];

    categories.forEach((cat) => {
      const node = map.get(cat.id)!;
      if (cat.parentCategoryId && map.has(cat.parentCategoryId)) {
        map.get(cat.parentCategoryId)!.children.push(node);
      } else {
        roots.push(node);
      }
    });

    // Auto expand all roots on first load
    if (Object.keys(expandedNodes).length === 0) {
      const initialExpanded: Record<string, boolean> = {};
      categories.forEach((c) => {
        initialExpanded[c.id] = true;
      });
      setExpandedNodes(initialExpanded);
    }

    return roots;
  }, [categories]);

  const toggleExpand = (id: string) => {
    setExpandedNodes((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Open Add Form
  const openAddForm = (parentId?: string) => {
    setIsEditing(false);
    setFormCategoryId(null);
    setFormCategoryName('');
    setFormParentCategoryId(parentId || '');
    setFormShowOnHomepage(false);
    setFormHomepageOrder(0);
    setIsFormOpen(true);
  };

  // Open Edit Form
  const openEditForm = (category: Category) => {
    setIsEditing(true);
    setFormCategoryId(category.id);
    setFormCategoryName(category.name);
    setFormParentCategoryId(category.parentCategoryId || '');
    setFormShowOnHomepage(Boolean(category.showOnHomepage));
    setFormHomepageOrder(category.homepageOrder || 0);
    setIsFormOpen(true);
  };

  // Save Add / Edit Form
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCategoryName.trim()) {
      notify.error('Hata', 'Lütfen kategori adını giriniz.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditing && formCategoryId) {
        await categoryService.update({
          id: formCategoryId,
          name: formCategoryName.trim(),
          parentCategoryId: formParentCategoryId || undefined,
          showOnHomepage: formParentCategoryId ? formShowOnHomepage : undefined,
          homepageOrder: formParentCategoryId && formShowOnHomepage ? Number(formHomepageOrder) : undefined
        });
        notify.success('Kategori Güncellendi', `"${formCategoryName}" başarıyla güncellendi.`);
      } else {
        await categoryService.create({
          name: formCategoryName.trim(),
          parentCategoryId: formParentCategoryId || undefined,
          showOnHomepage: formParentCategoryId ? formShowOnHomepage : undefined,
          homepageOrder: formParentCategoryId && formShowOnHomepage ? Number(formHomepageOrder) : undefined
        });
        notify.success('Kategori Eklendi', `"${formCategoryName}" başarıyla eklendi.`);
      }
      setIsFormOpen(false);
      await loadCategories(true);
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'Kategori kaydedilirken bir hata oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Showcase Status
  const handleToggleShowcase = async (categoryId: string, currentStatus: boolean) => {
    setTogglingId(categoryId);
    const newStatus = !currentStatus;
    try {
      await categoryService.changeShowcaseStatus(categoryId, newStatus);
      notify.success(
        newStatus ? 'Vitrinde Gösteriliyor' : 'Vitrinden Kaldırıldı',
        newStatus ? 'Kategori ana sayfada sergileniyor.' : 'Kategori ana sayfadan kaldırıldı.'
      );
      await loadCategories(true);
    } catch {
      notify.error('Hata', 'Vitrin durumu değiştirilemedi.');
    } finally {
      setTogglingId(null);
    }
  };

  // Handle Delete
  const handleConfirmDelete = async () => {
    if (!deleteTargetCategory) return;
    setIsDeleting(true);
    try {
      await categoryService.delete(deleteTargetCategory.id);
      notify.success('Kategori Silindi', `"${deleteTargetCategory.name}" başarıyla silindi.`);
      setDeleteTargetCategory(null);
      await loadCategories(true);
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'Kategori silinemedi.');
    } finally {
      setIsDeleting(false);
    }
  };

  // Open Order Dialog
  const openOrderDialog = () => {
    const showcaseCategories = categories.filter((c) => c.showOnHomepage);
    const listToOrder = showcaseCategories.length > 0 ? showcaseCategories : categories.filter((c) => !c.parentCategoryId);
    setOrderList([...listToOrder]);
    setIsOrderModalOpen(true);
  };

  // Move item up / down in order list
  const moveOrderItem = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= orderList.length) return;

    const updated = [...orderList];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setOrderList(updated);
  };

  // Save Orders
  const handleSaveOrder = async () => {
    setIsSavingOrder(true);
    try {
      const payload = orderList.map((cat, idx) => ({
        id: cat.id,
        order: idx + 1
      }));
      await categoryService.updateCategoryOrder(payload);
      notify.success('Sıralama Kaydedildi', 'Kategori gösterim sıralaması başarıyla güncellendi.');
      setIsOrderModalOpen(false);
      await loadCategories(true);
    } catch {
      notify.error('Hata', 'Sıralama güncellenemedi.');
    } finally {
      setIsSavingOrder(false);
    }
  };

  // Recursive Tree Node Renderer
  const renderTreeNode = (node: CategoryTreeNode, depth: number = 0) => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes[node.id] ?? true;

    return (
      <React.Fragment key={node.id}>
        <div
          className={`category-tree-row depth-${depth}`}
          style={{ paddingLeft: `${depth * 36 + 20}px` }}
        >
          {/* Left: Expand Button + Folder Icon + Title + Counts + Badges */}
          <div className="tree-row-content">
            {hasChildren ? (
              <button
                type="button"
                className="category-expand-btn"
                onClick={() => toggleExpand(node.id)}
                title={isExpanded ? 'Daralt' : 'Genişlet'}
              >
                <i className={`fa-solid ${isExpanded ? 'fa-chevron-down' : 'fa-chevron-right'}`} />
              </button>
            ) : (
              <div className="category-expand-placeholder" />
            )}

            {/* Folder Icon */}
            <i
              className={`fa-solid ${hasChildren ? (isExpanded ? 'fa-folder-open' : 'fa-folder') : 'fa-folder'} category-folder-icon ${hasChildren ? 'has-children' : ''}`}
            />

            {/* Category Name */}
            <span className="category-item-name">{node.name}</span>

            {/* Showcase Home Icon (Orange) */}
            {node.showOnHomepage && (
              <i
                className="fa-solid fa-house category-home-icon"
                title={`Ana sayfada gösteriliyor (Sıra: ${node.homepageOrder || 0})`}
              />
            )}

            {/* Product Count */}
            {(node.totalProductCount !== undefined || node.productCount !== undefined) && (
              <span className="category-product-count">
                ({node.totalProductCount ?? node.productCount ?? 0})
              </span>
            )}

            {/* Subcategory Showcase Switch */}
            {node.parentCategoryId && (
              <label className="category-showcase-switch" title="Ana Sayfa Vitrin Durumu">
                <input
                  type="checkbox"
                  checked={Boolean(node.showOnHomepage)}
                  disabled={togglingId === node.id}
                  onChange={() => handleToggleShowcase(node.id, Boolean(node.showOnHomepage))}
                />
                <span className="category-switch-slider" />
              </label>
            )}
          </div>

          {/* Right: Actions */}
          <div className="tree-row-actions">
            {/* Add Subcategory */}
            <button
              type="button"
              className="cat-action-btn add"
              title="Alt Kategori Ekle"
              onClick={() => openAddForm(node.id)}
            >
              <i className="fa-solid fa-plus" />
            </button>

            {/* Edit */}
            <button
              type="button"
              className="cat-action-btn edit"
              title="Düzenle"
              onClick={() => openEditForm(node)}
            >
              <i className="fa-solid fa-pen" />
            </button>

            {/* Delete */}
            <button
              type="button"
              className="cat-action-btn delete"
              title="Sil"
              onClick={() => setDeleteTargetCategory(node)}
            >
              <i className="fa-solid fa-trash-can" />
            </button>
          </div>
        </div>

        {/* Recursive Children */}
        {hasChildren && isExpanded && (
          <div className="category-tree-children">
            {node.children.map((child) => renderTreeNode(child, depth + 1))}
          </div>
        )}
      </React.Fragment>
    );
  };

  return (
    <div className="admin-categories-page-wrapper">
      {/* Header */}
      <div className="page-header mb-4" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.8rem' }}>
        <div className="header-info">
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e1e2f', margin: 0 }}>
            Kategori Yönetimi
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.88rem', margin: '4px 0 0 0' }}>
            Kategorileri hiyerarşik olarak yönetebilirsiniz.
          </p>
        </div>
        <div className="header-actions" style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="btn-order-categories"
            onClick={openOrderDialog}
          >
            <i className="fa-solid fa-bars-staggered" style={{ marginRight: '6px' }} />
            Sıralamayı Değiştir
          </button>
          <button
            type="button"
            className="btn-add-category"
            onClick={() => openAddForm()}
          >
            <i className="fa-solid fa-plus" style={{ marginRight: '6px' }} />
            Yeni Kategori
          </button>
        </div>
      </div>

      {/* Main Tree Card */}
      <div className="category-tree-card">
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
            <div style={{ width: '36px', height: '36px', border: '3px dashed #6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : categoryTree.length === 0 ? (
          <div className="empty-state" style={{ padding: '4rem 1rem', textAlign: 'center' }}>
            <i className="fa-solid fa-folder-open" style={{ fontSize: '3.5rem', color: '#cbd5e1', marginBottom: '1rem' }} />
            <h4 style={{ color: '#1e293b', marginBottom: '6px' }}>Henüz Kategori Bulunmuyor</h4>
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Yeni bir kategori ekleyerek başlayın.</p>
          </div>
        ) : (
          <div className="category-tree-list">
            {categoryTree.map((root) => renderTreeNode(root, 0))}
          </div>
        )}
      </div>

      {/* Add / Edit Category Modal */}
      {isFormOpen && (
        <div className="admin-modal-overlay" onClick={() => setIsFormOpen(false)}>
          <div className="admin-modal-card" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>{isEditing ? 'Kategori Düzenle' : 'Yeni Kategori Ekle'}</h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setIsFormOpen(false)}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory}>
              <div className="admin-modal-body">
                {/* Name */}
                <div className="admin-form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="admin-form-label">
                      Kategori Adı <span className="req">*</span>
                    </label>
                    <span className="admin-char-counter">{formCategoryName.length} / 100</span>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    autoFocus
                    className="admin-form-control"
                    placeholder="Kategori adını giriniz..."
                    value={formCategoryName}
                    onChange={(e) => setFormCategoryName(e.target.value)}
                  />
                </div>

                {/* Parent Category */}
                <div className="admin-form-group" style={{ marginTop: '14px' }}>
                  <label className="admin-form-label">Üst Kategori (Opsiyonel)</label>
                  <select
                    className="admin-form-control"
                    value={formParentCategoryId}
                    onChange={(e) => setFormParentCategoryId(e.target.value)}
                  >
                    <option value="">-- Ana Kategori --</option>
                    {categories
                      .filter((c) => c.id !== formCategoryId)
                      .map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                  </select>
                </div>

                {/* Showcase settings for subcategories */}
                {formParentCategoryId && (
                  <div style={{ marginTop: '16px', background: '#f8fafc', padding: '14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input
                        type="checkbox"
                        id="formShowOnHomepage"
                        checked={formShowOnHomepage}
                        onChange={(e) => setFormShowOnHomepage(e.target.checked)}
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                      <label htmlFor="formShowOnHomepage" style={{ margin: 0, cursor: 'pointer', fontWeight: 600, color: '#334155', fontSize: '0.9rem' }}>
                        Ana Sayfada Göster (Vitrin)
                      </label>
                    </div>

                    {formShowOnHomepage && (
                      <div className="admin-form-group" style={{ marginTop: '12px' }}>
                        <label className="admin-form-label" style={{ fontSize: '0.8rem' }}>Görüntüleme Sırası</label>
                        <input
                          type="number"
                          className="admin-form-control"
                          placeholder="0"
                          value={formHomepageOrder}
                          onChange={(e) => setFormHomepageOrder(parseInt(e.target.value, 10) || 0)}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '8px 18px' }}
                  onClick={() => setIsFormOpen(false)}
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-add-category"
                  style={{ padding: '8px 22px', fontSize: '0.9rem' }}
                >
                  <i className={`fa-solid ${isEditing ? 'fa-floppy-disk' : 'fa-plus'}`} style={{ marginRight: '6px' }} />
                  {isSubmitting ? 'Kaydediliyor...' : isEditing ? 'Güncelle' : 'Ekle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reorder Modal ("Sıralamayı Değiştir") */}
      {isOrderModalOpen && (
        <div className="admin-modal-overlay" onClick={() => setIsOrderModalOpen(false)}>
          <div className="admin-modal-card" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>
                <i className="fa-solid fa-bars-staggered" style={{ marginRight: '8px', color: '#6366f1' }} />
                Kategori Vitrin Sıralaması
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setIsOrderModalOpen(false)}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <div className="admin-modal-body">
              <p style={{ margin: '0 0 16px 0', color: '#64748b', fontSize: '0.88rem' }}>
                Kategorileri yukarı/aşağı butonları ile taşıyarak ana sayfadaki gösterim sıralarını belirleyebilirsiniz.
              </p>

              <div className="category-order-list">
                {orderList.map((cat, idx) => (
                  <div key={cat.id} className="category-order-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="order-number-badge">{idx + 1}</span>
                      <i className="fa-solid fa-folder" style={{ color: '#6366f1' }} />
                      <strong style={{ fontSize: '0.92rem', color: '#1e293b' }}>{cat.name}</strong>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        disabled={idx === 0}
                        className="order-nav-btn"
                        onClick={() => moveOrderItem(idx, 'up')}
                        title="Yukarı Taşı"
                      >
                        <i className="fa-solid fa-arrow-up" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderList.length - 1}
                        className="order-nav-btn"
                        onClick={() => moveOrderItem(idx, 'down')}
                        title="Aşağı Taşı"
                      >
                        <i className="fa-solid fa-arrow-down" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn-outline"
                style={{ padding: '8px 18px' }}
                onClick={() => setIsOrderModalOpen(false)}
              >
                İptal
              </button>
              <button
                type="button"
                disabled={isSavingOrder}
                className="btn-add-category"
                style={{ padding: '8px 22px', fontSize: '0.9rem' }}
                onClick={handleSaveOrder}
              >
                {isSavingOrder ? 'Kaydediliyor...' : 'Sıralamayı Kaydet'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetCategory && (
        <div className="admin-modal-overlay" onClick={() => setDeleteTargetCategory(null)}>
          <div className="admin-modal-card confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header" style={{ background: '#fef2f2' }}>
              <h3 style={{ color: '#ef4444' }}>
                <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }} />
                Kategoriyi Sil
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setDeleteTargetCategory(null)}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ color: '#334155', fontSize: '0.95rem', margin: '0 0 12px 0' }}>
                <strong>"{deleteTargetCategory.name}"</strong> adlı kategoriyi silmek istediğinize emin misiniz?
              </p>
              <p style={{ color: '#64748b', fontSize: '0.85rem', margin: 0 }}>
                Bu kategoriye bağlı alt kategoriler veya ürünler etkilenebilir. Bu işlem geri alınamaz.
              </p>
            </div>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn-outline"
                style={{ padding: '8px 18px' }}
                onClick={() => setDeleteTargetCategory(null)}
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
