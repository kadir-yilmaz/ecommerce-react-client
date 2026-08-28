import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBasketStore } from '../../../store/useBasketStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { fileService } from '../../../services/fileService';
import { discountService } from '../../../services/discountService';
import { couponService } from '../../../services/couponService';
import { formatCurrency } from '../../../utils/formatters';
import { getProductImageUrl } from '../../../utils/imageUtils';
import { generateProductUrl } from '../../../utils/slugUtils';
import { notify } from '../../../utils/notification';
import type { BaseUrl } from '../../../models/baseUrl';
import type { CalculateDiscountResponse } from '../../../models/discount';
import type { DiscountCoupon } from '../../../models/coupon';

export const BasketPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { items, fetchBasket, updateQuantity, removeItem, isLoading } = useBasketStore();

  const [baseUrl, setBaseUrl] = useState<BaseUrl | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [myCoupons, setMyCoupons] = useState<DiscountCoupon[]>([]);
  const [discountInfo, setDiscountInfo] = useState<CalculateDiscountResponse | null>(null);
  const [isCalculatingDiscount, setIsCalculatingDiscount] = useState(false);

  useEffect(() => {
    fetchBasket();
    fileService.getBaseStorageUrl().then(setBaseUrl).catch(() => {});
    if (isAuthenticated) {
      couponService.getMyCoupons().then(setMyCoupons).catch(() => {});
    }
  }, [fetchBasket, isAuthenticated]);

  // Recalculate discount whenever items or applied coupon changes
  useEffect(() => {
    if (!items || items.length === 0) {
      setDiscountInfo(null);
      return;
    }

    const calc = async () => {
      setIsCalculatingDiscount(true);
      try {
        const reqItems = items.map((item) => ({
          productId: item.productId || item.basketItemId,
          quantity: item.quantity,
          price: item.price
        }));

        const res = await discountService.calculate({
          items: reqItems,
          couponCode: appliedCoupon || undefined
        });
        setDiscountInfo(res);
      } catch (err) {
        console.error('Discount calc error:', err);
      } finally {
        setIsCalculatingDiscount(false);
      }
    };

    calc();
  }, [items, appliedCoupon]);

  const handleApplyCoupon = (codeToApply?: string) => {
    const code = (codeToApply || couponCode).trim();
    if (!code) return;
    setAppliedCoupon(code);
    setCouponCode(code);
    notify.success('Kupon Uygulandı', `"${code}" kuponu başarıyla uygulandı.`);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon('');
    setCouponCode('');
    notify.info('Kupon Kaldırıldı');
  };

  const handleQuantityChange = async (basketItemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    await updateQuantity(basketItemId, newQuantity);
  };

  const handleRemoveItem = async (basketItemId: string, name: string) => {
    await removeItem(basketItemId);
    notify.info('Ürün Silindi', `"${name}" sepetten çıkarıldı.`);
  };

  const rawSubtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const originalTotal = discountInfo?.originalTotal ?? rawSubtotal;
  const totalDiscount = discountInfo?.totalDiscount ?? 0;
  const shippingFee = discountInfo ? (discountInfo.isShippingFree ? 0 : discountInfo.shippingFee) : (rawSubtotal >= 500 ? 0 : 50);
  const finalTotal = discountInfo ? discountInfo.finalTotal + shippingFee : rawSubtotal + shippingFee;
  const shippingThreshold = discountInfo?.shippingThreshold ?? 500;
  const diffForFreeShipping = Math.max(0, shippingThreshold - (discountInfo?.finalTotal ?? rawSubtotal));

  return (
    <div className="basket-page-container">
      <div className="basket-header">
        <h2>Alışveriş Sepetim</h2>
        <span className="item-count-text">({items.length} farklı ürün)</span>
      </div>

      {items.length === 0 ? (
        <div className="empty-state basket-empty" style={{ margin: '3rem auto', maxWidth: '540px' }}>
          <i className="fa-solid fa-cart-shopping" style={{ fontSize: '48px', color: '#cbd5e1', marginBottom: '16px' }} />
          <h3>Sepetiniz Boş</h3>
          <p>Sepetinizde henüz bir ürün bulunmuyor. Kampanyalı ürünlerimizi keşfetmeye hemen başlayın!</p>
          <Link to="/products" className="btn-primary" style={{ display: 'inline-block', marginTop: '1.2rem', textDecoration: 'none' }}>
            Alışverişe Başla
          </Link>
        </div>
      ) : (
        <div className="basket-layout-grid">
          {/* Basket Items Column */}
          <div className="basket-items-column">
            {/* Free Shipping Alert Bar */}
            <div className="shipping-progress-card">
              <div className="progress-info">
                <i className="fa-solid fa-truck-fast" />
                {diffForFreeShipping > 0 ? (
                  <span>
                    Ücretsiz Kargo için sepetinize <strong>{formatCurrency(diffForFreeShipping)}</strong> daha ürün ekleyin!
                  </span>
                ) : (
                  <span className="free-shipping-success">
                    Tebrikler! Kargo Bedava fırsatından yararlanıyorsunuz.
                  </span>
                )}
              </div>
              <div className="progress-bar-track">
                <div
                  className="progress-bar-fill"
                  style={{
                    width: `${Math.min(100, ((shippingThreshold - diffForFreeShipping) / shippingThreshold) * 100)}%`
                  }}
                />
              </div>
            </div>

            {/* Item Rows */}
            <div className="basket-items-list">
              {items.map((item) => (
                <div key={item.basketItemId} className="basket-item-row">
                  <div className="item-image-col">
                    <img
                      src={getProductImageUrl(item.imagePath, baseUrl?.url)}
                      alt={item.name}
                    />
                  </div>

                  <div className="item-meta-col">
                    <Link to={generateProductUrl({ id: item.productId, name: item.name })} className="item-name-link">
                      {item.name}
                    </Link>
                    <span className="item-unit-price">{formatCurrency(item.price)}</span>
                  </div>

                  <div className="item-actions-col">
                    <div className="quantity-counter">
                      <button
                        type="button"
                        disabled={item.quantity <= 1 || isLoading}
                        onClick={() => handleQuantityChange(item.basketItemId, item.quantity - 1)}
                      >
                        -
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleQuantityChange(item.basketItemId, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>

                    <div className="item-total-price">
                      <strong>{formatCurrency(item.price * item.quantity)}</strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.basketItemId, item.name)}
                      className="btn-icon danger"
                      title="Sil"
                    >
                      <i className="fa-solid fa-trash-can" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Coupons Selection */}
            {myCoupons.length > 0 && (
              <div className="my-coupons-picker">
                <h4><i className="fa-solid fa-ticket" /> Kullanılabilir Kuponlarınız</h4>
                <div className="picker-coupon-list">
                  {myCoupons.map((c) => (
                    <div key={c.id} className="picker-coupon-pill">
                      <span><strong>{c.code}</strong> ({c.discountType === 'Amount' ? `${c.discountValue} TL` : `%${c.discountValue}`})</span>
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="btn-link"
                      >
                        Uygula
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Cart Summary Column */}
          <div className="basket-summary-column">
            {/* Coupon Box */}
            <div className="basket-coupon-box">
              <h4>İndirim Kuponu</h4>
              {appliedCoupon ? (
                <div className="applied-coupon-pill">
                  <i className="fa-solid fa-check" />
                  <span>Kupon: <strong>{appliedCoupon}</strong></span>
                  <button type="button" onClick={handleRemoveCoupon} className="remove-coupon-btn">
                    <i className="fa-solid fa-xmark" />
                  </button>
                </div>
              ) : (
                <div className="coupon-input-group">
                  <input
                    type="text"
                    placeholder="Kupon Kodu"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    disabled={!couponCode.trim()}
                    className="btn-primary"
                    style={{ width: 'auto', padding: '0 16px' }}
                  >
                    Uygula
                  </button>
                </div>
              )}
            </div>

            {/* Summary Card */}
            <div className="summary-card">
              <h3>Sipariş Özeti</h3>

              <div className="summary-row">
                <span>Ürünler Toplamı</span>
                <strong>{formatCurrency(originalTotal)}</strong>
              </div>

              {totalDiscount > 0 && (
                <div className="summary-row discount">
                  <span>Toplam İndirim</span>
                  <strong>-{formatCurrency(totalDiscount)}</strong>
                </div>
              )}

              <div className="summary-row">
                <span>Kargo Tutarı</span>
                <strong>
                  {shippingFee === 0 ? (
                    <span style={{ color: '#059669' }}>Bedava</span>
                  ) : (
                    formatCurrency(shippingFee)
                  )}
                </strong>
              </div>

              {/* Applied Discount Details */}
              {discountInfo?.appliedDiscounts && discountInfo.appliedDiscounts.length > 0 && (
                <div className="applied-discounts-list">
                  {discountInfo.appliedDiscounts.map((d, idx) => (
                    <div key={idx} className="discount-tag-row">
                      <i className="fa-solid fa-tag" />
                      <span>{d.discountName}</span>
                      <strong>-{formatCurrency(d.discountAmount)}</strong>
                    </div>
                  ))}
                </div>
              )}

              <div className="summary-divider" />

              <div className="summary-row grand-total">
                <span>Ödenecek Tutar</span>
                <span className="total-amount">
                  {isCalculatingDiscount ? 'Hesaplanıyor...' : formatCurrency(finalTotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="btn-primary checkout-btn"
              >
                Alışverişi Tamamla
                <i className="fa-solid fa-chevron-right" style={{ marginLeft: '8px' }} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
