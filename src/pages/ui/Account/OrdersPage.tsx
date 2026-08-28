import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderService } from '../../../services/orderService';
import { formatCurrency, formatDate } from '../../../utils/formatters';
import { getProductImageUrl } from '../../../utils/imageUtils';
import { generateProductUrl } from '../../../utils/slugUtils';
import { notify } from '../../../utils/notification';
import type { ListOrder, SingleOrder } from '../../../models/order';

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<ListOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Detail Modal State
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderDetails, setOrderDetails] = useState<SingleOrder | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const loadOrders = async () => {
    setIsLoading(true);
    try {
      const data = await orderService.getOrdersByUser(0, 50);
      setOrders(data.orders || []);
    } catch {
      notify.error('Hata', 'Siparişler yüklenemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleOpenDetails = async (orderId: string) => {
    setSelectedOrderId(orderId);
    setIsLoadingDetails(true);
    try {
      const details = await orderService.getOrderById(orderId);
      setOrderDetails(details);
    } catch {
      notify.error('Hata', 'Sipariş detayları alınamadı.');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const getStatusBadge = (status: number, completed: boolean) => {
    if (completed) {
      return <span className="order-status-badge completed">Tamamlandı</span>;
    }
    switch (status) {
      case 0:
        return <span className="order-status-badge pending">Sipariş Alındı</span>;
      case 1:
        return <span className="order-status-badge preparing">Hazırlanıyor</span>;
      case 2:
        return <span className="order-status-badge shipped">Kargoya Verildi</span>;
      case 3:
        return <span className="order-status-badge delivered">Teslim Edildi</span>;
      case 4:
        return <span className="order-status-badge cancelled">İptal Edildi</span>;
      default:
        return <span className="order-status-badge pending">İşleniyor</span>;
    }
  };

  return (
    <div className="account-card">
      <div className="account-card-header">
        <div>
          <h3>Siparişlerim</h3>
          <p>Tüm geçmiş ve aktif siparişlerinizi görüntüleyin ({orders.length} sipariş)</p>
        </div>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
          <div style={{ width: '36px', height: '36px', border: '3px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <i className="fa-solid fa-box-open" style={{ fontSize: '36px', color: '#cbd5e1', marginBottom: '12px' }} />
          <p>Henüz verilmiş bir siparişiniz bulunmuyor.</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div key={order.id} className="order-card" onClick={() => handleOpenDetails(order.id)}>
              <div className="order-card-header">
                <div>
                  <span className="order-code">Sipariş No: #{order.orderCode}</span>
                  <span className="order-date">{formatDate(order.createdDate)}</span>
                </div>
                <div className="order-status-wrapper">
                  {getStatusBadge(order.status, order.completed)}
                </div>
              </div>

              <div className="order-card-body">
                {order.cargoCompany && (
                  <div className="order-cargo-info">
                    <i className="fa-solid fa-truck-fast" />
                    <span>{order.cargoCompany}</span>
                    {order.trackingNumber && <strong>(Takip No: {order.trackingNumber})</strong>}
                  </div>
                )}
                <div className="order-price-info">
                  <span className="price-label">Toplam Tutar:</span>
                  <strong className="price-amount">{formatCurrency(order.totalPrice)}</strong>
                </div>
              </div>

              <div className="order-card-footer">
                <button type="button" className="btn-link">
                  Sipariş Detaylarını Gör <i className="fa-solid fa-chevron-right" style={{ marginLeft: '4px' }} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrderId && (
        <div className="modal-overlay" onClick={() => setSelectedOrderId(null)}>
          <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h4>Sipariş Detayı #{orderDetails?.orderCode || ''}</h4>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedOrderId(null)}>
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            {isLoadingDetails ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
                <div style={{ width: '32px', height: '32px', border: '3px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
              </div>
            ) : orderDetails ? (
              <div className="order-detail-content">
                <div className="order-summary-boxes">
                  <div className="summary-box">
                    <span className="box-title">Sipariş Tarihi</span>
                    <strong className="box-value">{formatDate(orderDetails.createdDate)}</strong>
                  </div>
                  <div className="summary-box">
                    <span className="box-title">Durum</span>
                    <div style={{ marginTop: '4px' }}>
                      {getStatusBadge(orderDetails.status, orderDetails.completed)}
                    </div>
                  </div>
                  <div className="summary-box">
                    <span className="box-title">Toplam Tutar</span>
                    <strong className="box-value highlight">{formatCurrency(orderDetails.totalPrice)}</strong>
                  </div>
                </div>

                {orderDetails.address && (
                  <div className="order-address-box">
                    <h5><i className="fa-solid fa-location-dot" /> Teslimat Adresi</h5>
                    <p>{orderDetails.address}</p>
                  </div>
                )}

                {/* Ordered Items List */}
                <h5 style={{ margin: '1.2rem 0 0.6rem', color: '#1e293b' }}>Sipariş Edilen Ürünler</h5>
                <div className="order-items-list">
                  {(orderDetails.basketItems || []).map((item, idx) => (
                    <div key={idx} className="order-item-row">
                      <img
                        src={getProductImageUrl(item.imagePath)}
                        alt={item.name}
                        className="order-item-img"
                      />
                      <div className="order-item-meta">
                        {item.productId || item.id ? (
                          <Link
                            to={generateProductUrl({ id: (item.productId || item.id)!, name: item.name })}
                            className="item-name"
                            style={{ color: '#0f172a', textDecoration: 'none', fontWeight: 600 }}
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <strong className="item-name">{item.name}</strong>
                        )}
                        <span className="item-quantity">Adet: {item.quantity}</span>
                      </div>
                      <div className="order-item-price">
                        <strong>{formatCurrency(item.price * item.quantity)}</strong>
                        <span className="unit-price">({formatCurrency(item.price)} / adet)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
