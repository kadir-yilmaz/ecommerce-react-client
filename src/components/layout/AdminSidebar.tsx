import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

export const AdminSidebar: React.FC = () => {
  const { userName } = useAuthStore();
  const initial = userName ? userName.charAt(0).toUpperCase() : 'A';

  return (
    <aside className="admin-sidebar modern-admin-sidebar">
      {/* Brand Header */}
      <div className="admin-brand-header">
        <div className="admin-brand-logo">
          <div className="logo-icon-wrap">
            <i className="fa-solid fa-shield-halved" />
          </div>
          <div className="logo-text-group">
            <span className="brand-title">E-Commerce</span>
            <span className="brand-sub">Yönetim Paneli</span>
          </div>
        </div>
      </div>

      {/* Admin User Info Card */}
      <div className="admin-user-info-card">
        <div className="admin-avatar-mini">{initial}</div>
        <div className="admin-meta-mini">
          <strong className="admin-name-mini" title={userName || 'Admin'}>
            {userName || 'Admin'}
          </strong>
          <span className="admin-role-mini">
            <span className="role-dot" /> Süper Yönetici
          </span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="admin-nav-list">
        <span className="admin-nav-section-lbl">ANA MENÜ</span>

        <NavLink
          to="/admin"
          end
          className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="admin-icon-box">
            <i className="fa-solid fa-chart-line" />
          </div>
          <span>Dashboard</span>
        </NavLink>

        <NavLink
          to="/admin/products"
          className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="admin-icon-box">
            <i className="fa-solid fa-box-open" />
          </div>
          <span>Ürün Yönetimi</span>
        </NavLink>

        <NavLink
          to="/admin/orders"
          className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="admin-icon-box">
            <i className="fa-solid fa-cart-flatbed" />
          </div>
          <span>Sipariş Yönetimi</span>
        </NavLink>

        <NavLink
          to="/admin/categories"
          className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="admin-icon-box">
            <i className="fa-solid fa-layer-group" />
          </div>
          <span>Kategori Yönetimi</span>
        </NavLink>

        <span className="admin-nav-section-lbl" style={{ marginTop: '0.8rem' }}>PAZARLAMA & VİTRİN</span>

        <NavLink
          to="/admin/coupons"
          className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="admin-icon-box">
            <i className="fa-solid fa-ticket" />
          </div>
          <span>İndirim Kuponları</span>
        </NavLink>

        <NavLink
          to="/admin/carousel"
          className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="admin-icon-box">
            <i className="fa-solid fa-sliders" />
          </div>
          <span>Carousel Yönetimi</span>
        </NavLink>

        <div className="admin-nav-divider" />

        {/* Mağazaya Dön Link with target="_blank" */}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="admin-nav-item back-to-site"
          title="Mağazayı yeni sekmede aç"
        >
          <div className="admin-icon-box store-icon">
            <i className="fa-solid fa-store" />
          </div>
          <span>Siteye Git</span>
          <i className="fa-solid fa-arrow-up-right-from-square external-icon" />
        </a>
      </nav>
    </aside>
  );
};
