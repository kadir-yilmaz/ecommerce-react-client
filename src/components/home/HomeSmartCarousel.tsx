import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCarouselStore } from '../../store/useCarouselStore';
import { productService } from '../../services/productService';
import { fileService } from '../../services/fileService';
import { formatCurrency } from '../../utils/formatters';
import { getProductImageUrl } from '../../utils/imageUtils';
import { generateProductUrl } from '../../utils/slugUtils';
import { notify } from '../../utils/notification';
import type { CarouselSlide } from '../../models/carousel';
import type { ListProduct } from '../../models/product';
import type { BaseUrl } from '../../models/baseUrl';

export const HomeSmartCarousel: React.FC = () => {
  const { slides, slideDuration } = useCarouselStore();
  const activeSlides = slides.filter((s) => s.isActive);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [baseUrl, setBaseUrl] = useState<BaseUrl | null>(null);
  const [slideProductsMap, setSlideProductsMap] = useState<Record<string, ListProduct[]>>({});
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fileService.getBaseStorageUrl().then(setBaseUrl).catch(() => {});
  }, []);

  // Fetch affected/related products for each slide
  useEffect(() => {
    let isMounted = true;

    async function loadSlideProducts() {
      const map: Record<string, ListProduct[]> = {};

      for (const slide of activeSlides) {
        try {
          let prods: ListProduct[] = [];

          // 1. If explicit productIds were selected by admin
          if (slide.productIds && slide.productIds.length > 0) {
            const fetched = await Promise.all(
              slide.productIds.slice(0, 3).map((pid) =>
                productService.readById(pid).catch(() => null)
              )
            );
            prods = fetched.filter((p): p is ListProduct => p !== null);
          } else if (slide.type === 'campaign' || slide.type === 'custom') {
            // 2. If targetUrl has brand or category param
            const brandMatch = slide.targetUrl.match(/[?&]brand=([^&]+)/i);
            const catMatch = slide.targetUrl.match(/[?&]category=([^&]+)/i);
            const searchMatch = slide.targetUrl.match(/[?&]search=([^&]+)/i);

            if (brandMatch) {
              const brand = decodeURIComponent(brandMatch[1]);
              const res = await productService.read(0, 3, undefined, undefined, undefined, undefined, brand);
              prods = res.products || [];
            } else if (catMatch) {
              const catId = decodeURIComponent(catMatch[1]);
              const res = await productService.read(0, 3, catId);
              prods = res.products || [];
            } else if (searchMatch) {
              const search = decodeURIComponent(searchMatch[1]);
              const res = await productService.read(0, 3, undefined, undefined, search);
              prods = res.products || [];
            } else {
              const res = await productService.read(0, 3, undefined, undefined, undefined, true);
              prods = res.products || [];
            }
          }

          if (prods.length > 0) {
            map[slide.id] = prods.map((p) => ({
              ...p,
              imagePath: p.productImageFiles?.length
                ? p.productImageFiles.find((img) => img.showcase)?.path ?? p.productImageFiles[0].path
                : p.imagePath || ''
            }));
          }
        } catch {
          // silently continue
        }
      }

      if (isMounted) {
        setSlideProductsMap(map);
      }
    }

    if (activeSlides.length > 0) {
      loadSlideProducts();
    }

    return () => {
      isMounted = false;
    };
  }, [activeSlides.map((s) => s.id + (s.productIds?.join(',') || '') + s.targetUrl).join('|')]);

  // Auto slide interval
  useEffect(() => {
    if (activeSlides.length <= 1 || isPaused) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const intervalMs = (slideDuration || 5) * 1000;

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeSlides.length, isPaused, slideDuration, currentIndex]);

  if (activeSlides.length === 0) {
    return null;
  }

  const currentSlide: CarouselSlide = activeSlides[currentIndex] || activeSlides[0];
  const currentProducts = slideProductsMap[currentSlide.id] || [];

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
  };

  const handleCopyCoupon = (e: React.MouseEvent, code?: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!code) return;
    navigator.clipboard.writeText(code);
    notify.success('Kupon Kopyalandı!', `"${code}" kupon kodu panoya kopyalandı.`);
  };

  return (
    <div
      className="smart-hero-carousel-container"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Active Slide Viewport */}
      <div
        className="carousel-slide-viewport"
        style={{
          background: currentSlide.themeGradient || 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)'
        }}
      >
        {/* Left / Right Chevron Arrows */}
        {activeSlides.length > 1 && (
          <>
            <button
              type="button"
              className="carousel-nav-arrow prev"
              onClick={handlePrev}
              title="Önceki Slayt"
            >
              <i className="fa-solid fa-chevron-left" />
            </button>
            <button
              type="button"
              className="carousel-nav-arrow next"
              onClick={handleNext}
              title="Sonraki Slayt"
            >
              <i className="fa-solid fa-chevron-right" />
            </button>
          </>
        )}

        <div className="carousel-slide-inner">
          {/* Left: Clean Typography & CTA */}
          <div className="slide-content-col">
            <h1 className="slide-title">{currentSlide.title}</h1>
            {currentSlide.description && (
              <p className="slide-desc">{currentSlide.description}</p>
            )}

            {/* Coupon Code Inline (If Coupon) */}
            {currentSlide.couponCode && (
              <div className="slide-coupon-copy-card">
                <div className="coupon-code-display">
                  <i className="fa-solid fa-ticket" />
                  <code>{currentSlide.couponCode}</code>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleCopyCoupon(e, currentSlide.couponCode)}
                  className="btn-copy-inline"
                >
                  <i className="fa-solid fa-copy" /> Kopyala
                </button>
              </div>
            )}

            {/* Action Button */}
            <div className="slide-actions-row">
              <Link to={currentSlide.targetUrl || '/products'} className="btn-primary slide-main-btn">
                {currentSlide.buttonText || (currentSlide.type === 'coupon' ? 'Kuponları İncele' : currentSlide.type === 'reward' ? 'Ödül Detayları' : 'Ürünleri Gör')}
                <i className="fa-solid fa-arrow-right" />
              </Link>
            </div>
          </div>

          {/* Right: Visual Area (Coupon Voucher Card OR 3 Selected Products Preview) */}
          <div className="slide-products-col">
            {/* 1. If Coupon type: Show attractive coupon voucher graphic */}
            {currentSlide.type === 'coupon' ? (
              <div className="carousel-coupon-ticket-visual">
                <div className="ticket-visual-top">
                  <div className="ticket-badge-pill">
                    <i className="fa-solid fa-ticket" /> RESMİ İNDİRİM KUPONU
                  </div>
                  <span className="ticket-discount-big">
                    {currentSlide.couponCode ? '100 TL' : 'İNDİRİM'}
                  </span>
                  <span className="ticket-validity-text">Sepette Anında Geçerli İndirim</span>
                </div>
                <div className="ticket-visual-cutout-divider">
                  <span className="notch-left" />
                  <div className="dashed-line" />
                  <span className="notch-right" />
                </div>
                <div className="ticket-visual-bottom">
                  <div className="ticket-code-badge">
                    <code>{currentSlide.couponCode || 'HOSGELDIN100'}</code>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleCopyCoupon(e, currentSlide.couponCode || 'HOSGELDIN100')}
                    className="ticket-copy-btn"
                  >
                    <i className="fa-solid fa-copy" /> Kodu Kopyala
                  </button>
                </div>
              </div>
            ) : currentSlide.type === 'reward' ? (
              /* 2. If Reward type: Show attractive gift reward graphic */
              <div className="carousel-reward-voucher-visual">
                <div className="reward-gift-icon-box">
                  <i className="fa-solid fa-gift" />
                </div>
                <div className="reward-voucher-content">
                  <span className="reward-tag">ÖDÜL PROGRAMI</span>
                  <h3>Alışveriş Yaptıkça Kazan</h3>
                  <p>Her alışverişinizde puan ve özel indirim çekleri birikir!</p>
                  <Link to="/rewards" className="reward-claim-pill">
                    Görevleri İncele <i className="fa-solid fa-arrow-right" />
                  </Link>
                </div>
              </div>
            ) : currentProducts.length > 0 ? (
              /* 3. If Campaign with 3 Products: Show 3 selected products */
              <div className="affected-products-grid">
                <div className="affected-badge-label">
                  <i className="fa-solid fa-boxes-stacked" /> Kampanyalı Ürünler
                </div>
                <div className="affected-cards-list">
                  {currentProducts.slice(0, 3).map((prod) => (
                    <Link
                      key={prod.id}
                      to={generateProductUrl(prod)}
                      className="affected-product-card"
                    >
                      <div className="prod-img-box">
                        <img
                          src={getProductImageUrl(prod.imagePath, baseUrl?.url)}
                          alt={prod.name}
                        />
                      </div>
                      <div className="prod-meta-box">
                        {prod.brand && <span className="prod-brand">{prod.brand}</span>}
                        <span className="prod-name">{prod.name}</span>
                        <strong className="prod-price">{formatCurrency(prod.price)}</strong>
                      </div>
                      <i className="fa-solid fa-chevron-right arrow-icon" />
                    </Link>
                  ))}
                </div>
              </div>
            ) : currentSlide.imageUrl ? (
              <div className="slide-single-image">
                <img src={currentSlide.imageUrl} alt={currentSlide.title} />
              </div>
            ) : (
              <div className="slide-featured-empty-placeholder">
                <div className="empty-icon-circle">
                  <i className="fa-solid fa-bag-shopping" />
                </div>
                <span>Fırsat Ürünlerini Keşfet</span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Pagination Dots */}
        {activeSlides.length > 1 && (
          <div className="carousel-bottom-dots-bar">
            {activeSlides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                className={`carousel-dot-btn ${idx === currentIndex ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setCurrentIndex(idx);
                }}
                title={`${idx + 1}. Slayt`}
              />
            ))}
          </div>
        )}

        {/* Continuous Full-Width Bottom Progress Line */}
        {activeSlides.length > 1 && !isPaused && (
          <div className="carousel-bottom-progress-track">
            <div
              key={currentIndex}
              className="carousel-bottom-progress-fill"
              style={{ animationDuration: `${slideDuration || 5}s` }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
