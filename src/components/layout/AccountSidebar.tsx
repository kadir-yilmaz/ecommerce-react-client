import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

export const AccountSidebar: React.FC = () => {
  const navigate = useNavigate();
  const { userName, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const userInitial = (userName && userName.length > 0) ? userName.charAt(0).toUpperCase() : 'U';

  return (
    <aside className="account-sidebar modern-account-sidebar">
      <div className="account-user-card">
        <div className="account-avatar">
          <span>{userInitial}</span>
        </div>
        <div className="account-user-meta">
          <span className="greeting">Hesabım</span>
          <strong className="user-name" title={userName || 'Kullanıcı'}>
            {userName || 'Kullanıcı'}
          </strong>
        </div>
      </div>

      <nav className="account-nav-list">
        <NavLink
          to="/orders"
          className={({ isActive }) => `account-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="nav-icon-box">
            <i className="fa-solid fa-box" />
          </div>
          <span>Siparişlerim</span>
        </NavLink>

        <NavLink
          to="/my-reviews"
          className={({ isActive }) => `account-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="nav-icon-box">
            <i className="fa-solid fa-star" />
          </div>
          <span>Değerlendirmelerim</span>
        </NavLink>

        <NavLink
          to="/addresses"
          className={({ isActive }) => `account-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="nav-icon-box">
            <i className="fa-solid fa-location-dot" />
          </div>
          <span>Adreslerim</span>
        </NavLink>

        <NavLink
          to="/my-coupons"
          className={({ isActive }) => `account-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="nav-icon-box">
            <i className="fa-solid fa-ticket" />
          </div>
          <span>Kuponlarım</span>
        </NavLink>

        <NavLink
          to="/favorites"
          className={({ isActive }) => `account-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="nav-icon-box">
            <i className="fa-solid fa-heart" />
          </div>
          <span>Favorilerim</span>
        </NavLink>

        <NavLink
          to="/profile"
          className={({ isActive }) => `account-nav-item ${isActive ? 'active' : ''}`}
        >
          <div className="nav-icon-box">
            <i className="fa-solid fa-user-gear" />
          </div>
          <span>Profilim & Güvenlik</span>
        </NavLink>

        <div className="account-nav-divider" />

        <button type="button" onClick={handleLogout} className="account-nav-item logout">
          <div className="nav-icon-box">
            <i className="fa-solid fa-right-from-bracket" />
          </div>
          <span>Çıkış Yap</span>
        </button>
      </nav>
    </aside>
  );
};
