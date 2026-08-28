import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { rewardService } from '../../../services/rewardService';
import { notify } from '../../../utils/notification';
import type { RewardRule } from '../../../models/reward';

export const RewardsPage: React.FC = () => {
  const [rewards, setRewards] = useState<RewardRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    rewardService
      .getActive()
      .then((data: RewardRule[]) => setRewards(data || []))
      .catch(() => notify.error('Hata', 'Ödül programları yüklenemedi.'))
      .finally(() => setIsLoading(false));
  }, []);

  const getGradientColors = (idx: number): [string, string] => {
    const gradients: [string, string][] = [
      ['#667eea', '#764ba2'],
      ['#ff758c', '#ff7eb3'],
      ['#4facfe', '#00f2fe'],
      ['#43e97b', '#38f9d7'],
      ['#fa709a', '#fee140']
    ];
    return gradients[idx % gradients.length];
  };

  return (
    <div className="marketing-page-container">
      <div className="marketing-page-header">
        <span className="badge-tag reward-tag-badge">ÖDÜL PROGRAMI</span>
        <h1>🎁 Kupon Kazan</h1>
        <p>Alışveriş yapın, hedeflere ulaşın ve özel indirim kuponları kazanın!</p>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
          <div style={{ width: '40px', height: '40px', border: '4px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : rewards.length === 0 ? (
        <div className="empty-state" style={{ margin: '3rem auto', maxWidth: '540px' }}>
          <i className="fa-solid fa-gift" style={{ fontSize: '42px', color: '#cbd5e1', marginBottom: '14px' }} />
          <h3>Aktif Ödül Programı Bulunmuyor</h3>
          <p>Şu an aktif bir ödül programı bulunmuyor. Yeni fırsatlar için takipte kalın!</p>
          <Link to="/products" className="btn-primary" style={{ display: 'inline-block', marginTop: '1.2rem', textDecoration: 'none' }}>
            Alışverişe Başla
          </Link>
        </div>
      ) : (
        <>
          <div className="rewards-cards-grid">
            {rewards.map((reward, idx) => {
              const [gradStart, gradEnd] = getGradientColors(idx);

              return (
                <div key={reward.id} className="reward-mission-card">
                  {/* Mission Header */}
                  <div className="mission-header">
                    <div
                      className="mission-icon"
                      style={{ background: `linear-gradient(135deg, ${gradStart} 0%, ${gradEnd} 100%)` }}
                    >
                      <i className="fa-solid fa-gift" />
                    </div>
                    <span className="badge-active">Aktif</span>
                    <h3 className="mission-title">{reward.name}</h3>
                  </div>

                  {/* Requirement Box */}
                  <div className="mission-requirement">
                    <p className="req-text">
                      <i className="fa-solid fa-calendar-days" />
                      <strong>{reward.periodInDays}</strong> gün içinde{' '}
                      <strong>{reward.minTotalSpent} TL</strong> alışveriş yap
                    </p>
                    <div className="arrow-down">
                      <i className="fa-solid fa-arrow-down" />
                    </div>
                  </div>

                  {/* Earned Voucher Box */}
                  <div className="earned-coupon" data-color={idx % 3}>
                    <div className="coupon-stripe" style={{ background: gradStart }} />

                    <h4 className="coupon-code" style={{ color: gradStart }}>
                      {reward.rewardDiscountType === 'Amount' && `KAZAN${reward.rewardDiscountValue}`}
                      {reward.rewardDiscountType === 'Percentage' && `INDIRIM${reward.rewardDiscountValue}`}
                      {reward.rewardDiscountType === 'FreeShipping' && 'KARGOBEDAVA'}
                    </h4>

                    <div className="coupon-value">
                      {reward.rewardDiscountType === 'Amount' && `${reward.rewardDiscountValue} TL İndirim`}
                      {reward.rewardDiscountType === 'Percentage' && `%${reward.rewardDiscountValue} İndirim`}
                      {reward.rewardDiscountType === 'FreeShipping' && 'Kargo Bedava'}
                    </div>

                    {reward.couponMinCartAmount > 0 && (
                      <p className="coupon-limit">Alt Limit: {reward.couponMinCartAmount} TL</p>
                    )}

                    <p className="coupon-expiry">
                      <i className="fa-solid fa-clock" />
                      Kupon {reward.couponValidityDays} gün geçerli
                    </p>

                    {reward.rewardMaxDiscountAmount && reward.rewardDiscountType === 'Percentage' && (
                      <p className="coupon-max">Maks. {reward.rewardMaxDiscountAmount} TL</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ textAlign: 'center', marginTop: '3rem' }}>
            <Link
              to="/products"
              className="btn-primary"
              style={{
                display: 'inline-block',
                padding: '12px 32px',
                width: 'auto',
                textDecoration: 'none',
                borderRadius: '30px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
              }}
            >
              Alışverişe Başla
            </Link>
          </div>
        </>
      )}
    </div>
  );
};
