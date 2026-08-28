import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { userService } from '../../../services/userService';
import { notify } from '../../../utils/notification';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nameSurname: '',
    userName: '',
    email: '',
    password: '',
    passwordConfirm: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.password !== formData.passwordConfirm) {
      notify.warning('Şifre Uyuşmazlığı', 'Girdiğiniz şifreler birbiriyle eşleşmiyor.');
      return;
    }

    if (formData.password.length < 6) {
      notify.warning('Zayıf Şifre', 'Şifreniz en az 6 karakter olmalıdır.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await userService.create(formData);
      if (res.succeeded) {
        notify.success('Kayıt Başarılı!', 'Hesabınız oluşturuldu. Lütfen giriş yapınız.');
        navigate('/login');
      } else {
        notify.error('Kayıt Başarısız', res.message || 'Kayıt işlemi gerçekleştirilemedi.');
      }
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'Bir hata meydana geldi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Kayıt Ol</h2>
          <p>Avantajlı alışveriş için hemen üye olun</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Ad Soyad</label>
            <div className="input-wrapper">
              <i className="fa-solid fa-user input-icon" />
              <input
                type="text"
                name="nameSurname"
                required
                placeholder="Ahmet Yılmaz"
                value={formData.nameSurname}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Kullanıcı Adı</label>
            <div className="input-wrapper">
              <i className="fa-solid fa-at input-icon" />
              <input
                type="text"
                name="userName"
                required
                placeholder="ahmetyilmaz"
                value={formData.userName}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label>E-posta Adresi</label>
            <div className="input-wrapper">
              <i className="fa-solid fa-envelope input-icon" />
              <input
                type="email"
                name="email"
                required
                placeholder="ahmet@mail.com"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Şifre</label>
            <div className="input-wrapper">
              <i className="fa-solid fa-lock input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                required
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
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
            <label>Şifre Tekrarı</label>
            <div className="input-wrapper">
              <i className="fa-solid fa-shield-halved input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="passwordConfirm"
                required
                placeholder="••••••••"
                value={formData.passwordConfirm}
                onChange={handleChange}
              />
            </div>
          </div>

          <button type="submit" disabled={isLoading} className="auth-submit-btn">
            {isLoading ? (
              <span className="btn-loading">
                <i className="fa-solid fa-spinner fa-spin" /> Kayıt Yapılıyor...
              </span>
            ) : (
              'Kayıt Ol'
            )}
          </button>
        </form>

        <div className="auth-footer">
          <span>Zaten bir hesabınız var mı?</span>
          <Link to="/login" className="auth-secondary-link">
            Giriş Yap
          </Link>
        </div>
      </div>
    </div>
  );
};
