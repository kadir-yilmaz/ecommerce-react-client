import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { couponService } from '../../../services/couponService';
import { formatDate } from '../../../utils/formatters';
import { notify } from '../../../utils/notification';
import type { DiscountCoupon } from '../../../models/coupon';

export const CouponsPage: React.FC = () => {
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    couponService
      .getPublicCoupons()
      .then((data) => setCoupons(data || []))
      .catch(() => notify.error('Hata', 'Kuponlar yüklenemedi.'))
      .finally(() => setIsLoading(false));
  }, []);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    notify.success('Kupon Kodu Kopyalandı', `"${code}" panoya kopyalandı.`);
  };

  return (
    <div className="marketing-page-container">
      <div className="marketing-page-header">
        <span className="badge-tag coupon-tag-badge">İNDİRİM KUPONLARI</span>
        <h1>Herkese Açık Kuponlar</h1>
        <p>Aşağıdaki kupon kodlarını sepetinizde kullanarak anında indirim kazanabilirsiniz!</p>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
          <div style={{ width: '40px', height: '40px', border: '4px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : coupons.length === 0 ? (
        <div className="empty-state" style={{ margin: '3rem auto', maxWidth: '540px' }}>
          <i className="fa-solid fa-ticket" style={{ fontSize: '42px', color: '#cbd5e1', marginBottom: '14px' }} />
          <h3>Aktif Kupon Bulunmuyor</h3>
          <p>Şu an herkese açık bir kupon bulunmuyor. Yeni kuponlar için takipte kalın!</p>
          <Link to="/products" className="btn-primary" style={{ display: 'inline-block', marginTop: '1.2rem', textDecoration: 'none' }}>
            Alışverişe Başla
          </Link>
        </div>
      ) : (
        <>
          <div className="public-coupons-grid">
            {coupons.map((coupon) => (
              <div
                key={coupon.id}
                className="public-coupon-card"
                onClick={() => handleCopyCode(coupon.code)}
              >
                <div className="coupon-card-inner">
                  <div className="coupon-icon-circle">
                    <i className="fa-solid fa-ticket" />
                  </div>

                  <div className="coupon-code-box">
                    <span className="copy-badge">KOPYALA</span>
                    <h3 className="code-text">{coupon.code}</h3>
                  </div>

                  <div className="discount-headline">
                    {coupon.discountType === 'Amount' && `${coupon.discountValue} TL İndirim`}
                    {coupon.discountType === 'Percentage' && `%${coupon.discountValue} İndirim`}
                    {coupon.discountType === 'FreeShipping' && 'Kargo Bedava'}
                  </div>

                  <div className="coupon-meta-box">
                    {coupon.minCartAmount > 0 && (
                      <p>
                        <i className="fa-solid fa-cart-shopping" />
                        <span><strong>Minimum Sepet:</strong> {coupon.minCartAmount} TL</span>
                      </p>
                    )}
                    {coupon.maxDiscountAmount && coupon.discountType === 'Percentage' && (
                      <p>
                        <i className="fa-solid fa-chart-line" />
                        <span><strong>Maksimum İndirim:</strong> {coupon.maxDiscountAmount} TL</span>
                      </p>
                    )}
                    {coupon.expirationDate ? (
                      <p>
                        <i className="fa-solid fa-calendar-xmark" style={{ color: '#ef4444' }} />
                        <span><strong>Son Kullanma:</strong> {formatDate(coupon.expirationDate)}</span>
                      </p>
                    ) : (
                      <p>
                        <i className="fa-solid fa-infinity" />
                        <span><strong>Süresiz Geçerli</strong></span>
                      </p>
                    )}
                  </div>

                  <div className="click-hint">
                    <i className="fa-solid fa-hand-pointer" />
                    <span>Kopyalamak için tıklayın</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: '3rem' }}>
            <Link
              to="/products"
              className="btn-primary"
              style={{ display: 'inline-block', padding: '12px 32px', width: 'auto', textDecoration: 'none', borderRadius: '30px' }}
            >
              Alışverişe Başla
            </Link>
          </div>
        </>
      )}
    </div>
  );
};
