import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useAuthStore } from './store/useAuthStore';
import { useBasketStore } from './store/useBasketStore';
import { useFavoriteStore } from './store/useFavoriteStore';
import { signalRService } from './services/signalRService';
import { notify } from './utils/notification';

// Layouts & Guards
import { MainLayout } from './components/layout/MainLayout';
import { AccountLayout } from './components/layout/AccountLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { AuthGuard } from './routes/guards/AuthGuard';
import { AdminGuard } from './routes/guards/AdminGuard';

// UI Pages
import { HomePage } from './pages/ui/Home/HomePage';
import { ProductsPage } from './pages/ui/Products/ProductsPage';
import { ProductDetailPage } from './pages/ui/ProductDetail/ProductDetailPage';
import { BasketPage } from './pages/ui/Basket/BasketPage';
import { CheckoutPage } from './pages/ui/Checkout/CheckoutPage';

// Auth Pages
import { LoginPage } from './pages/ui/Auth/LoginPage';
import { RegisterPage } from './pages/ui/Auth/RegisterPage';
import { PasswordResetPage } from './pages/ui/Auth/PasswordResetPage';
import { UpdatePasswordPage } from './pages/ui/Auth/UpdatePasswordPage';

// Account Pages
import { ProfilePage } from './pages/ui/Account/ProfilePage';
import { AddressesPage } from './pages/ui/Account/AddressesPage';
import { FavoritesPage } from './pages/ui/Account/FavoritesPage';
import { OrdersPage } from './pages/ui/Account/OrdersPage';
import { MyReviewsPage } from './pages/ui/Account/MyReviewsPage';
import { MyCouponsPage } from './pages/ui/Account/MyCouponsPage';

// Discovery / Marketing Pages
import { CampaignsPage } from './pages/ui/Campaigns/CampaignsPage';
import { CouponsPage } from './pages/ui/Coupons/CouponsPage';
import { RewardsPage } from './pages/ui/Rewards/RewardsPage';

import { SlugResolverPage } from './pages/ui/SlugResolver/SlugResolverPage';

// Admin Pages
import { DashboardPage } from './pages/admin/DashboardPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminProductCreatePage } from './pages/admin/AdminProductCreatePage';
import { AdminProductEditPage } from './pages/admin/AdminProductEditPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminCouponsPage } from './pages/admin/AdminCouponsPage';
import { AdminCarouselPage } from './pages/admin/AdminCarouselPage';

export const App: React.FC = () => {
  const { checkAuth, isAuthenticated } = useAuthStore();
  const { fetchBasket } = useBasketStore();
  const { fetchFavorites } = useFavoriteStore();

  useEffect(() => {
    checkAuth();
    fetchBasket();
  }, [checkAuth, fetchBasket]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchFavorites();
    }
  }, [isAuthenticated, fetchFavorites]);

  // SignalR Real-time Hub Notifications
  useEffect(() => {
    signalRService.on('/products-hub', 'receiveProductAddedMessage', (msg: string) => {
      notify.info('Yeni Ürün', msg || 'Katalogda yeni bir ürün yayınlandı!');
    });

    signalRService.on('/orders-hub', 'receiveOrderCreatedMessage', (msg: string) => {
      notify.success('Sipariş Bildirimi', msg || 'Yeni bir sipariş oluşturuldu.');
    });

    signalRService.on('/coupons-hub', 'receiveCouponAssignedMessage', (msg: string) => {
      notify.success('Yeni Kupon!', msg || 'Hesabınıza özel bir indirim kuponu tanımlandı.');
    });
  }, []);

  return (
    <BrowserRouter>
      <Toaster position="bottom-right" closeButton />
      <Routes>
        {/* Main Storefront Routes */}
        <Route path="/" element={<MainLayout />}>
          <Route index element={<HomePage />} />
          
          {/* Catalog & Cart Routes */}
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/:pageNo" element={<ProductsPage />} />
          <Route path="products/detail/:id" element={<ProductDetailPage />} />
          <Route path="ara" element={<ProductsPage />} />
          <Route path="basket" element={<BasketPage />} />

          {/* Dynamic Slug Routing for Products (-p-) & Categories (-c-) */}
          <Route path=":slug" element={<SlugResolverPage />} />

          {/* Public Marketing */}
          <Route path="campaigns" element={<CampaignsPage />} />
          <Route path="campaigns/:id" element={<CampaignsPage />} />
          <Route path="coupons" element={<CouponsPage />} />
          <Route path="rewards" element={<RewardsPage />} />

          {/* Auth Routes */}
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="password-reset" element={<PasswordResetPage />} />
          <Route path="update-password/:userId/:resetToken" element={<UpdatePasswordPage />} />

          {/* Protected User Account Routes */}
          <Route element={<AuthGuard />}>
            <Route path="checkout" element={<CheckoutPage />} />
            <Route element={<AccountLayout />}>
              <Route path="orders" element={<OrdersPage />} />
              <Route path="my-reviews" element={<MyReviewsPage />} />
              <Route path="addresses" element={<AddressesPage />} />
              <Route path="my-coupons" element={<MyCouponsPage />} />
              <Route path="favorites" element={<FavoritesPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>
        </Route>

        {/* Protected Admin Routes */}
        <Route path="/admin" element={<AdminGuard />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/create" element={<AdminProductCreatePage />} />
            <Route path="products/edit/:id" element={<AdminProductEditPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="carousel" element={<AdminCarouselPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
