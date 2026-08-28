import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useBasketStore } from '../../store/useBasketStore';
import { useFavoriteStore } from '../../store/useFavoriteStore';
import { productService } from '../../services/productService';
import { generateProductUrl, generateCategoryUrl, generateSearchUrl } from '../../utils/slugUtils';
import type { SearchSuggestion } from '../../models/product';

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, userName, hasAdminAccess, logout } = useAuthStore();
  const { itemCount: basketCount } = useBasketStore();
  const { itemCount: favoriteCount } = useFavoriteStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchSuggestions, setSearchSuggestions] = useState<SearchSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (val.trim().length >= 2) {
      searchTimeoutRef.current = setTimeout(async () => {
        try {
          const suggestions = await productService.getSearchSuggestions(val.trim());
          setSearchSuggestions(suggestions || []);
          setShowSuggestions((suggestions || []).length > 0);
        } catch {
          setSearchSuggestions([]);
          setShowSuggestions(false);
        }
      }, 250);
    } else {
      setSearchSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSelectSuggestion = (item: SearchSuggestion) => {
    setSearchQuery(item.text);
    setShowSuggestions(false);
    setSearchSuggestions([]);

    if (item.type === 'Ürün' && item.targetId) {
      navigate(generateProductUrl({ id: item.targetId, name: item.text }));
    } else if (item.type === 'Kategori' && item.targetId) {
      navigate(generateCategoryUrl({ id: item.targetId, name: item.text }));
    } else {
      navigate(generateSearchUrl(item.text));
    }
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (searchQuery.trim()) {
      setShowSuggestions(false);
      setSearchSuggestions([]);
      navigate(generateSearchUrl(searchQuery.trim()));
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  return (
    <header className="ty-header">
      <div className="ty-header-main container-xl">
        {/* Logo */}
        <Link to="/" className="ty-logo">
          e-commerce
        </Link>

        {/* Search Bar */}
        <div className="ty-search">
          <i className="fa-solid fa-magnifying-glass search-icon" onClick={() => handleSearchSubmit()} />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchInput}
            onFocus={() => {
              if (searchSuggestions.length > 0) setShowSuggestions(true);
            }}
            onBlur={() => {
              setTimeout(() => setShowSuggestions(false), 200);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearchSubmit();
            }}
            placeholder="Ürün, kategori veya marka ara"
          />

          {/* Search Suggestions Dropdown */}
          {showSuggestions && searchSuggestions.length > 0 && (
            <div className="ty-search-suggestions">
              {searchSuggestions.map((item, idx) => (
                <div
                  key={idx}
                  className="suggestion-item"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelectSuggestion(item)}
                >
                  <span className="suggestion-text">{item.text}</span>
                  {(item.type === 'Marka' || item.type === 'Kategori' || item.type === 'KategoriCombo') && (
                    <span
                      className={`suggestion-badge ${item.type === 'Marka' ? 'badge-brand' : ''}`}
                    >
                      {item.type === 'Marka' ? 'Marka' : 'Kategori'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* User Actions */}
        <nav className="ty-actions">
          {/* Favorilerim */}
          <Link to="/favorites" className="action-item favorite-item">
            <i className="fa-regular fa-heart" />
            <span>Favorilerim</span>
            {favoriteCount > 0 && <div className="badge">{favoriteCount}</div>}
          </Link>

          {/* Sepetim */}
          <Link to="/basket" className="action-item basket-item">
            <i className="fa-solid fa-cart-shopping" />
            <span>Sepetim</span>
            {basketCount > 0 && <div className="badge">{basketCount}</div>}
          </Link>

          {/* Auth: Login / Dropdown (En Sağda) */}
          {!isAuthenticated ? (
            <Link to="/login" className="action-item login-link">
              <i className="fa-regular fa-user" />
              <span>Giriş Yap</span>
            </Link>
          ) : (
            <div className="ty-user-dropdown">
              <div className="action-item user-btn">
                <i className="fa-regular fa-user" />
                <span className="user-name">Hesabım</span>
              </div>
              {/* Dropdown Menu */}
              <div className="dropdown-content">
                <div className="user-info">{userName || 'Kullanıcı'}</div>
                <Link to="/orders">
                  <i className="fa-solid fa-box" /> Siparişlerim
                </Link>
                <Link to="/my-reviews">
                  <i className="fa-solid fa-star" /> Değerlendirmelerim
                </Link>
                <Link to="/addresses">
                  <i className="fa-solid fa-location-dot" /> Adreslerim
                </Link>
                <Link to="/profile">
                  <i className="fa-solid fa-user" /> Profilim
                </Link>
                <Link to="/my-coupons">
                  <i className="fa-solid fa-ticket" /> Kuponlarım
                </Link>
                {hasAdminAccess && (
                  <>
                    <div className="dropdown-divider" />
                    <Link to="/admin" className="admin-link">
                      <i className="fa-solid fa-lock" /> Yönetim Paneli
                    </Link>
                  </>
                )}
                <div className="dropdown-divider" />
                <button type="button" onClick={handleLogout} className="logout-btn">
                  <i className="fa-solid fa-right-from-bracket" /> Çıkış Yap
                </button>
              </div>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};
