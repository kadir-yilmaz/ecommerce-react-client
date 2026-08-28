import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { userService } from '../../../services/userService';
import { notify } from '../../../utils/notification';

export const UpdatePasswordPage: React.FC = () => {
  const { userId, resetToken } = useParams<{ userId: string; resetToken: string }>();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userId || !resetToken) {
      notify.error('Geçersiz Bağlantı', 'Şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş.');
      return;
    }

    if (password !== passwordConfirm) {
      notify.warning('Şifre Uyuşmazlığı', 'Girdiğiniz yeni şifreler birbiriyle eşleşmiyor.');
      return;
    }

    if (password.length < 6) {
      notify.warning('Zayıf Şifre', 'Şifreniz en az 6 karakter olmalıdır.');
      return;
    }

    setIsLoading(true);
    try {
      await userService.updatePassword(userId, resetToken, password, passwordConfirm);
      notify.success('Şifre Güncellendi!', 'Şifreniz başarıyla değiştirildi. Giriş yapabilirsiniz.');
      navigate('/login');
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'Şifre güncellenirken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Yeni Şifre Belirle</h2>
          <p>Lütfen hesabınız için güçlü bir yeni şifre giriniz</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Yeni Şifre</label>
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

          <div className="form-group">
            <label>Yeni Şifre Tekrarı</label>
            <div className="input-wrapper">
              <i className="fa-solid fa-shield-halved input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" disabled={isLoading} className="auth-submit-btn">
            {isLoading ? (
              <span className="btn-loading">
                <i className="fa-solid fa-spinner fa-spin" /> Güncelleniyor...
              </span>
            ) : (
              'Şifreyi Güncelle ve Giriş Yap'
            )}
          </button>

          <div className="auth-footer">
            <Link to="/login" className="auth-secondary-link">
              Giriş Sayfasına Dön
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};
