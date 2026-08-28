import React, { useState, useEffect } from 'react';
import { couponService } from '../../services/couponService';
import { formatDate } from '../../utils/formatters';
import { notify } from '../../utils/notification';
import type { DiscountCoupon } from '../../models/coupon';

export const AdminCouponsPage: React.FC = () => {
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadCoupons = async () => {
    setIsLoading(true);
    try {
      const data = await couponService.getAllDiscountCoupons();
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

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bu kuponu silmek istediğinize emin misiniz?')) return;
    try {
      await couponService.deleteDiscountCoupon(id);
      notify.success('Kupon Silindi');
      await loadCoupons();
    } catch {
      notify.error('Hata', 'Kupon silinemedi.');
    }
  };

  return (
    <div className="admin-panel-card">
      <div className="panel-card-header">
        <div>
          <h3>İndirim Kuponları</h3>
          <p>Kupon tanımlamaları ve kullanıcı promosyonları ({coupons.length} kupon)</p>
        </div>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
          <div style={{ width: '36px', height: '36px', border: '3px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : coupons.length === 0 ? (
        <div className="empty-state">
          <p>Kupon kaydı bulunmuyor.</p>
        </div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>Kupon Kodu</th>
                <th>İndirim Türü</th>
                <th>İndirim Değeri</th>
                <th>Min. Sepet Tutarı</th>
                <th>Son Kullanma</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td><strong style={{ fontFamily: 'monospace', letterSpacing: '1px' }}>{c.code}</strong></td>
                  <td>{c.discountType}</td>
                  <td><strong>{c.discountType === 'Percentage' ? `%${c.discountValue}` : `${c.discountValue} TL`}</strong></td>
                  <td>{c.minCartAmount ? `${c.minCartAmount} TL` : '-'}</td>
                  <td>{c.expirationDate ? formatDate(c.expirationDate) : 'Süresiz'}</td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="btn-icon danger"
                      title="Sil"
                    >
                      <i className="fa-solid fa-trash-can" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
