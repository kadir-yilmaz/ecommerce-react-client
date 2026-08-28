import React, { useState, useEffect } from 'react';
import { useCarouselStore } from '../../store/useCarouselStore';
import { campaignService } from '../../services/campaignService';
import { couponService } from '../../services/couponService';
import { rewardService } from '../../services/rewardService';
import { productService } from '../../services/productService';
import { fileService } from '../../services/fileService';
import { formatCurrency } from '../../utils/formatters';
import { getProductImageUrl } from '../../utils/imageUtils';
import { notify } from '../../utils/notification';
import type { CarouselSlide, CarouselSlideType } from '../../models/carousel';
import type { Campaign } from '../../models/campaign';
import type { DiscountCoupon } from '../../models/coupon';
import type { RewardRule } from '../../models/reward';
import type { ListProduct } from '../../models/product';
import type { BaseUrl } from '../../models/baseUrl';

export const AdminCarouselPage: React.FC = () => {
  const { slides, addSlide, updateSlide, deleteSlide, toggleSlideActive, reorderSlides, resetToDefaults } = useCarouselStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);

  // Available Sources from Backend
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([]);
  const [rewards, setRewards] = useState<RewardRule[]>([]);
  const [allProducts, setAllProducts] = useState<ListProduct[]>([]);
  const [baseUrl, setBaseUrl] = useState<BaseUrl | null>(null);

  // Form State
  const [slideType, setSlideType] = useState<CarouselSlideType>('campaign');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [targetUrl, setTargetUrl] = useState('/products');
  const [badgeText, setBadgeText] = useState('KAMPANYA');
  const [badgeColor, setBadgeColor] = useState('#4f46e5');
  const [discountInfo, setDiscountInfo] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [buttonText, setButtonText] = useState('Hemen İncele');
  const [themeGradient, setThemeGradient] = useState('linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [productSearch, setProductSearch] = useState('');

  useEffect(() => {
    campaignService.getActiveCampaigns().then(setCampaigns).catch(() => {});
    couponService.getPublicCoupons().then(setCoupons).catch(() => {});
    rewardService.getActiveRewardRules().then(setRewards).catch(() => {});
    fileService.getBaseStorageUrl().then(setBaseUrl).catch(() => {});
    productService.read(0, 100).then((res) => {
      const prods = (res.products || []).map((p) => ({
        ...p,
        imagePath: p.productImageFiles?.length
          ? p.productImageFiles.find((img) => img.showcase)?.path ?? p.productImageFiles[0].path
          : p.imagePath || ''
      }));
      setAllProducts(prods);
    }).catch(() => {});
  }, []);

  const resetForm = () => {
    setEditingSlideId(null);
    setSlideType('campaign');
    setTitle('');
    setSubtitle('');
    setDescription('');
    setImageUrl('');
    setTargetUrl('/products');
    setBadgeText('KAMPANYA');
    setBadgeColor('#4f46e5');
    setDiscountInfo('');
    setCouponCode('');
    setButtonText('Hemen İncele');
    setThemeGradient('linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)');
    setSelectedProductIds([]);
    setProductSearch('');
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (slide: CarouselSlide) => {
    setEditingSlideId(slide.id);
    setSlideType(slide.type);
    setTitle(slide.title);
    setSubtitle(slide.subtitle || '');
    setDescription(slide.description || '');
    setImageUrl(slide.imageUrl || '');
    setTargetUrl(slide.targetUrl);
    setBadgeText(slide.badgeText || '');
    setBadgeColor(slide.badgeColor || '#4f46e5');
    setDiscountInfo(slide.discountInfo || '');
    setCouponCode(slide.couponCode || '');
    setButtonText(slide.buttonText || 'Hemen İncele');
    setThemeGradient(slide.themeGradient || 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)');
    setSelectedProductIds(slide.productIds || []);
    setProductSearch('');
    setIsModalOpen(true);
  };

  const handleSelectCampaign = (cId: string) => {
    const camp = campaigns.find((c) => c.id === cId);
    if (!camp) return;

    setTitle(camp.name);
    setSubtitle('Özel Kampanya Fırsatı');
    setDescription(camp.description || 'Seçili ürünlerde büyük indirim avantajını hemen yakalayın!');
    setTargetUrl(`/campaigns/${camp.id}`);
    setBadgeText('KAMPANYA');
    setBadgeColor('#4f46e5');
    setDiscountInfo(camp.discountRate ? `%${camp.discountRate} İndirim` : 'Özel Fiyat');
    setCouponCode('');
    setButtonText('Kampanyayı Gör');
    setThemeGradient('linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)');

    // If campaign has a product, auto add it
    if (camp.productId) {
      setSelectedProductIds([camp.productId]);
    }
  };

  const handleSelectCoupon = (cId: string) => {
    const coup = coupons.find((c) => c.id === cId);
    if (!coup) return;

    setTitle(`${coup.code} İndirim Kuponu`);
    setSubtitle(coup.minCartAmount ? `Min. ${coup.minCartAmount} TL Sepette Geçerli` : 'Tüm Alışverişlerde Geçerli');
    setDescription(`Sepetinizde "${coup.code}" kupon kodunu kullanarak anında indirim kazanın.`);
    setTargetUrl('/coupons');
    setBadgeText('İNDİRİM KUPONU');
    setBadgeColor('#059669');
    setDiscountInfo(coup.discountType === 'Amount' ? `${coup.discountValue} TL İndirim` : `%${coup.discountValue} İndirim`);
    setCouponCode(coup.code);
    setButtonText('Kuponu Kopyala');
    setThemeGradient('linear-gradient(135deg, #064e3b 0%, #047857 50%, #059669 100%)');
  };

  const handleSelectReward = (rId: string) => {
    const rew = rewards.find((r) => r.id === rId);
    if (!rew) return;

    setTitle(rew.name);
    setSubtitle(`${rew.periodInDays} Günlük Alışveriş Görevi`);
    setDescription(`${rew.periodInDays} gün içinde ${rew.minTotalSpent} TL alışveriş hedefine ulaşın, indirim kuponu kazanın!`);
    setTargetUrl('/rewards');
    setBadgeText('ÖDÜL PROGRAMI');
    setBadgeColor('#9333ea');
    setDiscountInfo(rew.rewardDiscountType === 'Amount' ? `${rew.rewardDiscountValue} TL Kupon` : `%${rew.rewardDiscountValue} Kupon`);
    setCouponCode('');
    setButtonText('Göreve Katıl');
    setThemeGradient('linear-gradient(135deg, #3b0764 0%, #581c87 50%, #7e22ce 100%)');
  };

  const handleAddProductToSlide = (productId: string) => {
    if (selectedProductIds.includes(productId)) return;
    if (selectedProductIds.length >= 3) {
      notify.warning('Limit', 'En fazla 3 adet ürün seçebilirsiniz.');
      return;
    }
    setSelectedProductIds((prev) => [...prev, productId]);
  };

  const handleRemoveProductFromSlide = (productId: string) => {
    setSelectedProductIds((prev) => prev.filter((id) => id !== productId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify.warning('Eksik Alan', 'Lütfen slide başlığını giriniz.');
      return;
    }

    const payload = {
      type: slideType,
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      description: description.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      targetUrl: targetUrl.trim() || '/products',
      badgeText: badgeText.trim() || undefined,
      badgeColor: badgeColor || undefined,
      discountInfo: discountInfo.trim() || undefined,
      couponCode: couponCode.trim() || undefined,
      buttonText: buttonText.trim() || 'Hemen İncele',
      themeGradient,
      productIds: selectedProductIds.length > 0 ? selectedProductIds : undefined,
      displayOrder: editingSlideId ? (slides.find((s) => s.id === editingSlideId)?.displayOrder || 1) : slides.length + 1,
      isActive: true
    };

    if (editingSlideId) {
      updateSlide(editingSlideId, payload);
      notify.success('Slide Güncellendi', 'Carousel slide başarıyla güncellendi.');
    } else {
      addSlide(payload);
      notify.success('Slide Eklendi', 'Yeni carousel slide başarıyla oluşturuldu.');
    }

    setIsModalOpen(false);
  };

  const handleMoveUp = (index: number) => {
    if (index <= 0) return;
    const reordered = [...slides];
    const temp = reordered[index - 1];
    reordered[index - 1] = reordered[index];
    reordered[index] = temp;
    reorderSlides(reordered);
  };

  const handleMoveDown = (index: number) => {
    if (index >= slides.length - 1) return;
    const reordered = [...slides];
    const temp = reordered[index + 1];
    reordered[index + 1] = reordered[index];
    reordered[index] = temp;
    reorderSlides(reordered);
  };

  const filteredProductsToSelect = allProducts.filter((p) =>
    !selectedProductIds.includes(p.id) &&
    (p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
     (p.brand && p.brand.toLowerCase().includes(productSearch.toLowerCase())))
  );

  const selectedProductsObjects = allProducts.filter((p) => selectedProductIds.includes(p.id));

  return (
    <div className="admin-panel-card">
      <div className="panel-card-header">
        <div>
          <h3>Ana Sayfa Akıllı Carousel Yönetimi</h3>
          <p>Ana sayfada gösterilen kampanya, kupon, ödül ve ürün slide'larını yönetin ({slides.length} slide)</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {/* Duration Config Pill */}
          <div className="admin-duration-picker-box">
            <i className="fa-solid fa-stopwatch" />
            <label>Geçiş Süresi:</label>
            <select
              value={useCarouselStore.getState().slideDuration || 5}
              onChange={(e) => {
                const sec = Number(e.target.value);
                useCarouselStore.getState().setSlideDuration(sec);
                notify.success('Süre Güncellendi', `Geçiş süresi ${sec} saniye olarak ayarlandı.`);
              }}
            >
              <option value="3">3 Saniye (Hızlı)</option>
              <option value="4">4 Saniye</option>
              <option value="5">5 Saniye (Varsayılan)</option>
              <option value="6">6 Saniye</option>
              <option value="8">8 Saniye</option>
              <option value="10">10 Saniye (Yavaş)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={resetToDefaults}
            className="btn-outline"
            style={{ fontSize: '0.85rem' }}
          >
            <i className="fa-solid fa-rotate-left" style={{ marginRight: '6px' }} />
            Sıfırla
          </button>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="btn-primary"
            style={{ fontSize: '0.85rem', width: 'auto' }}
          >
            <i className="fa-solid fa-plus" style={{ marginRight: '6px' }} />
            Yeni Slide Ekle
          </button>
        </div>
      </div>

      {slides.length === 0 ? (
        <div className="empty-state">
          <p>Kayıtlı carousel slide bulunmuyor. "Yeni Slide Ekle" butonuna basarak ilk slide'ınızı oluşturun.</p>
        </div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th style={{ width: '60px' }}>Sıra</th>
                <th>Tür</th>
                <th>Başlık & Açıklama</th>
                <th>Seçili Ürünler</th>
                <th>Hedef Link</th>
                <th>Durum</th>
                <th style={{ width: '140px' }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {slides.map((slide, idx) => (
                <tr key={slide.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <strong style={{ fontSize: '1rem' }}>{idx + 1}</strong>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveUp(idx)}
                          className="btn-icon-tiny"
                          title="Yukarı Taşı"
                        >
                          <i className="fa-solid fa-chevron-up" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === slides.length - 1}
                          onClick={() => handleMoveDown(idx)}
                          className="btn-icon-tiny"
                          title="Aşağı Taşı"
                        >
                          <i className="fa-solid fa-chevron-down" />
                        </button>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      className="status-pill"
                      style={{
                        backgroundColor: slide.badgeColor ? `${slide.badgeColor}22` : '#e0e7ff',
                        color: slide.badgeColor || '#4f46e5',
                        fontWeight: 700
                      }}
                    >
                      {slide.type === 'campaign' && 'KAMPANYA'}
                      {slide.type === 'coupon' && 'KUPON'}
                      {slide.type === 'reward' && 'ÖDÜL'}
                      {slide.type === 'custom' && 'BANNER'}
                    </span>
                  </td>
                  <td>
                    <strong>{slide.title}</strong>
                    {slide.description && (
                      <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#64748b', maxWidth: '300px' }}>
                        {slide.description}
                      </p>
                    )}
                  </td>
                  <td>
                    {slide.productIds && slide.productIds.length > 0 ? (
                      <span className="badge-tag campaign-tag-badge" style={{ fontSize: '0.75rem' }}>
                        <i className="fa-solid fa-boxes-stacked" /> {slide.productIds.length} Ürün Seçili
                      </span>
                    ) : slide.type === 'coupon' ? (
                      <span style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 600 }}>
                        <i className="fa-solid fa-ticket" /> Kupon Kartı
                      </span>
                    ) : slide.type === 'reward' ? (
                      <span style={{ fontSize: '0.8rem', color: '#9333ea', fontWeight: 600 }}>
                        <i className="fa-solid fa-gift" /> Ödül Kartı
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>Otomatik</span>
                    )}
                  </td>
                  <td>
                    <code style={{ fontSize: '0.8rem', color: '#6366f1' }}>{slide.targetUrl}</code>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => toggleSlideActive(slide.id)}
                      className={`status-pill ${slide.isActive ? 'active' : 'inactive'}`}
                      style={{ cursor: 'pointer', border: 'none' }}
                      title="Durumu Değiştir"
                    >
                      {slide.isActive ? 'Aktif' : 'Pasif'}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(slide)}
                        className="btn-icon"
                        title="Düzenle"
                      >
                        <i className="fa-solid fa-pen-to-square" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Bu slide\'ı silmek istediğinize emin misiniz?')) {
                            deleteSlide(slide.id);
                            notify.success('Slide Silindi');
                          }
                        }}
                        className="btn-icon danger"
                        title="Sil"
                      >
                        <i className="fa-solid fa-trash-can" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Slide Add / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '850px' }}>
            <div className="modal-header">
              <h3>{editingSlideId ? 'Carousel Slide Düzenle' : 'Yeni Carousel Slide Ekle'}</h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="close-btn">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="admin-carousel-form">
              {/* Type Selection Tabs */}
              <div className="form-group full-width">
                <label>Slide Kaynak Türü</label>
                <div className="slide-type-picker">
                  <button
                    type="button"
                    className={`type-picker-btn ${slideType === 'campaign' ? 'active' : ''}`}
                    onClick={() => {
                      setSlideType('campaign');
                      setBadgeText('KAMPANYA');
                      setBadgeColor('#4f46e5');
                    }}
                  >
                    <i className="fa-solid fa-tags" /> Kampanya
                  </button>

                  <button
                    type="button"
                    className={`type-picker-btn ${slideType === 'coupon' ? 'active' : ''}`}
                    onClick={() => {
                      setSlideType('coupon');
                      setBadgeText('İNDİRİM KUPONU');
                      setBadgeColor('#059669');
                    }}
                  >
                    <i className="fa-solid fa-ticket" /> İndirim Kuponu
                  </button>

                  <button
                    type="button"
                    className={`type-picker-btn ${slideType === 'reward' ? 'active' : ''}`}
                    onClick={() => {
                      setSlideType('reward');
                      setBadgeText('ÖDÜL PROGRAMI');
                      setBadgeColor('#9333ea');
                    }}
                  >
                    <i className="fa-solid fa-gift" /> Ödül Programı
                  </button>

                  <button
                    type="button"
                    className={`type-picker-btn ${slideType === 'custom' ? 'active' : ''}`}
                    onClick={() => {
                      setSlideType('custom');
                      setBadgeText('ÖZEL FIRSAT');
                      setBadgeColor('#0f172a');
                    }}
                  >
                    <i className="fa-solid fa-sparkles" /> Özel Banner
                  </button>
                </div>
              </div>

              {/* Fast Select from existing sources */}
              {slideType === 'campaign' && campaigns.length > 0 && (
                <div className="form-group full-width quick-source-box">
                  <label>
                    <i className="fa-solid fa-wand-magic-sparkles" /> Mevcut Kampanyadan Otomatik Doldur
                  </label>
                  <select onChange={(e) => handleSelectCampaign(e.target.value)} defaultValue="">
                    <option value="" disabled>Kampanya Seçiniz...</option>
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.discountRate ? `(%${c.discountRate} İndirim)` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {slideType === 'coupon' && coupons.length > 0 && (
                <div className="form-group full-width quick-source-box green">
                  <label>
                    <i className="fa-solid fa-wand-magic-sparkles" /> Mevcut Kupondan Otomatik Doldur
                  </label>
                  <select onChange={(e) => handleSelectCoupon(e.target.value)} defaultValue="">
                    <option value="" disabled>Kupon Seçiniz...</option>
                    {coupons.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} ({c.discountType === 'Amount' ? `${c.discountValue} TL` : `%${c.discountValue}`})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {slideType === 'reward' && rewards.length > 0 && (
                <div className="form-group full-width quick-source-box purple">
                  <label>
                    <i className="fa-solid fa-wand-magic-sparkles" /> Mevcut Ödül Kuralından Otomatik Doldur
                  </label>
                  <select onChange={(e) => handleSelectReward(e.target.value)} defaultValue="">
                    <option value="" disabled>Ödül Kuralı Seçiniz...</option>
                    {rewards.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.periodInDays} gün / {r.minTotalSpent} TL hedef)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Form Input Fields Grid */}
              <div className="account-form-grid">
                <div className="form-group full-width">
                  <label>Ana Başlık *</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Samsung Telefonlarda %20 İndirim"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="form-group full-width">
                  <label>Açıklama Metni</label>
                  <textarea
                    rows={2}
                    placeholder="Slide üzerinde görünecek kısa açıklama..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                {slideType === 'coupon' && (
                  <div className="form-group">
                    <label>Kupon Kodu</label>
                    <input
                      type="text"
                      placeholder="HOSGELDIN100"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    />
                  </div>
                )}

                <div className="form-group">
                  <label>Hedef Yönlendirme Linki (URL)</label>
                  <input
                    type="text"
                    required
                    placeholder="/products?brand=Samsung veya /coupons"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Buton Metni</label>
                  <input
                    type="text"
                    placeholder="Hemen İncele"
                    value={buttonText}
                    onChange={(e) => setButtonText(e.target.value)}
                  />
                </div>

                {/* 3 Selected Products for Campaign / Custom */}
                {(slideType === 'campaign' || slideType === 'custom') && (
                  <div className="form-group full-width product-picker-section">
                    <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>
                        <i className="fa-solid fa-boxes-stacked" /> Slaytta Gösterilecek 3 Ürünü Seçin (Sağ Taraf)
                      </span>
                      <span style={{ fontSize: '0.8rem', color: selectedProductIds.length === 3 ? '#10b981' : '#64748b' }}>
                        {selectedProductIds.length} / 3 Ürün Seçildi
                      </span>
                    </label>

                    {/* Selected Products Chips */}
                    {selectedProductsObjects.length > 0 && (
                      <div className="selected-products-chips-row">
                        {selectedProductsObjects.map((prod) => (
                          <div key={prod.id} className="selected-prod-chip">
                            <img
                              src={getProductImageUrl(prod.imagePath, baseUrl?.url)}
                              alt={prod.name}
                            />
                            <div className="chip-meta">
                              <strong>{prod.brand ? `${prod.brand} ` : ''}{prod.name}</strong>
                              <span>{formatCurrency(prod.price)}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveProductFromSlide(prod.id)}
                              className="chip-remove-btn"
                              title="Kaldır"
                            >
                              <i className="fa-solid fa-xmark" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Product Dropdown */}
                    {selectedProductIds.length < 3 && (
                      <div className="product-search-select-box">
                        <input
                          type="text"
                          placeholder="Ürün ara (İsim veya Marka)..."
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          className="prod-search-input"
                        />
                        <select
                          onChange={(e) => {
                            if (e.target.value) {
                              handleAddProductToSlide(e.target.value);
                              e.target.value = '';
                            }
                          }}
                          defaultValue=""
                        >
                          <option value="" disabled>Listeden Ürün Seçip Ekleyin...</option>
                          {filteredProductsToSelect.slice(0, 30).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.brand ? `[${p.brand}] ` : ''}{p.name} - {formatCurrency(p.price)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Theme Gradient Presets */}
                <div className="form-group full-width">
                  <label>Arka Plan Degrade Teması</label>
                  <div className="gradient-presets-grid">
                    {[
                      { name: 'Indigo Gece', grad: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)' },
                      { name: 'Zümrüt Yeşil', grad: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #059669 100%)' },
                      { name: 'Kraliyet Mor', grad: 'linear-gradient(135deg, #3b0764 0%, #581c87 50%, #7e22ce 100%)' },
                      { name: 'Gün Batımı', grad: 'linear-gradient(135deg, #7c2d12 0%, #c2410c 50%, #ea580c 100%)' },
                      { name: 'Derin Uzay', grad: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)' }
                    ].map((g) => (
                      <button
                        key={g.name}
                        type="button"
                        className={`gradient-preset-btn ${themeGradient === g.grad ? 'active' : ''}`}
                        style={{ background: g.grad }}
                        onClick={() => setThemeGradient(g.grad)}
                      >
                        <span>{g.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-outline"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ width: 'auto', padding: '10px 24px' }}
                >
                  {editingSlideId ? 'Değişiklikleri Kaydet' : 'Slide Oluştur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
