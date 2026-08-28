import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { ListProduct } from '../../models/product';
import { formatCurrency } from '../../utils/formatters';
import { getProductImageUrl } from '../../utils/imageUtils';
import { generateProductUrl } from '../../utils/slugUtils';
import { useAuthStore } from '../../store/useAuthStore';
import { useBasketStore } from '../../store/useBasketStore';
import { useFavoriteStore } from '../../store/useFavoriteStore';

interface ProductCardProps {
  product: ListProduct;
  baseUrl?: string;
  variant?: 'compact' | 'standard';
  showAddToCart?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  baseUrl,
  variant = 'compact',
  showAddToCart = true
}) => {
  const { isAuthenticated } = useAuthStore();
  const { addToBasket } = useBasketStore();
  const { isFavorite, toggleFavorite } = useFavoriteStore();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [imageError, setImageError] = useState(false);

  const images = React.useMemo(() => {
    if (product.productImageFiles && product.productImageFiles.length > 0) {
      return [...product.productImageFiles].sort((a, b) =>
        a.showcase === b.showcase ? 0 : a.showcase ? -1 : 1
      );
    }
    if (product.imagePath) {
      return [{ path: product.imagePath, showcase: true }];
    }
    return [];
  }, [product.productImageFiles, product.imagePath]);

  const currentPath = images[activeImageIndex]?.path || product.imagePath;

  // Reset image error when path, product or baseUrl changes
  React.useEffect(() => {
    setImageError(false);
  }, [product.id, currentPath, baseUrl]);

  const currentImageSrc = imageError
    ? '/assets/default-product.png'
    : getProductImageUrl(currentPath, baseUrl);

  const favorite = isFavorite(product.id);

  // Horizontal mouse move scrubbing across images
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (images.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;
    const sectionWidth = width / images.length;
    const index = Math.min(Math.floor(x / sectionWidth), images.length - 1);
    if (index >= 0 && index !== activeImageIndex) {
      setActiveImageIndex(index);
    }
  };

  const handleMouseLeave = () => {
    const showcaseIndex = images.findIndex((img) => img.showcase);
    setActiveImageIndex(showcaseIndex !== -1 ? showcaseIndex : 0);
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImageIndex((prev) => (prev + 1) % images.length);
  };

  const renderStars = (rating = 0) => {
    const fullStars = Math.floor(rating);
    const hasHalf = rating % 1 >= 0.5;
    const emptyStars = Math.max(0, 5 - fullStars - (hasHalf ? 1 : 0));

    return (
      <div className="stars">
        {Array.from({ length: fullStars }).map((_, i) => (
          <i key={`full-${i}`} className="fa-solid fa-star" />
        ))}
        {hasHalf && <i className="fa-solid fa-star-half-stroke" />}
        {Array.from({ length: emptyStars }).map((_, i) => (
          <i key={`empty-${i}`} className="fa-regular fa-star" />
        ))}
      </div>
    );
  };

  const originalPrice = product.price * 1.15; // Realistic retail comparison

  return (
    <article className="ty-product-card modern-card">
      <div
        className="ty-card-image"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* En Çok Satan Badge */}
        {product.stock > 50 && (
          <div className="ty-badge-container">
            <div className="circle-badge">
              <span>EN ÇOK</span>
              <span>SATAN</span>
            </div>
          </div>
        )}

        {/* Favorite Button */}
        <button
          type="button"
          className={`ty-fav-btn ${favorite ? 'active' : ''}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(product.id, isAuthenticated);
          }}
          title={favorite ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
        >
          <i className={favorite ? 'fa-solid fa-heart' : 'fa-regular fa-heart'} />
        </button>

        {/* Next / Prev Hover Chevrons */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              className="card-nav-arrow prev"
              onClick={handlePrevImage}
              title="Önceki Görsel"
            >
              <i className="fa-solid fa-chevron-left" />
            </button>
            <button
              type="button"
              className="card-nav-arrow next"
              onClick={handleNextImage}
              title="Sonraki Görsel"
            >
              <i className="fa-solid fa-chevron-right" />
            </button>
          </>
        )}

        {/* Product Image Link */}
        <Link to={generateProductUrl(product)} className="ty-img-link">
          <img
            src={currentImageSrc}
            alt={product.name}
            onError={() => setImageError(true)}
            loading="lazy"
          />
        </Link>

        {/* Slider Dots */}
        {images.length > 1 && (
          <div className="ty-slider-dots">
            {images.map((_, i) => (
              <span
                key={i}
                className={`dot ${i === activeImageIndex ? 'active' : ''}`}
                onMouseEnter={() => setActiveImageIndex(i)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="ty-card-body">
        {/* Campaign Badge */}
        {product.campaigns && product.campaigns.length > 0 ? (
          <div className="ty-campaign-box">
            <div className="campaign-tag">
              <i className="fa-solid fa-bolt" />
              <span>{product.campaigns[0].name}</span>
            </div>
          </div>
        ) : (
          <div className="ty-campaign-box-placeholder" />
        )}

        {/* Title & Brand */}
        <Link to={generateProductUrl(product)} className="ty-title-link">
          <div className="ty-title-wrapper">
            {product.brand && (
              <span className="ty-brand">
                {product.brand} <i className="fa-solid fa-circle-check brand-tick" />
              </span>
            )}
            <span
              className="ty-name"
              style={{
                fontWeight: product.brand ? '400' : '500',
                fontSize: product.brand ? '0.85rem' : '0.95rem'
              }}
            >
              {product.name}
            </span>
          </div>
        </Link>

        {/* Rating Row */}
        {product.reviewCount && product.reviewCount > 0 ? (
          <div className="ty-rating-row">
            <span className="rating-score">{(product.averageRating || 0).toFixed(1)}</span>
            {renderStars(product.averageRating || 0)}
            <span className="rating-text">({product.reviewCount})</span>
          </div>
        ) : (
          <div className="ty-rating-row">
            <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 500 }}>
              Henüz değerlendirilmemiş
            </span>
          </div>
        )}

        {/* Stock Status */}
        <div className={`ty-stock-badge ${product.stock < 20 ? 'stock-low' : 'stock-ok'}`}>
          <i className={`fa-solid ${product.stock < 20 ? 'fa-triangle-exclamation' : 'fa-box-open'}`} />
          <span>{product.stock > 0 ? `Stokta ${product.stock} adet` : 'Stokta yok'}</span>
        </div>

        {/* Footer & Price & Cart Button */}
        <div className={`ty-card-footer ${variant === 'compact' ? 'compact-footer' : ''}`}>
          <div className="ty-price-container">
            <div className="ty-new-price">
              <span className="ty-price-value">{formatCurrency(product.price)}</span>
              <span className="ty-old-price">{formatCurrency(originalPrice)}</span>
            </div>
          </div>

          {showAddToCart && variant !== 'compact' && (
            <button
              type="button"
              className="ty-cart-btn"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                addToBasket(product.id, 1);
              }}
            >
              Sepete Ekle
            </button>
          )}

          {showAddToCart && variant === 'compact' && (
            <button
              type="button"
              className="ty-cart-btn-icon"
              title="Sepete Ekle"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                addToBasket(product.id, 1);
              }}
            >
              <i className="fa-solid fa-cart-plus" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
