import React, { useState, useEffect } from 'react';
import { orderService } from '../../services/orderService';
import { productService } from '../../services/productService';
import { formatCurrency, formatDate } from '../../utils/formatters';
import type { ListOrder } from '../../models/order';

export const DashboardPage: React.FC = () => {
  const [orders, setOrders] = useState<ListOrder[]>([]);
  const [totalOrdersCount, setTotalOrdersCount] = useState(0);
  const [totalProductsCount, setTotalProductsCount] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      orderService.getOrdersByUser(0, 10).catch(() => ({ totalOrderCount: 0, orders: [] })),
      productService.read(0, 1).catch(() => ({ totalProductCount: 0, products: [] }))
    ])
      .then(([ordersRes, prodRes]) => {
        setOrders(ordersRes.orders || []);
        setTotalOrdersCount(ordersRes.totalOrderCount || 0);
        setTotalProductsCount(prodRes.totalProductCount || 0);

        const rev = (ordersRes.orders || []).reduce((sum, o) => sum + (o.totalPrice || 0), 0);
        setTotalRevenue(rev);
      })
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="admin-dashboard-page">
      {/* Metric Cards Grid */}
      <div className="admin-metrics-grid">
        <div className="metric-card">
          <div className="metric-icon blue">
            <i className="fa-solid fa-cart-shopping" />
          </div>
          <div className="metric-data">
            <span className="lbl">Toplam Sipariş</span>
            <strong className="val">{totalOrdersCount}</strong>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon green">
            <i className="fa-solid fa-turkish-lira-sign" />
          </div>
          <div className="metric-data">
            <span className="lbl">Toplam Ciro</span>
            <strong className="val">{formatCurrency(totalRevenue)}</strong>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon orange">
            <i className="fa-solid fa-box-open" />
          </div>
          <div className="metric-data">
            <span className="lbl">Katalog Ürün Sayısı</span>
            <strong className="val">{totalProductsCount}</strong>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon purple">
            <i className="fa-solid fa-users" />
          </div>
          <div className="metric-data">
            <span className="lbl">Sistem Durumu</span>
            <strong className="val" style={{ color: '#10b981', fontSize: '1.1rem' }}>Aktif & Kararlı</strong>
          </div>
        </div>
      </div>

      {/* Recent Orders Section */}
      <div className="admin-panel-card" style={{ marginTop: '2rem' }}>
        <div className="panel-card-header">
          <h3>Son Siparişler</h3>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
            <div style={{ width: '36px', height: '36px', border: '3px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <p>Henüz sipariş kaydı bulunmuyor.</p>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Sipariş No</th>
                  <th>Müşteri</th>
                  <th>Tarih</th>
                  <th>Tutar</th>
                  <th>Durum</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>#{order.orderCode}</strong></td>
                    <td>{order.userName || 'Müşteri'}</td>
                    <td>{formatDate(order.createdDate)}</td>
                    <td><strong>{formatCurrency(order.totalPrice)}</strong></td>
                    <td>
                      <span className={`order-status-badge ${order.completed ? 'completed' : 'pending'}`}>
                        {order.completed ? 'Tamamlandı' : 'İşleniyor'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
