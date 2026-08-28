import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Header } from './Header';
import { CategoryNav } from './CategoryNav';
import { Footer } from './Footer';

export const MainLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [orderModalCode, setOrderModalCode] = useState<string | null>(null);

  useEffect(() => {
    if (location.state?.orderSuccessCode) {
      setOrderModalCode(location.state.orderSuccessCode);
      // Clean up location state so reload doesn't re-trigger it
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleCloseModal = () => {
    setOrderModalCode(null);
  };

  const handleGoToOrders = () => {
    setOrderModalCode(null);
    navigate('/orders');
  };

  return (
    <div className="store-shell">
      <Header />
      <CategoryNav />
      <main className="store-content container-xl">
        <Outlet />
      </main>
      <Footer />

      {/* Order Success Popup Modal */}
      {orderModalCode && (
        <div className="order-success-modal-overlay" onClick={handleCloseModal}>
          <div className="order-success-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close-btn"
              onClick={handleCloseModal}
              title="Kapat"
            >
              <i className="fa-solid fa-xmark" />
            </button>

            <div className="success-icon-circle">
              <i className="fa-solid fa-check" />
            </div>

            <h2>Siparişiniz Başarıyla Oluşturuldu!</h2>
            <p className="order-code-banner">
              Sipariş Numaranız: <strong>#{orderModalCode}</strong>
            </p>
            <p className="success-description">
              Siparişinizin onay e-postası ve kargo takip bilgileri kayıtlı e-posta adresinize iletilecektir.
            </p>

            <div className="success-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={handleGoToOrders}
              >
                <i className="fa-solid fa-box" style={{ marginRight: '6px' }} />
                Siparişlerime Git
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={handleCloseModal}
              >
                Alışverişe Devam Et
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
