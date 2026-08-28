import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="store-footer gamegaraj-style-footer">
      <div className="container-xl">
        {/* Top 3 Columns: Brand on Left, Kurumsal in Center, İletişim on Right */}
        <div className="gg-footer-top">
          {/* Column 1: Brand & Social Icons */}
          <div className="gg-brand-col">
            <h2 className="gg-brand-title">E-COMMERCE</h2>
            <div className="gg-social-row">
              <a href="#facebook" aria-label="Facebook"><i className="fa-brands fa-facebook-f" /></a>
              <a href="#twitter" aria-label="Twitter"><i className="fa-brands fa-x-twitter" /></a>
              <a href="#instagram" aria-label="Instagram"><i className="fa-brands fa-instagram" /></a>
              <a href="#youtube" aria-label="YouTube"><i className="fa-brands fa-youtube" /></a>
            </div>
          </div>

          {/* Column 2: Kurumsal */}
          <div className="gg-links-col">
            <h4 className="gg-col-title">Kurumsal</h4>
            <Link to="/products">Biz Kimiz?</Link>
            <Link to="/campaigns">Kariyer</Link>
            <Link to="/coupons">Gizlilik Politikası</Link>
          </div>

          {/* Column 3: İletişim */}
          <div className="gg-links-col">
            <h4 className="gg-col-title">İletişim</h4>
            <Link to="/orders">İletişim Kanalları</Link>
            <Link to="/my-reviews">Destek / SSS</Link>
            <div className="gg-email-row">
              <i className="fa-solid fa-envelope" />
              <a href="mailto:info@ecommerce.com">info@ecommerce.com</a>
            </div>
          </div>
        </div>

        {/* Thin Horizontal Divider Line */}
        <div className="gg-footer-divider" />

        {/* Bottom Centered Copyright */}
        <div className="gg-footer-bottom">
          <p>© 2026 E-Commerce. Tüm hakları saklıdır.</p>
        </div>
      </div>
    </footer>
  );
};
