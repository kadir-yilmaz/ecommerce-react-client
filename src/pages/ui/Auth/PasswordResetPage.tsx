import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { userService } from '../../../services/userService';
import { notify } from '../../../utils/notification';

export const PasswordResetPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    try {
      await userService.passwordReset(email.trim());
      setIsSubmitted(true);
      notify.success('Bağlantı Gönderildi', 'Şifre sıfırlama talimatları e-posta adresinize gönderildi.');
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'Şifre sıfırlama talebi gönderilemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Şifremi Unuttum</h2>
          <p>Kayıtlı e-posta adresinizi girerek şifrenizi yenileyebilirsiniz</p>
        </div>

        {isSubmitted ? (
          <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#ecfdf5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', fontSize: '28px' }}>
              <i className="fa-solid fa-check" />
            </div>
            <h3 style={{ fontSize: '1.1rem', color: '#1e293b', marginBottom: '8px' }}>E-posta Gönderildi</h3>
            <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.5, marginBottom: '1.5rem' }}>
              <strong>{email}</strong> adresine şifre sıfırlama bağlantısı ilettik. Lütfen gelen kutunuzu ve spam klasörünüzü kontrol ediniz.
            </p>
            <Link to="/login" className="auth-submit-btn" style={{ display: 'inline-block', textAlign: 'center', textDecoration: 'none' }}>
              Giriş Sayfasına Dön
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label>E-posta Adresi</label>
              <div className="input-wrapper">
                <i className="fa-solid fa-envelope input-icon" />
                <input
                  type="email"
                  required
                  placeholder="ornek@mail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" disabled={isLoading} className="auth-submit-btn">
              {isLoading ? (
                <span className="btn-loading">
                  <i className="fa-solid fa-spinner fa-spin" /> Gönderiliyor...
                </span>
              ) : (
                'Şifre Sıfırlama Bağlantısı Gönder'
              )}
            </button>

            <div className="auth-footer">
              <Link to="/login" className="auth-secondary-link">
                <i className="fa-solid fa-arrow-left" style={{ marginRight: '6px' }} />
                Giriş Sayfasına Dön
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
