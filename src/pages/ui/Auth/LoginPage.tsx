import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuthStore } from '../../../store/useAuthStore';
import { useBasketStore } from '../../../store/useBasketStore';
import { useFavoriteStore } from '../../../store/useFavoriteStore';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnUrl = searchParams.get('returnUrl') || '/';

  const { login, isLoading } = useAuthStore();
  const { fetchBasket } = useBasketStore();
  const { fetchFavorites } = useFavoriteStore();

  const [userNameOrEmail, setUserNameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userNameOrEmail.trim() || !password.trim()) return;

    const success = await login(userNameOrEmail.trim(), password);
    if (success) {
      await fetchBasket();
      await fetchFavorites();
      navigate(returnUrl);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Giriş Yap</h2>
          <p>E-Commerce dünyasına hoş geldiniz</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Kullanıcı Adı veya E-posta</label>
            <div className="input-wrapper">
              <i className="fa-solid fa-envelope input-icon" />
              <input
                type="text"
                required
                placeholder="ornek@mail.com veya kullaniciadi"
                value={userNameOrEmail}
                onChange={(e) => setUserNameOrEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <div className="label-with-link">
              <label>Şifre</label>
              <Link to="/password-reset" className="forgot-password-link">
                Şifremi Unuttum
              </Link>
            </div>
            <div className="input-wrapper">
              <i className="fa-solid fa-lock input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="toggle-password-btn"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} />
              </button>
            </div>
          </div>

          <button type="submit" disabled={isLoading} className="auth-submit-btn">
            {isLoading ? (
              <span className="btn-loading">
                <i className="fa-solid fa-spinner fa-spin" /> Giriş Yapılıyor...
              </span>
            ) : (
              'Giriş Yap'
            )}
          </button>
        </form>

        <div className="auth-footer">
          <span>Henüz bir hesabınız yok mu?</span>
          <Link to="/register" className="auth-secondary-link">
            Hemen Kayıt Ol
          </Link>
        </div>
      </div>
    </div>
  );
};
