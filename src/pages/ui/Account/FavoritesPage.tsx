import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useFavoriteStore } from '../../../store/useFavoriteStore';
import { productService } from '../../../services/productService';
import { fileService } from '../../../services/fileService';
import { ProductCard } from '../../../components/shared/ProductCard';
import type { ListProduct } from '../../../models/product';
import type { BaseUrl } from '../../../models/baseUrl';

export const FavoritesPage: React.FC = () => {
  const { items: favoriteItems, fetchFavorites } = useFavoriteStore();
  const [products, setProducts] = useState<ListProduct[]>([]);
  const [baseUrl, setBaseUrl] = useState<BaseUrl | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchFavorites();
    fileService.getBaseStorageUrl().then(setBaseUrl).catch(() => {});
  }, [fetchFavorites]);

  useEffect(() => {
    let isMounted = true;

    async function loadFavoriteProducts() {
      if (!favoriteItems || favoriteItems.length === 0) {
        setProducts([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const productIds = favoriteItems.map((f) => f.productId).join(',');
        const response = await productService.read(0, 50, undefined, undefined, undefined, undefined, undefined, productIds);
        
        if (!isMounted) return;

        const processed = (response?.products || []).map((p) => ({
          ...p,
          imagePath: p.productImageFiles?.length
            ? p.productImageFiles.find((img) => img.showcase)?.path ?? p.productImageFiles[0].path
            : p.imagePath || ''
        }));
        setProducts(processed);
      } catch (err) {
        console.error('Error fetching favorite products:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadFavoriteProducts();

    return () => {
      isMounted = false;
    };
  }, [favoriteItems]);

  return (
    <div className="account-card">
      <div className="account-card-header">
        <div>
          <h3>Favorilerim</h3>
          <p>Kaydettiğiniz ve takip ettiğiniz ürünler ({favoriteItems.length} ürün)</p>
        </div>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
          <div style={{ width: '36px', height: '36px', border: '3px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <i className="fa-regular fa-heart" style={{ fontSize: '36px', color: '#cbd5e1', marginBottom: '12px' }} />
          <p>Henüz favorilerinize bir ürün eklemediniz.</p>
          <Link to="/products" className="btn-primary" style={{ display: 'inline-block', marginTop: '12px', textDecoration: 'none' }}>
            Alışverişe Başla
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              baseUrl={baseUrl?.url}
              variant="compact"
              showAddToCart={true}
            />
          ))}
        </div>
      )}
    </div>
  );
};
