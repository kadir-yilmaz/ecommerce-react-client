import React, { useState, useEffect } from 'react';
import { userService } from '../../../services/userService';
import { useAuthStore } from '../../../store/useAuthStore';
import { notify } from '../../../utils/notification';
import type { UserProfile } from '../../../models/user';

export const ProfilePage: React.FC = () => {
  const { userId, checkAuth } = useAuthStore();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Profile Edit Form State
  const [nameSurname, setNameSurname] = useState('');
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Password Change State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const loadProfile = async () => {
    setIsLoading(true);
    try {
      const data = await userService.getUserProfile();
      if (data) {
        setProfile(data);
        setNameSurname(data.nameSurname || '');
        setUserName(data.userName || '');
        setEmail(data.email || '');
      }
    } catch {
      notify.error('Profil Yüklenemedi', 'Kullanıcı bilgileri alınırken hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim() || !email.trim()) return;

    setIsUpdatingProfile(true);
    try {
      await userService.updateUserProfile(userName.trim(), email.trim(), nameSurname.trim());
      notify.success('Profil Güncellendi', 'Kullanıcı bilgileriniz başarıyla kaydedildi.');
      checkAuth();
      await loadProfile();
    } catch (err: any) {
      notify.error('Güncelleme Başarısız', err?.response?.data?.message || 'Profil güncellenemedi.');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    if (newPassword !== newPasswordConfirm) {
      notify.warning('Şifre Uyuşmazlığı', 'Yeni şifreler birbiriyle eşleşmiyor.');
      return;
    }

    if (newPassword.length < 6) {
      notify.warning('Zayıf Şifre', 'Yeni şifre en az 6 karakter olmalıdır.');
      return;
    }

    setIsChangingPassword(true);
    try {
      await userService.changePassword(userId, oldPassword, newPassword, newPasswordConfirm);
      notify.success('Şifre Değiştirildi', 'Giriş şifreniz başarıyla güncellendi.');
      setOldPassword('');
      setNewPassword('');
      setNewPasswordConfirm('');
    } catch (err: any) {
      notify.error('Şifre Değiştirilemedi', err?.response?.data?.message || 'Mevcut şifreniz hatalı olabilir.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSendEmailConfirmation = async () => {
    try {
      await userService.sendEmailConfirmation();
      notify.success('Doğrulama Gönderildi', 'E-posta adresinize doğrulama bağlantısı iletildi.');
    } catch {
      notify.error('Hata', 'Doğrulama e-postası gönderilemedi.');
    }
  };

  if (isLoading) {
    return (
      <div className="account-card" style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
        <div style={{ width: '40px', height: '40px', border: '4px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  return (
    <div className="profile-page-sections">
      {/* 1. Profile Info Card */}
      <div className="account-card">
        <div className="account-card-header">
          <div>
            <h3>Kişisel Bilgilerim</h3>
            <p>Hesap bilgilerinizi ve e-posta adresinizi yönetin</p>
          </div>
          {profile && (
            <div className={`email-badge ${profile.emailConfirmed ? 'confirmed' : 'unconfirmed'}`}>
              <i className={`fa-solid ${profile.emailConfirmed ? 'fa-circle-check' : 'fa-triangle-exclamation'}`} />
              <span>{profile.emailConfirmed ? 'E-posta Doğrulandı' : 'E-posta Doğrulanmadı'}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleUpdateProfile} className="account-form-grid">
          <div className="form-group">
            <label>Ad Soyad</label>
            <input
              type="text"
              required
              value={nameSurname}
              onChange={(e) => setNameSurname(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Kullanıcı Adı</label>
            <input
              type="text"
              required
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
            />
          </div>

          <div className="form-group full-width">
            <label>E-posta Adresi</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="email"
                required
                style={{ flex: 1 }}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {profile && !profile.emailConfirmed && (
                <button
                  type="button"
                  onClick={handleSendEmailConfirmation}
                  className="btn-outline"
                >
                  Doğrula
                </button>
              )}
            </div>
          </div>

          <div className="form-actions full-width">
            <button type="submit" disabled={isUpdatingProfile} className="btn-primary">
              {isUpdatingProfile ? 'Kaydediliyor...' : 'Bilgileri Güncelle'}
            </button>
          </div>
        </form>
      </div>

      {/* 2. Password Change Card */}
      <div className="account-card">
        <div className="account-card-header">
          <div>
            <h3>Şifre Değiştir</h3>
            <p>Hesabınızın güvenliği için düzenli olarak şifrenizi yenileyin</p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="account-form-grid">
          <div className="form-group full-width">
            <label>Mevcut Şifre</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Yeni Şifre</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Yeni Şifre Tekrarı</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={newPasswordConfirm}
              onChange={(e) => setNewPasswordConfirm(e.target.value)}
            />
          </div>

          <div className="form-actions full-width">
            <button type="submit" disabled={isChangingPassword} className="btn-primary">
              {isChangingPassword ? 'Şifre Güncelleniyor...' : 'Şifreyi Değiştir'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
