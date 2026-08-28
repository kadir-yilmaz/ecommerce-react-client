import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { ListProduct } from '../../../models/product';
import type { Category } from '../../../models/category';
import type { BaseUrl } from '../../../models/baseUrl';
import { productService } from '../../../services/productService';
import { categoryService } from '../../../services/categoryService';
import { fileService } from '../../../services/fileService';
import { ProductCard } from '../../../components/shared/ProductCard';
import { ProductShowcase } from '../../../components/shared/ProductShowcase';
import { generateCategoryUrl } from '../../../utils/slugUtils';
import { HomeSmartCarousel } from '../../../components/home/HomeSmartCarousel';

interface ShowcaseGroup {
  category: Category;
  products: ListProduct[];
}

export const HomePage: React.FC = () => {
  const [baseUrl, setBaseUrl] = useState<BaseUrl | null>(null);
  const [featuredProducts, setFeaturedProducts] = useState<ListProduct[]>([]);
  const [showcaseCategories, setShowcaseCategories] = useState<Category[]>([]);
  const [loadedShowcaseGroups, setLoadedShowcaseGroups] = useState<ShowcaseGroup[]>([]);
  const [loadingIndex, setLoadingIndex] = useState<number>(0);
  const [isLoadingShowcase, setIsLoadingShowcase] = useState<boolean>(false);
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(true);

  // Initial Data Fetching
  useEffect(() => {
    let isMounted = true;

    async function loadInitialData() {
      setIsInitialLoading(true);
      try {
        const [
          baseUrlRes,
          productsRes,
          categoriesRes
        ] = await Promise.all([
          fileService.getBaseStorageUrl().catch(() => ({ url: '' })),
          productService.read(0, 20, undefined, undefined, undefined, true).catch(() => ({ totalProductCount: 0, products: [] })),
          categoryService.getAll().catch(() => ({ categories: [] }))
        ]);

        if (!isMounted) return;

        setBaseUrl(baseUrlRes);

        // Process featured products
        const processedProducts = (productsRes?.products || []).map((p) => ({
          ...p,
          imagePath: p.productImageFiles?.length
            ? p.productImageFiles.find((img) => img.showcase)?.path ?? p.productImageFiles[0].path
            : p.imagePath || ''
        }));
        setFeaturedProducts(processedProducts);

        const validShowcaseCategories = (categoriesRes?.categories || [])
          .filter((c) => c.showOnHomepage)
          .sort((a, b) => (a.homepageOrder || 0) - (b.homepageOrder || 0));
        setShowcaseCategories(validShowcaseCategories);

        setIsInitialLoading(false);
      } catch (error) {
        console.error('Failed to load home page data:', error);
        if (isMounted) setIsInitialLoading(false);
      }
    }

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Progressive Category Showcase Loader
  const loadNextShowcase = useCallback(async () => {
    if (isLoadingShowcase || loadingIndex >= showcaseCategories.length) return;

    const categoryToLoad = showcaseCategories[loadingIndex];
    if (!categoryToLoad) return;

    setIsLoadingShowcase(true);
    try {
      const response = await productService.read(0, 10, categoryToLoad.id);
      const categoryProducts = (response?.products || []).map((p) => ({
        ...p,
        imagePath: p.productImageFiles?.length
          ? p.productImageFiles.find((img) => img.showcase)?.path ?? p.productImageFiles[0].path
          : p.imagePath || ''
      }));

      if (categoryProducts.length > 0) {
        setLoadedShowcaseGroups((prev) => [
          ...prev,
          { category: categoryToLoad, products: categoryProducts }
        ]);
      }
      setLoadingIndex((prev) => prev + 1);
    } catch (err) {
      console.error('Failed to load category showcase:', err);
      setLoadingIndex((prev) => prev + 1);
    } finally {
      setIsLoadingShowcase(false);
    }
  }, [isLoadingShowcase, loadingIndex, showcaseCategories]);

  // Load first showcase immediately once categories are ready
  useEffect(() => {
    if (showcaseCategories.length > 0 && loadedShowcaseGroups.length === 0 && loadingIndex === 0) {
      loadNextShowcase();
    }
  }, [showcaseCategories, loadedShowcaseGroups.length, loadingIndex, loadNextShowcase]);

  // Scroll listener for progressive loading
  useEffect(() => {
    const handleScroll = () => {
      if (isLoadingShowcase || loadingIndex >= showcaseCategories.length) return;

      const scrollBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 700;

      if (scrollBottom) {
        loadNextShowcase();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLoadingShowcase, loadingIndex, showcaseCategories.length, loadNextShowcase]);

  if (isInitialLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ width: '48px', height: '48px', border: '4px dashed var(--secondary-color)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  return (
    <div className="home-page modern-home">
      {/* 0. Smart Interactive Hero Carousel (Campaigns, Coupons, Rewards & Custom Banners) */}
      <HomeSmartCarousel />

      {/* 1. Sizin İçin Seçtiklerimiz (Featured Products) */}
      <section className="featured-products">
        <div className="section-title">
          <div className="title-with-pill">
            <span className="section-pill">ÖNE ÇIKANLAR</span>
            <h2>Sizin İçin Seçtiklerimiz</h2>
          </div>
          <Link to="/products" className="view-all-link">
            Tümünü Gör <i className="fa-solid fa-chevron-right" />
          </Link>
        </div>

        {featuredProducts.length > 0 ? (
          <div className="product-grid">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                baseUrl={baseUrl?.url}
                variant="compact"
                showAddToCart={true}
              />
            ))}
          </div>
        ) : (
          <p className="empty-state">Henüz ürün bulunamadı.</p>
        )}
      </section>

      {/* 2. Progressive Showcase Categories */}
      {loadedShowcaseGroups.map((group) => (
        <ProductShowcase
          key={group.category.id}
          title={group.category.name}
          products={group.products}
          baseUrl={baseUrl?.url}
          viewAllRoute={generateCategoryUrl(group.category)}
        />
      ))}
    </div>
  );
};
