import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { orderService } from '../../services/orderService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { notify } from '../../utils/notification';
import type { ListOrder, SingleOrder } from '../../models/order';

const PAGE_SIZE = 15;

const CARGO_COMPANIES = [
  'Yurtiçi Kargo',
  'Aras Kargo',
  'MNG Kargo',
  'PTT Kargo',
  'Sürat Kargo',
  'Trendyol Express',
  'HepsiJET'
];

export const AdminOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<ListOrder[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Search / Filter
  const [searchTerm, setSearchTerm] = useState('');

  // Ship Modal State
  const [shipTargetOrder, setShipTargetOrder] = useState<ListOrder | null>(null);
  const [shipCargoCompany, setShipCargoCompany] = useState('Yurtiçi Kargo');
  const [shipTrackingNumber, setShipTrackingNumber] = useState('');
  const [isShipping, setIsShipping] = useState(false);

  // Detail Modal State
  const [detailOrder, setDetailOrder] = useState<SingleOrder | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Delete Confirm Modal State
  const [deleteTargetOrder, setDeleteTargetOrder] = useState<ListOrder | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadOrders = useCallback(async (page = 0) => {
    setIsLoading(true);
    try {
      const data = await orderService.getAllOrders(page, PAGE_SIZE);
      setOrders(data.orders || []);
      setTotalCount(data.totalOrderCount || 0);
      setCurrentPage(page);
    } catch {
      notify.error('Hata', 'Siparişler yüklenemedi.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders(0);
  }, [loadOrders]);

  // Client-side search filtering if list is loaded
  const filteredOrders = useMemo(() => {
    if (!searchTerm.trim()) return orders;
    const term = searchTerm.toLowerCase();
    return orders.filter(
      (o) =>
        (o.orderCode || '').toLowerCase().includes(term) ||
        (o.userName || '').toLowerCase().includes(term) ||
        (o.cargoCompany || '').toLowerCase().includes(term) ||
        (o.trackingNumber || '').toLowerCase().includes(term)
    );
  }, [orders, searchTerm]);

  const getStatusText = (status?: number): string => {
    switch (status) {
      case 0: return 'Beklemede';
      case 1: return 'Ödeme Tamamlandı';
      case 2: return 'Başarısız';
      case 3: return 'Hazırlanıyor';
      case 4: return 'Kargoda';
      case 5: return 'Teslim Edildi';
      default: return 'Bilinmiyor';
    }
  };

  const getStatusClass = (status?: number): string => {
    switch (status) {
      case 0: return 'status-pending';
      case 1: return 'status-completed';
      case 2: return 'status-failed';
      case 3: return 'status-processing';
      case 4: return 'status-shipped';
      case 5: return 'status-delivered';
      default: return '';
    }
  };

  const handleUpdateStatus = async (orderId: string, status: number) => {
    try {
      await orderService.updateOrderStatus(orderId, status);
      notify.success('Durum Güncellendi', `Sipariş durumu: ${getStatusText(status)}`);
      await loadOrders(currentPage);
    } catch {
      notify.error('Hata', 'Sipariş durumu güncellenemedi.');
    }
  };

  const handleCompleteOrder = async (orderId: string) => {
    try {
      await orderService.completeOrder(orderId);
      notify.success('Sipariş Tamamlandı', 'Sipariş başarıyla tamamlandı olarak işaretlendi.');
      await loadOrders(currentPage);
    } catch {
      notify.error('Hata', 'Sipariş tamamlanamadı.');
    }
  };

  const handleOpenShipModal = (order: ListOrder) => {
    setShipTargetOrder(order);
    setShipCargoCompany(order.cargoCompany || 'Yurtiçi Kargo');
    setShipTrackingNumber(order.trackingNumber || '');
  };

  const handleConfirmShip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipTargetOrder) return;
    if (!shipCargoCompany || !shipTrackingNumber.trim()) {
      notify.error('Eksik Bilgi', 'Lütfen kargo firması ve takip numarasını giriniz.');
      return;
    }

    setIsShipping(true);
    try {
      await orderService.shipOrder(shipTargetOrder.id, shipCargoCompany, shipTrackingNumber.trim());
      notify.success('Kargoya Verildi', 'Sipariş kargo bilgileri kaydedildi ve müşteriye bildirildi.');
      setShipTargetOrder(null);
      await loadOrders(currentPage);
    } catch {
      notify.error('Hata', 'Kargo işlemi kaydedilemedi.');
    } finally {
      setIsShipping(false);
    }
  };

  const handleShowDetail = async (orderId: string) => {
    setIsLoadingDetail(true);
    try {
      const order = await orderService.getOrderById(orderId);
      setDetailOrder(order);
    } catch {
      notify.error('Hata', 'Sipariş detayları yüklenemedi.');
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetOrder) return;
    setIsDeleting(true);
    try {
      await orderService.deleteOrder(deleteTargetOrder.id);
      notify.success('Sipariş Silindi', 'Sipariş kaydı başarıyla silindi.');
      setDeleteTargetOrder(null);
      await loadOrders(currentPage);
    } catch {
      notify.error('Hata', 'Sipariş silinemedi.');
    } finally {
      setIsDeleting(false);
    }
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE) || 1;

  return (
    <div className="admin-panel-card">
      {/* Header */}
      <div className="panel-card-header">
        <div>
          <h3>Sipariş Yönetimi</h3>
          <p>Müşteri siparişlerini inceleyin, durumlarını güncelleyin ve kargo işlemlerini yürütün ({totalCount} sipariş)</p>
        </div>
      </div>

      {/* Toolbar: Search */}
      <div className="admin-toolbar-row">
        <div className="admin-search-wrapper" style={{ flex: 1 }}>
          <i className="fa-solid fa-magnifying-glass search-icon" />
          <input
            type="text"
            className="admin-search-input"
            placeholder="Sipariş kodu (#12345), müşteri adı veya takip no ile ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              className="admin-search-clear-btn"
              onClick={() => setSearchTerm('')}
              title="Aramayı temizle"
            >
              <i className="fa-solid fa-xmark" />
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
          <div style={{ width: '36px', height: '36px', border: '3px dashed var(--secondary-color, #f27a1a)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="empty-state" style={{ padding: '3rem 1rem', textAlign: 'center' }}>
          <i className="fa-solid fa-receipt" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '1rem' }} />
          <h4 style={{ color: '#1e293b', marginBottom: '6px' }}>Sipariş Kaydı Bulunmuyor</h4>
          <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
            {searchTerm ? 'Arama kriterlerinize uygun sipariş bulunamadı.' : 'Henüz oluşturulmuş bir sipariş bulunmuyor.'}
          </p>
        </div>
      ) : (
        <>
          <div className="admin-table-wrapper">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Sipariş Kodu</th>
                  <th>Müşteri</th>
                  <th>Tarih</th>
                  <th>Toplam Tutar</th>
                  <th>Durum</th>
                  <th style={{ textAlign: 'center' }}>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong style={{ color: '#1e293b', fontFamily: 'monospace', fontSize: '0.95rem' }}>
                        #{order.orderCode}
                      </strong>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <i className="fa-regular fa-user" style={{ color: '#94a3b8' }} />
                        {order.userName || 'Müşteri'}
                      </span>
                    </td>
                    <td>
                      <span style={{ color: '#64748b', fontSize: '0.85rem' }}>
                        {formatDate(order.createdDate)}
                      </span>
                    </td>
                    <td>
                      <strong style={{ color: '#0f172a' }}>{formatCurrency(order.totalPrice)}</strong>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                        <span className={`order-status-badge ${getStatusClass(order.status)}`}>
                          {getStatusText(order.status)}
                        </span>
                        {order.completed && (
                          <span className="order-completed-chip">
                            <i className="fa-solid fa-circle-check" /> Tamamlandı
                          </span>
                        )}
                        {order.cargoCompany && order.trackingNumber && (
                          <span style={{ fontSize: '0.72rem', color: '#0891b2', fontWeight: 600 }}>
                            <i className="fa-solid fa-truck" style={{ marginRight: '4px' }} />
                            {order.cargoCompany} (#{order.trackingNumber})
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div className="admin-action-btn-group" style={{ flexWrap: 'wrap' }}>
                        {/* Siparişi Hazırla */}
                        {(order.status === 0 || order.status === 1) && (
                          <button
                            type="button"
                            className="order-action-btn prepare"
                            title="Siparişi Hazırla"
                            onClick={() => handleUpdateStatus(order.id, 3)}
                          >
                            <i className="fa-solid fa-gears" /> Hazırla
                          </button>
                        )}

                        {/* Kargoya Ver */}
                        {order.status === 3 && (
                          <button
                            type="button"
                            className="order-action-btn ship"
                            title="Kargoya Ver"
                            onClick={() => handleOpenShipModal(order)}
                          >
                            <i className="fa-solid fa-truck-fast" /> Kargola
                          </button>
                        )}

                        {/* Teslim Et */}
                        {order.status === 4 && (
                          <button
                            type="button"
                            className="order-action-btn deliver"
                            title="Teslim Edildi Olarak İşaretle"
                            onClick={() => handleUpdateStatus(order.id, 5)}
                          >
                            <i className="fa-solid fa-check-double" /> Teslim Et
                          </button>
                        )}

                        {/* Tamamla */}
                        {!order.completed && (order.status === 4 || order.status === 5) && (
                          <button
                            type="button"
                            className="order-action-btn complete"
                            title="Tamamlandı Olarak İşaretle"
                            onClick={() => handleCompleteOrder(order.id)}
                          >
                            <i className="fa-solid fa-circle-check" /> Tamamla
                          </button>
                        )}

                        {/* Detay */}
                        <button
                          type="button"
                          className="admin-action-btn edit"
                          title="Sipariş Detayını Gör"
                          onClick={() => handleShowDetail(order.id)}
                        >
                          <i className="fa-solid fa-eye" />
                        </button>

                        {/* Sil */}
                        <button
                          type="button"
                          className="admin-action-btn delete"
                          title="Siparişi Sil"
                          onClick={() => setDeleteTargetOrder(order)}
                        >
                          <i className="fa-solid fa-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="admin-pagination-row">
            <button
              type="button"
              disabled={currentPage <= 0}
              onClick={() => setCurrentPage((prev) => Math.max(0, prev - 1))}
              className="page-btn"
            >
              <i className="fa-solid fa-chevron-left" style={{ marginRight: '4px' }} /> Önceki
            </button>
            <span className="page-indicator">
              Sayfa <strong>{currentPage + 1}</strong> / {totalPages} ({totalCount} toplam sipariş)
            </span>
            <button
              type="button"
              disabled={currentPage + 1 >= totalPages}
              onClick={() => setCurrentPage((prev) => prev + 1)}
              className="page-btn"
            >
              Sonraki <i className="fa-solid fa-chevron-right" style={{ marginLeft: '4px' }} />
            </button>
          </div>
        </>
      )}

      {/* Kargo Modal */}
      {shipTargetOrder && (
        <div className="admin-modal-overlay" onClick={() => setShipTargetOrder(null)}>
          <div className="admin-modal-card confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header" style={{ background: '#ecfeff' }}>
              <h3 style={{ color: '#0891b2' }}>
                <i className="fa-solid fa-truck-fast" style={{ marginRight: '8px' }} />
                Siparişi Kargoya Ver
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setShipTargetOrder(null)}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <form onSubmit={handleConfirmShip}>
              <div className="admin-modal-body">
                <div style={{ background: '#f0fdf4', padding: '10px 14px', borderRadius: '8px', border: '1px solid #bbf7d0', marginBottom: '16px', fontSize: '0.82rem', color: '#166534' }}>
                  <i className="fa-solid fa-circle-info" style={{ marginRight: '6px' }} />
                  <strong>#{shipTargetOrder.orderCode}</strong> siparişi için kargo bilgilerini giriniz. Müşteriye bilgilendirme e-postası iletilecektir.
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">
                    Kargo Firması <span className="req">*</span>
                  </label>
                  <select
                    required
                    className="admin-form-control"
                    value={shipCargoCompany}
                    onChange={(e) => setShipCargoCompany(e.target.value)}
                  >
                    {CARGO_COMPANIES.map((company) => (
                      <option key={company} value={company}>
                        {company}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-form-group">
                  <label className="admin-form-label">
                    Kargo Takip Numarası <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    className="admin-form-control"
                    placeholder="Örn: 1234567890"
                    value={shipTrackingNumber}
                    onChange={(e) => setShipTrackingNumber(e.target.value)}
                  />
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '8px 18px' }}
                  onClick={() => setShipTargetOrder(null)}
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isShipping}
                  className="btn-primary"
                  style={{ background: '#0891b2', borderColor: '#0891b2', padding: '8px 22px' }}
                >
                  {isShipping ? 'Kaydediliyor...' : 'Kargoya Ver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {(detailOrder || isLoadingDetail) && (
        <div className="admin-modal-overlay" onClick={() => setDetailOrder(null)}>
          <div className="admin-modal-card" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>
                <i className="fa-solid fa-receipt" style={{ marginRight: '8px', color: 'var(--secondary-color, #f27a1a)' }} />
                Sipariş Detayı {detailOrder ? `(#${detailOrder.orderCode})` : ''}
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setDetailOrder(null)}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <div className="admin-modal-body">
              {isLoadingDetail ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
                  <div style={{ width: '32px', height: '32px', border: '3px dashed var(--secondary-color, #f27a1a)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                </div>
              ) : detailOrder ? (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', background: '#f8fafc', padding: '14px', borderRadius: '10px', marginBottom: '16px' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Alıcı Adresi</span>
                      <strong style={{ fontSize: '0.9rem', color: '#1e293b' }}>{detailOrder.address || '-'}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Sipariş Tarihi</span>
                      <strong style={{ fontSize: '0.9rem', color: '#1e293b' }}>{formatDate(detailOrder.createdDate)}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Toplam Tutar</span>
                      <strong style={{ fontSize: '1.05rem', color: '#0f172a' }}>{formatCurrency(detailOrder.totalPrice)}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Açıklama / Not</span>
                      <span style={{ fontSize: '0.85rem', color: '#475569' }}>{detailOrder.description || '-'}</span>
                    </div>
                  </div>

                  <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', color: '#1e293b' }}>Sipariş Edilen Ürünler</h4>
                  <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <thead style={{ background: '#f8fafc' }}>
                        <tr>
                          <th style={{ padding: '8px 12px', textAlign: 'left' }}>Ürün</th>
                          <th style={{ padding: '8px 12px', textAlign: 'center' }}>Adet</th>
                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Birim Fiyat</th>
                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Toplam</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detailOrder.basketItems?.map((item: any) => (
                          <tr key={item.id} style={{ borderTop: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '8px 12px', fontWeight: 600, color: '#1e293b' }}>{item.name}</td>
                            <td style={{ padding: '8px 12px', textAlign: 'center' }}>{item.quantity}</td>
                            <td style={{ padding: '8px 12px', textAlign: 'right' }}>{formatCurrency(item.price)}</td>
                            <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700 }}>{formatCurrency(item.price * item.quantity)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '8px 20px' }}
                onClick={() => setDetailOrder(null)}
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetOrder && (
        <div className="admin-modal-overlay" onClick={() => setDeleteTargetOrder(null)}>
          <div className="admin-modal-card confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header" style={{ background: '#fef2f2' }}>
              <h3 style={{ color: '#ef4444' }}>
                <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }} />
                Siparişi Sil
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setDeleteTargetOrder(null)}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <div className="admin-modal-body">
              <p style={{ color: '#334155', fontSize: '0.95rem', margin: '0 0 12px 0' }}>
                <strong>#{deleteTargetOrder.orderCode}</strong> kodlu sipariş kaydını silmek istediğinize emin misiniz?
              </p>
              <p style={{ color: '#64748b', fontSize: '0.85rem', margin: 0 }}>
                Bu işlem geri alınamaz.
              </p>
            </div>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="btn-outline"
                style={{ padding: '8px 18px' }}
                onClick={() => setDeleteTargetOrder(null)}
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={isDeleting}
                className="btn-primary"
                style={{ background: '#ef4444', borderColor: '#ef4444', padding: '8px 22px' }}
                onClick={handleConfirmDelete}
              >
                {isDeleting ? 'Siliniyor...' : 'Evet, Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
