import React from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { parseSlug } from '../../../utils/slugUtils';
import { ProductDetailPage } from '../ProductDetail/ProductDetailPage';
import { ProductsPage } from '../Products/ProductsPage';

export const SlugResolverPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();

  if (!slug) {
    return <Navigate to="/" replace />;
  }

  const parsed = parseSlug(slug);

  if (parsed.type === 'product') {
    return <ProductDetailPage productId={parsed.id} />;
  }

  if (parsed.type === 'category') {
    return <ProductsPage categoryIdFromSlug={parsed.id} />;
  }

  // If slug doesn't match product (-p-) or category (-c-) format, redirect to home
  return <Navigate to="/" replace />;
};
