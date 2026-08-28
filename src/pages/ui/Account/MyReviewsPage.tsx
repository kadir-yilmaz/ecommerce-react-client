import React, { useState, useEffect } from 'react';
import { reviewService } from '../../../services/reviewService';
import { formatDate } from '../../../utils/formatters';
import { getProductImageUrl } from '../../../utils/imageUtils';
import { notify } from '../../../utils/notification';
import type { ProductReview } from '../../../models/review';

export const MyReviewsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'reviews' | 'unreviewed'>('reviews');
  const [myReviews, setMyReviews] = useState<ProductReview[]>([]);
  const [unreviewed, setUnreviewed] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Edit Modal State
  const [editingReview, setEditingReview] = useState<ProductReview | null>(null);
  const [editRating, setEditRating] = useState<number>(5);
  const [editComment, setEditComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [reviewsData, unreviewedData] = await Promise.all([
        reviewService.getUserReviews().catch(() => []),
        reviewService.getUnreviewedProducts().catch(() => [])
      ]);
      setMyReviews(reviewsData || []);
      setUnreviewed(unreviewedData || []);
    } catch {
      notify.error('Hata', 'Değerlendirmeler yüklenemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteReview = async (id: string) => {
    if (!window.confirm('Bu değerlendirmeyi silmek istediğinize emin misiniz?')) return;

    try {
      await reviewService.deleteReview(id);
      notify.success('Değerlendirme Silindi');
      await loadData();
    } catch {
      notify.error('Hata', 'Değerlendirme silinemedi.');
    }
  };

  const handleOpenEdit = (rev: ProductReview) => {
    setEditingReview(rev);
    setEditRating(rev.rating);
    setEditComment(rev.comment);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview) return;

    setIsSubmitting(true);
    try {
      if (editingReview.id) {
        await reviewService.updateReview(editingReview.id, editRating, editComment);
        notify.success('Değerlendirme Güncellendi');
      } else {
        await reviewService.createReview(editingReview.productId, editRating, editComment);
        notify.success('Değerlendirme Eklendi', 'Ürün değerlendirmeniz başarıyla iletildi.');
      }
      setEditingReview(null);
      await loadData();
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'İşlem gerçekleştirilemedi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="stars" style={{ color: '#fca311', display: 'flex', gap: '2px' }}>
        {Array.from({ length: 5 }).map((_, i) => (
          <i
            key={i}
            className={`fa-star ${i < rating ? 'fa-solid' : 'fa-regular'}`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="account-card">
      <div className="account-card-header">
        <div>
          <h3>Değerlendirmelerim</h3>
          <p>Satın aldığınız ürünlere yaptığınız yorumları ve puanları yönetin</p>
        </div>
      </div>

      <div className="account-tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
          onClick={() => setActiveTab('reviews')}
        >
          Değerlendirmelerim ({myReviews.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'unreviewed' ? 'active' : ''}`}
          onClick={() => setActiveTab('unreviewed')}
        >
          Değerlendirme Bekleyenler ({unreviewed.length})
        </button>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
          <div style={{ width: '36px', height: '36px', border: '3px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : activeTab === 'reviews' ? (
        myReviews.length === 0 ? (
          <div className="empty-state">
            <i className="fa-regular fa-star" style={{ fontSize: '36px', color: '#cbd5e1', marginBottom: '12px' }} />
            <p>Henüz bir ürün değerlendirmesi yapmadınız.</p>
          </div>
        ) : (
          <div className="reviews-list">
            {myReviews.map((rev) => (
              <div key={rev.id} className="review-card">
                <div className="review-card-header">
                  <div>
                    <h5 className="product-title">{rev.productName || 'Ürün'}</h5>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                      {renderStars(rev.rating)}
                      <span className="review-date">{formatDate(rev.createdDate)}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(rev)}
                      className="btn-icon"
                      title="Düzenle"
                    >
                      <i className="fa-solid fa-pen-to-square" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(rev.id)}
                      className="btn-icon danger"
                      title="Sil"
                    >
                      <i className="fa-solid fa-trash-can" />
                    </button>
                  </div>
                </div>

                <div className="review-card-body">
                  <p className="review-comment">{rev.comment}</p>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        unreviewed.length === 0 ? (
          <div className="empty-state">
            <i className="fa-solid fa-circle-check" style={{ fontSize: '36px', color: '#10b981', marginBottom: '12px' }} />
            <p>Değerlendirilmeyi bekleyen bir ürününüz bulunmuyor.</p>
          </div>
        ) : (
          <div className="unreviewed-list">
            {unreviewed.map((item, idx) => (
              <div key={idx} className="unreviewed-item-row">
                <img
                  src={getProductImageUrl(item.imagePath)}
                  alt={item.productName}
                  className="unreviewed-img"
                />
                <div className="unreviewed-meta">
                  <strong>{item.productName}</strong>
                  <span>Sipariş No: #{item.orderCode}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingReview({
                      id: '',
                      productId: item.productId,
                      productName: item.productName,
                      userId: '',
                      userName: '',
                      rating: 5,
                      comment: '',
                      status: 0,
                      hasProfanity: false,
                      hasPriceInfo: false,
                      createdDate: new Date(),
                      updatedDate: new Date()
                    });
                    setEditRating(5);
                    setEditComment('');
                  }}
                  className="btn-primary"
                >
                  Değerlendir
                </button>
              </div>
            ))}
          </div>
        )
      )}

      {/* Edit/Create Review Modal */}
      {editingReview && (
        <div className="modal-overlay" onClick={() => setEditingReview(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h4>Ürün Değerlendirmesi</h4>
              <button type="button" className="modal-close-btn" onClick={() => setEditingReview(null)}>
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="modal-form">
              <div className="form-group">
                <label>Puanınız</label>
                <div style={{ display: 'flex', gap: '8px', fontSize: '24px', color: '#fca311', cursor: 'pointer' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <i
                      key={star}
                      className={`fa-star ${star <= editRating ? 'fa-solid' : 'fa-regular'}`}
                      onClick={() => setEditRating(star)}
                    />
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Yorumunuz</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Ürün deneyiminizi paylaşın..."
                  value={editComment}
                  onChange={(e) => setEditComment(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setEditingReview(null)} className="btn-outline">
                  İptal
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
