import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { campaignService } from '../../../services/campaignService';
import { productService } from '../../../services/productService';
import { fileService } from '../../../services/fileService';
import { getProductImageUrl } from '../../../utils/imageUtils';
import { formatCurrency } from '../../../utils/formatters';
import { notify } from '../../../utils/notification';
import type { Campaign } from '../../../models/campaign';
import type { BaseUrl } from '../../../models/baseUrl';

export const CampaignsPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [baseUrl, setBaseUrl] = useState<BaseUrl | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    Promise.all([
      campaignService.getActive().catch(() => []),
      fileService.getBaseStorageUrl().catch(() => ({ url: '' }))
    ])
      .then(async ([activeCampaigns, baseStorageUrl]) => {
        if (!isMounted) return;
        setBaseUrl(baseStorageUrl);

        // Populate preview product images if missing
        const populated = await Promise.all(
          (activeCampaigns || []).map(async (c: Campaign) => {
            if (c.productId && !c.product) {
              const firstId = c.productId.split(',')[0].trim();
              try {
                const prod = await productService.readById(firstId);
                const prodImages = await productService.readImages(firstId).catch(() => []);
                const showcaseImg = prodImages.find((img) => img.showcase) || prodImages[0];
                return {
                  ...c,
                  product: {
                    ...prod,
                    imagePath: showcaseImg?.path || prod.imagePath || ''
                  }
                };
              } catch {
                return c;
              }
            }
            return c;
          })
        );

        if (isMounted) {
          setCampaigns(populated);
        }
      })
      .catch(() => {
        notify.error('Hata', 'Kampanyalar yüklenemedi.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const selectedCampaign = id ? campaigns.find((c) => c.id === id) : null;

  return (
    <div className="marketing-page-container">
      <div className="marketing-page-header">
        <span className="badge-tag campaign-tag-badge">KAMPANYALAR</span>
        <h1>Sana Özel Fırsatlar</h1>
        <p>Alışverişinizi daha keyifli hale getiren indirim ve kampanyalarımızı keşfedin.</p>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
          <div style={{ width: '40px', height: '40px', border: '4px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : campaigns.length === 0 ? (
        <div className="empty-state" style={{ margin: '3rem auto', maxWidth: '540px' }}>
          <i className="fa-solid fa-bullhorn" style={{ fontSize: '42px', color: '#cbd5e1', marginBottom: '14px' }} />
          <h3>Aktif Kampanya Bulunmuyor</h3>
          <p>Şu an yayında olan aktif bir kampanya bulunmuyor. Yeni fırsatlar için takipte kalın!</p>
          <Link to="/products" className="btn-primary" style={{ display: 'inline-block', marginTop: '1.2rem', textDecoration: 'none' }}>
            Tüm Ürünleri İncele
          </Link>
        </div>
      ) : (
        <>
          {selectedCampaign && (
            <div className="selected-campaign-banner">
              <div className="banner-badge">Seçili Kampanya</div>
              <h2>{selectedCampaign.name}</h2>
              <p>{selectedCampaign.description}</p>
            </div>
          )}

          <div className="campaigns-cards-grid">
            {campaigns.map((camp, idx) => (
              <div
                key={camp.id}
                className={`colored-campaign-card color-variant-${idx % 3} ${camp.product ? 'has-product' : ''} ${id === camp.id ? 'highlighted' : ''}`}
              >
                <div className="card-left">
                  <div className="card-icon">
                    <i className="fa-solid fa-tags" />
                  </div>
                  <div className="card-content">
                    <h2>{camp.name}</h2>
                    <p>{camp.description}</p>
                    <Link to="/products" className="cta-text">
                      Ürünleri Gör <i className="fa-solid fa-arrow-right" />
                    </Link>
                  </div>
                </div>

                {camp.product && (
                  <div className="card-product-preview">
                    <div className="preview-img-wrapper">
                      <img
                        src={getProductImageUrl(camp.product.imagePath, baseUrl?.url)}
                        alt={camp.product.name}
                        className="preview-img"
                      />
                    </div>
                    <div className="preview-info">
                      {camp.product.brand && <span className="preview-brand">{camp.product.brand}</span>}
                      <span className="preview-price">{formatCurrency(camp.product.price)}</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: '3rem' }}>
            <Link
              to="/products"
              className="btn-primary"
              style={{ display: 'inline-block', padding: '12px 32px', width: 'auto', textDecoration: 'none', borderRadius: '30px' }}
            >
              Alışverişe Başla
            </Link>
          </div>
        </>
      )}
    </div>
  );
};
