import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import type { ListProduct } from '../../models/product';
import { ProductCard } from './ProductCard';

interface ProductShowcaseProps {
  title: string;
  subtitle?: string;
  products: ListProduct[];
  baseUrl?: string;
  viewAllRoute?: string;
  viewAllParams?: Record<string, string>;
}

export const ProductShowcase: React.FC<ProductShowcaseProps> = ({
  title,
  subtitle,
  products,
  baseUrl,
  viewAllRoute = '/products',
  viewAllParams = {}
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const queryString = new URLSearchParams(viewAllParams).toString();
  const fullViewAllPath = `${viewAllRoute}${queryString ? `?${queryString}` : ''}`;

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 400;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  if (!products || products.length === 0) {
    return null;
  }

  return (
    <section className="featured-products">
      <div className="section-title">
        <div>
          {subtitle && <p>{subtitle}</p>}
          <h2>{title}</h2>
        </div>
        <Link to={fullViewAllPath} className="view-all-link">
          Tüm {title} Ürünlerini Gör <i className="fa-solid fa-chevron-right" />
        </Link>
      </div>

      <div className="slider-container">
        <button
          type="button"
          className="slider-btn prev"
          onClick={() => handleScroll('left')}
          title="Geri"
        >
          <i className="fa-solid fa-chevron-left" />
        </button>

        <div className="product-slider" ref={scrollRef}>
          {products.map((product) => (
            <div key={product.id} className="slider-card-wrapper">
              <ProductCard
                product={product}
                baseUrl={baseUrl}
                variant="compact"
                showAddToCart={true}
              />
            </div>
          ))}

          {/* View All End Card */}
          <Link to={fullViewAllPath} className="view-all-slider-card">
            <div className="view-all-circle">
              <i className="fa-solid fa-arrow-right" />
            </div>
            <span className="view-all-text">Tüm {title} Ürünlerini İncele</span>
          </Link>
        </div>

        <button
          type="button"
          className="slider-btn next"
          onClick={() => handleScroll('right')}
          title="İleri"
        >
          <i className="fa-solid fa-chevron-right" />
        </button>
      </div>
    </section>
  );
};
