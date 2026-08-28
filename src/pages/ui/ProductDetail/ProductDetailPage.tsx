import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productService } from '../../../services/productService';
import { reviewService } from '../../../services/reviewService';
import { fileService } from '../../../services/fileService';
import { useAuthStore } from '../../../store/useAuthStore';
import { useBasketStore } from '../../../store/useBasketStore';
import { useFavoriteStore } from '../../../store/useFavoriteStore';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { getProductImageUrl } from '../../../utils/imageUtils';
import { notify } from '../../../utils/notification';
import { ProductShowcase } from '../../../components/shared/ProductShowcase';
import { parseSlug, base62ToUuid, generateProductUrl } from '../../../utils/slugUtils';
import type { ListProduct, ListProductImage } from '../../../models/product';
import type { BaseUrl } from '../../../models/baseUrl';
import type { ReviewListResponse } from '../../../models/review';

interface ProductDetailPageProps {
  productId?: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ productId: propProductId }) => {
  const { id: paramId, slug } = useParams<{ id?: string; slug?: string }>();
  const navigate = useNavigate();

  const id = useMemo(() => {
    if (propProductId) return propProductId;
    if (slug) {
      const parsed = parseSlug(slug);
      if (parsed.type === 'product' && parsed.id) return parsed.id;
    }
    if (paramId) {
      const parsed = parseSlug(paramId);
      if (parsed.type === 'product' && parsed.id) return parsed.id;
      return base62ToUuid(paramId);
    }
    return '';
  }, [propProductId, slug, paramId]);

  const { isAuthenticated } = useAuthStore();
  const { addToBasket } = useBasketStore();
  const { isFavorite, toggleFavorite } = useFavoriteStore();

  const [product, setProduct] = useState<ListProduct | null>(null);
  const [images, setImages] = useState<ListProductImage[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [baseUrl, setBaseUrl] = useState<BaseUrl | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ListProduct[]>([]);
  const [activeTab, setActiveTab] = useState<'description' | 'reviews' | 'qa' | 'installments' | 'returns'>('description');

  // Lightbox State
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Reviews State
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewTotalCount, setReviewTotalCount] = useState(0);
  const [reviewAverageRating, setReviewAverageRating] = useState(0);
  const [ratingDistribution, setRatingDistribution] = useState<Record<number, number>>({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  const [reviewPage, setReviewPage] = useState(0);
  const [newRating, setNewRating] = useState(0);
  const [newComment, setNewComment] = useState('');
  const [hoverRating, setHoverRating] = useState(0);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [canReviewReason, setCanReviewReason] = useState('');
  const [userReview, setUserReview] = useState<any>(null);
  const [hasUserReview, setHasUserReview] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  // Loading States
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (!isLightboxOpen || images.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setSelectedImageIndex((prev) => (prev + 1) % images.length);
      } else if (e.key === 'ArrowLeft') {
        setSelectedImageIndex((prev) => (prev - 1 + images.length) % images.length);
      } else if (e.key === 'Escape') {
        setIsLightboxOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, images.length]);

  useEffect(() => {
    let isMounted = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    async function loadProductData() {
      if (!id) return;
      setIsLoading(true);
      setSelectedImageIndex(0);

      try {
        const [prod, prodImages, baseStorageUrl] = await Promise.all([
          productService.readById(id),
          productService.readImages(id).catch(() => []),
          fileService.getBaseStorageUrl().catch(() => ({ url: '' }))
        ]);

        if (!isMounted) return;

        setProduct(prod);
        setBaseUrl(baseStorageUrl);

        // Use images from readImages or fallback to prod.productImageFiles
        const allImages = (prodImages && prodImages.length > 0)
          ? prodImages
          : (prod?.productImageFiles && prod.productImageFiles.length > 0)
          ? prod.productImageFiles
          : prod?.imagePath
          ? [{ id: '1', path: prod.imagePath, showcase: true }]
          : [];

        const sortedImages = [...allImages].sort((a, b) =>
          a.showcase === b.showcase ? 0 : a.showcase ? -1 : 1
        );
        setImages(sortedImages);

        // Load related products from same category
        if (prod?.categoryId) {
          productService
            .read(0, 8, prod.categoryId)
            .then((res) => {
              if (isMounted) {
                const filtered = (res.products || [])
                  .filter((p) => p.id !== id)
                  .map((p) => ({
                    ...p,
                    imagePath: p.productImageFiles?.length
                      ? p.productImageFiles.find((img) => img.showcase)?.path ?? p.productImageFiles[0].path
                      : p.imagePath || ''
                  }));
                setRelatedProducts(filtered);
              }
            })
            .catch(() => {});
        }

        // Load reviews
        loadReviews(prod.id, 0);
        checkCanReview(prod.id);
        loadUserReview(prod.id);
      } catch (err) {
        notify.error('Hata', 'Ürün detayları yüklenemedi.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadProductData();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const loadReviews = async (productId: string, page: number) => {
    try {
      const response: ReviewListResponse = await reviewService.getProductReviews(productId, page, 5);
      if (page === 0) {
        setReviews(response.reviews || []);
      } else {
        setReviews(prev => [...prev, ...(response.reviews || [])]);
      }
      setReviewTotalCount(response.totalCount || 0);
      setReviewAverageRating(response.averageRating || 0);
      if (response.ratingDistribution) {
        setRatingDistribution(response.ratingDistribution);
      }
    } catch (e) {
      console.error('Reviews load error:', e);
    }
  };

  const checkCanReview = async (productId: string) => {
    if (!isAuthenticated) return;
    try {
      const response = await reviewService.canUserReview(productId);
      setCanReview(response.canReview);
      setCanReviewReason(response.reason || '');
    } catch {
      setCanReview(false);
    }
  };

  const loadUserReview = async (productId: string) => {
    if (!isAuthenticated) return;
    try {
      const response = await reviewService.getUserReview(productId);
      setHasUserReview(response.hasReview);
      setUserReview(response.review || null);
    } catch {
      // silent
    }
  };

  const handleAddToCart = async (goToCheckout = false) => {
    if (!product) return;
    setIsAddingToCart(true);
    try {
      await addToBasket(product.id, 1);
      notify.success('Sepete Eklendi', `"${product.name}" sepete eklendi.`);
      if (goToCheckout) {
        navigate('/basket');
      }
    } catch {
      notify.error('Hata', 'Ürün sepete eklenemedi.');
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleToggleFav = async () => {
    if (!product) return;
    if (!isAuthenticated) {
      notify.info('Giriş Gerekli', 'Favorilere eklemek için giriş yapmalısınız.');
      navigate(`/login?returnUrl=${encodeURIComponent(generateProductUrl(product))}`);
      return;
    }
    await toggleFavorite(product.id, isAuthenticated);
  };

  const prevImage = () => {
    if (images.length <= 1) return;
    setSelectedImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const nextImage = () => {
    if (images.length <= 1) return;
    setSelectedImageIndex((prev) => (prev + 1) % images.length);
  };

  const handleSubmitReview = async () => {
    if (!id || newRating === 0 || newComment.trim().length < 10) {
      notify.info('Eksik Bilgi', 'Lütfen puan ve yorum giriniz.');
      return;
    }

    if (!isAuthenticated) {
      notify.info('Giriş Yapmalısınız', 'Değerlendirme yapmak için lütfen giriş yapınız.');
      navigate(`/login?returnUrl=${encodeURIComponent(generateProductUrl(product || { id }))}`);
      return;
    }

    setIsSubmittingReview(true);
    try {
      if (isEditMode && userReview) {
        await reviewService.updateReview(userReview.id, newRating, newComment.trim());
        notify.success('Yorum Güncellendi', 'Yorumunuz güncellendi. Onay sürecine alındı.');
      } else {
        await reviewService.createReview(id, newRating, newComment.trim());
        notify.success('Yorum Gönderildi', 'Yorumunuz başarıyla gönderildi. Onay sürecine alındı.');
      }

      setIsEditMode(false);
      setNewRating(0);
      setNewComment('');
      setReviewPage(0);
      await loadReviews(id, 0);
      await loadUserReview(id);
      await checkCanReview(id);
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'Yorum gönderilirken bir hata oluştu.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!userReview || !id) return;
    try {
      await reviewService.deleteReview(userReview.id);
      notify.success('Yorum Silindi', 'Yorumunuz silindi.');
      setUserReview(null);
      setHasUserReview(false);
      setReviewPage(0);
      await loadReviews(id, 0);
      await checkCanReview(id);
    } catch {
      notify.error('Hata', 'Yorum silinirken hata oluştu.');
    }
  };

  const handleReactToReview = async (reviewId: string, isLike: boolean) => {
    if (!isAuthenticated) {
      notify.info('Giriş Gerekli', 'Yorumları değerlendirmek için giriş yapmalısınız.');
      return;
    }
    try {
      const response = await reviewService.toggleReaction(reviewId, isLike);
      if (response?.success) {
        setReviews(prev => prev.map(r =>
          r.id === reviewId
            ? { ...r, likeCount: response.likeCount, dislikeCount: response.dislikeCount, currentUserReaction: response.currentUserReaction }
            : r
        ));
      }
    } catch {
      notify.error('Hata', 'Değerlendirme yapılırken bir hata oluştu.');
    }
  };

  const getStarArray = (rating: number): string[] => {
    const stars: string[] = [];
    for (let i = 1; i <= 5; i++) {
      if (i <= Math.floor(rating)) stars.push('full');
      else if (i - 0.5 <= rating) stars.push('half');
      else stars.push('empty');
    }
    return stars;
  };

  const getRatingPercentage = (star: number): number => {
    if (reviewTotalCount === 0) return 0;
    return ((ratingDistribution[star] || 0) / reviewTotalCount) * 100;
  };

  const getStatusText = (status: number): string => {
    switch (status) {
      case 0: return 'Onay Bekliyor';
      case 1: return 'Onaylandı';
      case 2: return 'Reddedildi';
      default: return '';
    }
  };

  const getStatusClass = (status: number): string => {
    switch (status) {
      case 0: return 'status-pending';
      case 1: return 'status-approved';
      case 2: return 'status-rejected';
      default: return '';
    }
  };

  const soldCount = useMemo(() => {
    if (!product) return '';
    const count = (product.name.length * 42) % 3000 + 500;
    return count > 1000 ? `${(count / 1000).toFixed(1)}B+` : `${count}`;
  }, [product]);

  const brandName = product?.brand || '';

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ width: '48px', height: '48px', border: '4px dashed var(--secondary-color)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="empty-state" style={{ margin: '4rem auto', maxWidth: '500px' }}>
        <i className="fa-solid fa-circle-exclamation" style={{ fontSize: '48px', color: '#cbd5e1', marginBottom: '16px' }} />
        <h3>Ürün Bulunamadı</h3>
        <p>Aradığınız ürün mevcut değil veya yayından kaldırılmış olabilir.</p>
        <Link to="/products" className="btn-primary" style={{ display: 'inline-block', marginTop: '1rem', textDecoration: 'none' }}>
          Tüm Ürünlere Göz At
        </Link>
      </div>
    );
  }

  const selectedPath = images[selectedImageIndex]?.path || product.imagePath;
  const currentImageSrc = getProductImageUrl(selectedPath, baseUrl?.url);
  const isFav = isFavorite(product.id);
  const rating = reviewAverageRating || 0;
  const reviewCount = reviewTotalCount;

  return (
    <section className="product-detail-page">
      {/* Breadcrumb */}
      <nav className="ty-breadcrumb">
        <Link to="/">E-Commerce</Link>
        <span><i className="fa-solid fa-chevron-right" /></span>
        <Link to="/products">Ürünler</Link>
        <span><i className="fa-solid fa-chevron-right" /></span>
        <strong>{product.name}</strong>
      </nav>

      {/* 3-column grid */}
      <div className="ty-detail-grid">
        {/* Left: Gallery */}
        <article className="ty-gallery-card">
          <div className="ty-main-image-container">
            {images.length > 1 && (
              <button type="button" className="ty-slider-btn prev" onClick={prevImage}>
                <i className="fa-solid fa-chevron-left" />
              </button>
            )}

            <div className="ty-main-image" onClick={() => setIsLightboxOpen(true)} style={{ cursor: 'zoom-in' }}>
              <img
                src={currentImageSrc}
                alt={product.name}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/assets/default-product.png';
                }}
              />
            </div>

            {images.length > 1 && (
              <button type="button" className="ty-slider-btn next" onClick={nextImage}>
                <i className="fa-solid fa-chevron-right" />
              </button>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 0 && (
            <div className="ty-thumbs-container">
              <div className="ty-thumbs">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`ty-thumb-btn ${idx === selectedImageIndex ? 'active' : ''}`}
                    onClick={() => setSelectedImageIndex(idx)}
                  >
                    <img
                      src={getProductImageUrl(img.path, baseUrl?.url)}
                      alt={product.name}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/assets/default-product.png';
                      }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* Middle: Product Details */}
        <article className="ty-content-card">
          <div className="ty-title-area">
            <h1>
              {brandName && <span className="ty-brand-name">{brandName}</span>}{' '}
              <span className="ty-product-name">{product.name}</span>
            </h1>

            <div className="ty-rating-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className="ty-rating-score">{rating.toFixed(1)}</span>
                <span className="ty-stars">
                  {getStarArray(rating).map((s, i) => (
                    <i key={i} className={`fa-${s === 'full' ? 'solid' : s === 'half' ? 'solid' : 'regular'} fa-star${s === 'half' ? '-half-stroke' : ''}`} />
                  ))}
                </span>
              </div>
              <span className="ty-review-count" onClick={() => setActiveTab('reviews')}>
                {reviewCount} Değerlendirme
              </span>
            </div>

            <div className="ty-sales-count">
              <i className="fa-solid fa-rocket" /> 3 günde <strong>{soldCount} ürün</strong> satıldı!
            </div>
          </div>

          <div className="ty-price-area">
            <div className="ty-new-price-detail">{formatCurrency(product.price)}</div>
          </div>

          {/* Campaign Highlight */}
          {product.campaigns && product.campaigns.length > 0 && (
            <div className="ty-campaign-highlight-inline-card">
              <div className="inline-card-header">
                <i className="fa-solid fa-gift" /> ÜRÜNÜN KAMPANYALARI
              </div>
              <div className="inline-campaign-items">
                {product.campaigns.map((campaign) => (
                  <div key={campaign.id} className="inline-campaign-item">
                    <i className="fa-solid fa-bolt-lightning" />
                    <div className="campaign-info">
                      <span className="campaign-name">{campaign.name}</span>
                      {campaign.description && <p className="campaign-desc">{campaign.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stock Indicator */}
          <div className={`ty-stock-indicator ${product.stock < 20 ? 'stock-low' : 'stock-ok'}`}>
            <i className={`fa-solid ${product.stock < 20 ? 'fa-triangle-exclamation' : 'fa-box-open'}`} />
            {product.stock > 0 ? (
              <span>Stokta <strong>{product.stock}</strong> adet kaldı</span>
            ) : (
              <span>Bu ürün şu an stokta yok</span>
            )}
          </div>

          {/* Action Row */}
          <div className="ty-action-row">
            <button
              className="ty-btn ty-btn-ghost"
              type="button"
              onClick={() => handleAddToCart(true)}
              disabled={product.stock <= 0 || isAddingToCart}
            >
              Şimdi Al
            </button>
            <button
              className="ty-btn ty-btn-primary"
              type="button"
              onClick={() => handleAddToCart(false)}
              disabled={product.stock <= 0 || isAddingToCart}
            >
              Sepete Ekle
            </button>
            <button
              className={`ty-fav-icon-btn ${isFav ? 'active' : ''}`}
              type="button"
              onClick={handleToggleFav}
            >
              <i className={`fa-heart ${isFav ? 'fa-solid' : 'fa-regular'}`} style={{ color: isFav ? '#f27a1a' : undefined }} />
            </button>
          </div>
        </article>

        {/* Right: Sidebar */}
        <aside className="ty-right-sidebar">
          <div className="ty-premium-info-panel">
            {/* Kargo */}
            <div className="info-section">
              <div className="icon-box green"><i className="fa-solid fa-truck-fast" /></div>
              <div className="info-content">
                <span className="info-title">Kargo Bedava</span>
                <span className="info-desc">Tahmini <strong>2 gün</strong> içinde kargoda</span>
              </div>
            </div>

            {/* Teslimat Noktası */}
            <div className="info-section">
              <div className="icon-box location-icon"><i className="fa-solid fa-location-dot" /></div>
              <div className="info-content">
                <span className="info-title">Teslimat Adresi</span>
                <span className="info-link">Konum Seç <i className="fa-solid fa-chevron-right" /></span>
              </div>
            </div>

            <hr className="panel-divider" />

            {/* Kupon */}
            <div className="info-section coupon-section">
              <div className="icon-box pink"><i className="fa-solid fa-ticket" /></div>
              <div className="info-content">
                <span className="info-title pink-text">Kupon Fırsatı</span>
                <span className="info-desc">Sepette anında indirim kazan</span>
              </div>
              <button className="coupon-btn">Kazan</button>
            </div>

            <hr className="panel-divider" />

            {/* Güvenceler */}
            <div className="info-section">
              <div className="icon-box orange"><i className="fa-solid fa-rotate-left" /></div>
              <div className="info-content">
                <span className="info-title">14 Gün Kolay İade</span>
                <span className="info-desc">Koşulsuz iade imkanı</span>
              </div>
            </div>

            <div className="info-section">
              <div className="icon-box blue"><i className="fa-solid fa-shield-halved" /></div>
              <div className="info-content">
                <span className="info-title">Orijinal Ürün Garantisi</span>
                <span className="info-desc">%100 Marka güvencesi</span>
              </div>
            </div>
          </div>

          {/* Taksit Tablosu Mini */}
          <div className="ty-premium-info-panel">
            <div className="info-section">
              <div className="icon-box gray"><i className="fa-solid fa-credit-card" /></div>
              <div className="info-content">
                <span className="info-title">Taksit Seçenekleri</span>
                <span className="info-desc">Peşin fiyatına 3 taksit, 12 aya varan vade</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Lightbox */}
      {isLightboxOpen && (
        <div className="ty-lightbox-overlay" onClick={() => setIsLightboxOpen(false)}>
          <div className="ty-lightbox-content" onClick={(e) => e.stopPropagation()}>
            <div className="ty-lightbox-left">
              {images.length > 1 && (
                <button type="button" className="ty-lightbox-btn prev" onClick={prevImage}>
                  <i className="fa-solid fa-chevron-left" />
                </button>
              )}

              <div className="ty-lightbox-image-wrapper">
                <img src={currentImageSrc} alt={product.name} />
              </div>

              {images.length > 1 && (
                <button type="button" className="ty-lightbox-btn next" onClick={nextImage}>
                  <i className="fa-solid fa-chevron-right" />
                </button>
              )}
            </div>

            <div className="ty-lightbox-right">
              <button type="button" className="ty-lightbox-close-btn" onClick={() => setIsLightboxOpen(false)}>
                <i className="fa-solid fa-xmark" />
              </button>

              <div className="ty-lightbox-sidebar-title">Görseller ({images.length})</div>

              {images.length > 0 && (
                <div className="ty-lightbox-thumbs-container">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`ty-lightbox-thumb-btn ${idx === selectedImageIndex ? 'active' : ''}`}
                      onClick={() => setSelectedImageIndex(idx)}
                    >
                      <img src={getProductImageUrl(img.path, baseUrl?.url)} alt={product.name} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HB-Style Tab Section */}
      <div className="hb-tab-section">
        <div className="hb-tab-headers">
          <button className={`hb-tab-header-btn ${activeTab === 'description' ? 'active' : ''}`} onClick={() => setActiveTab('description')}>
            Ürün Açıklaması
          </button>
          <button className={`hb-tab-header-btn ${activeTab === 'reviews' ? 'active' : ''}`} onClick={() => setActiveTab('reviews')}>
            Değerlendirmeler <span className="badge-orange">{reviewCount}</span>
          </button>
          <button className={`hb-tab-header-btn ${activeTab === 'qa' ? 'active' : ''}`} onClick={() => setActiveTab('qa')}>
            Soru Cevap
          </button>
          <button className={`hb-tab-header-btn ${activeTab === 'installments' ? 'active' : ''}`} onClick={() => setActiveTab('installments')}>
            Taksitler
          </button>
          <button className={`hb-tab-header-btn ${activeTab === 'returns' ? 'active' : ''}`} onClick={() => setActiveTab('returns')}>
            İptal ve İade Koşulları
          </button>
        </div>

        <div className="hb-tab-content">
          {activeTab === 'description' && (
            <div className="hb-tab-panel">
              <h3>{product.name} Hakkında</h3>
              <p className="description-text">
                Bu ürün yüksek kalitede üretilmiş olup günlük kullanım standartlarına tam uyum sağlamaktadır. {brandName} güvencesiyle sunulan bu ürün şıklığı ve fonksiyonelliği bir araya getirmektedir. Detaylı teknik özellikler için ürün ambalajını inceleyebilirsiniz.
              </p>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="hb-tab-panel">
              <h3>Kullanıcı Değerlendirmeleri</h3>

              {/* Rating Summary Box */}
              <div className="rating-summary-box">
                <div className="rating-big">{rating.toFixed(1)}</div>
                <div className="rating-details-col">
                  <div className="stars">
                    {getStarArray(rating).map((s, i) => (
                      <i key={i} className={`fa-${s === 'full' ? 'solid' : s === 'half' ? 'solid' : 'regular'} fa-star${s === 'half' ? '-half-stroke' : ''}`} />
                    ))}
                  </div>
                  <p>{reviewCount} değerlendirme</p>
                </div>
                <div className="rating-distribution">
                  {[5, 4, 3, 2, 1].map((star) => (
                    <div key={star} className="distribution-row">
                      <span className="dist-label">{star} <i className="fa-solid fa-star" /></span>
                      <div className="dist-bar-track">
                        <div className="dist-bar-fill" style={{ width: `${getRatingPercentage(star)}%` }} />
                      </div>
                      <span className="dist-count">{ratingDistribution[star] || 0}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* User's own review */}
              {hasUserReview && userReview && !isEditMode && (
                <div className="user-review-section">
                  <div className="user-review-header">
                    <h4><i className="fa-solid fa-user-pen" /> Yorumunuz</h4>
                    <span className={`review-status-badge ${getStatusClass(userReview.status)}`}>
                      {getStatusText(userReview.status)}
                    </span>
                  </div>
                  <div className="review-card own-review">
                    <div className="review-stars">
                      {getStarArray(userReview.rating).map((s, i) => (
                        <i key={i} className={`fa-${s === 'full' ? 'solid' : s === 'half' ? 'solid' : 'regular'} fa-star${s === 'half' ? '-half-stroke' : ''}`} />
                      ))}
                    </div>
                    <p className="review-comment">{userReview.comment}</p>
                    <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '6px' }}>
                      {formatDate(userReview.createdDate)}
                    </div>
                    {userReview.status !== 2 && (
                      <div className="review-actions-row">
                        <button className="btn-review-edit" onClick={() => { setIsEditMode(true); setNewRating(userReview.rating); setNewComment(userReview.comment); }}>
                          <i className="fa-solid fa-pen" /> Düzenle
                        </button>
                        <button className="btn-review-delete" onClick={handleDeleteReview}>
                          <i className="fa-solid fa-trash" /> Sil
                        </button>
                      </div>
                    )}
                    {userReview.adminNote && (
                      <div className="admin-note-box">
                        <i className="fa-solid fa-info-circle" /> Admin notu: {userReview.adminNote}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Review Form (New or Edit) */}
              {((canReview && !hasUserReview) || isEditMode) && (
                <div className="review-form-section">
                  <h4>{isEditMode ? 'Yorumunuzu Düzenleyin' : 'Değerlendirme Yazın'}</h4>
                  <div className="review-form-card">
                    <div className="star-picker">
                      <span className="star-picker-label">Puanınız:</span>
                      <div className="star-picker-stars">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <i
                            key={s}
                            className={`fa-star star-pick ${(hoverRating || newRating) >= s ? 'fa-solid active' : 'fa-regular'}`}
                            onClick={() => setNewRating(s)}
                            onMouseEnter={() => setHoverRating(s)}
                            onMouseLeave={() => setHoverRating(0)}
                          />
                        ))}
                      </div>
                      {newRating > 0 && <span className="star-picker-value">{newRating}/5</span>}
                    </div>
                    <textarea
                      className="review-textarea"
                      placeholder="Ürün hakkındaki deneyiminizi paylaşın... (en az 10 karakter)"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      rows={4}
                      maxLength={1000}
                    />
                    <div className="review-form-footer">
                      <span className="char-count">{newComment.length}/1000</span>
                      <div className="review-form-btns">
                        {isEditMode && (
                          <button className="btn-review-cancel" onClick={() => { setIsEditMode(false); setNewRating(0); setNewComment(''); }}>
                            İptal
                          </button>
                        )}
                        <button
                          className="btn-review-submit"
                          onClick={handleSubmitReview}
                          disabled={isSubmittingReview || newRating === 0 || newComment.length < 10}
                        >
                          <i className="fa-solid fa-paper-plane" />{' '}
                          {isEditMode ? 'Güncelle' : 'Yorumu Gönder'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Cannot review notice */}
              {!canReview && !hasUserReview && canReviewReason && (
                <div className="cannot-review-notice">
                  <i className="fa-solid fa-circle-info" /> {canReviewReason}
                </div>
              )}

              {/* Reviews List */}
              {reviews.length > 0 && (
                <div className="reviews-list">
                  {reviews.map((review) => (
                    <div key={review.id} className="review-card">
                      <div className="review-card-header">
                        <div className="reviewer-info">
                          <div className="reviewer-avatar">{review.userName?.charAt(0)?.toUpperCase() || 'A'}</div>
                          <div className="reviewer-meta">
                            <span className="reviewer-name">{review.userName}</span>
                            <span className="review-date">{formatDate(review.createdDate)}</span>
                          </div>
                        </div>
                        <div className="review-stars">
                          {getStarArray(review.rating).map((s, i) => (
                            <i key={i} className={`fa-${s === 'full' ? 'solid' : s === 'half' ? 'solid' : 'regular'} fa-star${s === 'half' ? '-half-stroke' : ''}`} />
                          ))}
                        </div>
                      </div>
                      <p className="review-comment">{review.comment}</p>

                      <div className="review-reactions-bar">
                        <span className="reaction-prompt">Bu değerlendirme yardımcı oldu mu?</span>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className={`btn-reaction like ${review.currentUserReaction === 'like' ? 'active' : ''}`}
                            onClick={() => handleReactToReview(review.id, true)}
                          >
                            <i className={`fa-thumbs-up ${review.currentUserReaction === 'like' ? 'fa-solid' : 'fa-regular'}`} />
                            {review.likeCount > 0 && <span>{review.likeCount}</span>}
                            <span>Evet</span>
                          </button>
                          <button
                            type="button"
                            className={`btn-reaction dislike ${review.currentUserReaction === 'dislike' ? 'active' : ''}`}
                            onClick={() => handleReactToReview(review.id, false)}
                          >
                            <i className={`fa-thumbs-down ${review.currentUserReaction === 'dislike' ? 'fa-solid' : 'fa-regular'}`} />
                            {review.dislikeCount > 0 && <span>{review.dislikeCount}</span>}
                            <span>Hayır</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {reviews.length < reviewTotalCount && (
                    <button
                      className="btn-load-more"
                      onClick={() => {
                        const nextPage = reviewPage + 1;
                        setReviewPage(nextPage);
                        if (id) loadReviews(id, nextPage);
                      }}
                    >
                      <i className="fa-solid fa-chevron-down" /> Daha Fazla Yorum Göster
                    </button>
                  )}
                </div>
              )}

              {reviews.length === 0 && !canReview && (
                <div className="no-reviews">
                  <i className="fa-regular fa-comment-dots" />
                  <p>Henüz değerlendirme yapılmamış. İlk yorumu siz yapın!</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'qa' && (
            <div className="hb-tab-panel">
              <h3>Soru &amp; Cevap</h3>
              <p>Ürün hakkında merak ettiğiniz soruları satıcıya sorabilirsiniz.</p>
              <button className="btn-ask-question"><i className="fa-regular fa-comment" /> Satıcıya Soru Sor</button>
            </div>
          )}

          {activeTab === 'installments' && (
            <div className="hb-tab-panel">
              <h3>Taksit Seçenekleri</h3>
              <div className="table-responsive-container">
                <table className="installments-table">
                  <thead>
                    <tr>
                      <th>Banka</th>
                      <th>Taksit Sayısı</th>
                      <th>Aylık Ödeme</th>
                      <th>Toplam Tutar</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Maximum (İş Bankası)</td>
                      <td>3 Taksit</td>
                      <td>{formatCurrency(product.price / 3)}</td>
                      <td>{formatCurrency(product.price)}</td>
                    </tr>
                    <tr>
                      <td>Bonus (Garanti BBVA)</td>
                      <td>6 Taksit</td>
                      <td>{formatCurrency((product.price * 1.05) / 6)}</td>
                      <td>{formatCurrency(product.price * 1.05)}</td>
                    </tr>
                    <tr>
                      <td>World (Yapı Kredi)</td>
                      <td>9 Taksit</td>
                      <td>{formatCurrency((product.price * 1.08) / 9)}</td>
                      <td>{formatCurrency(product.price * 1.08)}</td>
                    </tr>
                    <tr>
                      <td>Axess (Akbank)</td>
                      <td>12 Taksit</td>
                      <td>{formatCurrency((product.price * 1.12) / 12)}</td>
                      <td>{formatCurrency(product.price * 1.12)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'returns' && (
            <div className="hb-tab-panel">
              <h3>İptal ve İade Koşulları</h3>
              <p>
                Almış olduğunuz ürünleri, ambalajı açılmamış, kullanılmamış ve satılabilirlik özelliğini yitirmemiş olması kaydıyla teslim tarihinden itibaren 14 gün içerisinde ücretsiz iade edebilirsiniz. İade sürecini başlatmak için Siparişlerim sayfasından kolay iade talebi oluşturabilirsiniz.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Related Products Showcase */}
      {relatedProducts.length > 0 && (
        <ProductShowcase
          title="Benzer Ürünler"
          products={relatedProducts}
          baseUrl={baseUrl?.url}
        />
      )}
    </section>
  );
};
