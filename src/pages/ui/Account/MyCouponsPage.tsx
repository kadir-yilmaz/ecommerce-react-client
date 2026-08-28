import React, { useState, useEffect } from 'react';
import { couponService } from '../../../services/couponService';
import { formatDate } from '../../../utils/formatters';
import { notify } from '../../../utils/notification';
import type { DiscountCoupon } from '../../../models/coupon';

export const MyCouponsPage: React.FC = () => {
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadCoupons = async () => {
    setIsLoading(true);
    try {
      const data = await couponService.getMyCoupons();
      setCoupons(data || []);
    } catch {
      notify.error('Hata', 'Kuponlar yüklenemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    notify.success('Kupon Kodu Kopyalandı', `"${code}" panoya kopyalandı.`);
  };

  return (
    <div className="account-card">
      <div className="account-card-header">
        <div>
          <h3>Kuponlarım</h3>
          <p>Hesabınıza tanımlanmış özel indirim ve promosyon kuponları ({coupons.length} kupon)</p>
        </div>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
          <div style={{ width: '36px', height: '36px', border: '3px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : coupons.length === 0 ? (
        <div className="empty-state">
          <i className="fa-solid fa-ticket" style={{ fontSize: '36px', color: '#cbd5e1', marginBottom: '12px' }} />
          <p>Şu an için hesabınıza tanımlı bir indirim kuponu bulunmuyor.</p>
        </div>
      ) : (
        <div className="coupon-grid">
          {coupons.map((coupon) => (
            <div key={coupon.id} className="coupon-card">
              <div className="coupon-card-stripe" />
              <h3>{coupon.code}</h3>

              <div className="coupon-discount-text">
                {coupon.discountType === 'Amount' && `${coupon.discountValue} TL İndirim`}
                {coupon.discountType === 'Percentage' && `%${coupon.discountValue} İndirim`}
                {coupon.discountType === 'FreeShipping' && 'Kargo Bedava'}
              </div>

              {coupon.minCartAmount > 0 && (
                <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0' }}>
                  Alt Limit: {coupon.minCartAmount} TL
                </p>
              )}

              {coupon.expirationDate && (
                <p style={{ fontSize: '12px', color: '#94a3b8', margin: '4px 0 10px' }}>
                  Son Kullanma: {formatDate(coupon.expirationDate)}
                </p>
              )}

              <button
                type="button"
                onClick={() => handleCopyCode(coupon.code)}
                className="btn-outline"
                style={{ width: '100%', marginTop: '6px' }}
              >
                <i className="fa-solid fa-copy" style={{ marginRight: '6px' }} />
                Kodu Kopyala
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
