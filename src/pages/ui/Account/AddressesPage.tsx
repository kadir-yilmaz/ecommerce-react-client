import React, { useState, useEffect } from 'react';
import { addressService } from '../../../services/addressService';
import { notify } from '../../../utils/notification';
import { AddressType, AddressCategory } from '../../../models/address';
import type { Address, CreateAddress, UpdateAddress } from '../../../models/address';

export const AddressesPage: React.FC = () => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<CreateAddress>({
    title: '',
    firstName: '',
    lastName: '',
    phoneNumber: '',
    province: 'İstanbul',
    district: '',
    neighborhood: '',
    postalCode: '',
    addressDetail: '',
    addressType: AddressType.Both,
    category: AddressCategory.Home
  });

  const loadAddresses = async () => {
    setIsLoading(true);
    try {
      const data = await addressService.getUserAddresses();
      setAddresses(data || []);
    } catch {
      notify.error('Hata', 'Adresler yüklenirken bir problem oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const handleOpenAddModal = () => {
    setEditingAddress(null);
    setFormData({
      title: '',
      firstName: '',
      lastName: '',
      phoneNumber: '',
      province: 'İstanbul',
      district: '',
      neighborhood: '',
      postalCode: '',
      addressDetail: '',
      addressType: AddressType.Both,
      category: AddressCategory.Home
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (addr: Address) => {
    setEditingAddress(addr);
    setFormData({
      title: addr.title,
      firstName: addr.firstName,
      lastName: addr.lastName,
      phoneNumber: addr.phoneNumber,
      province: addr.province,
      district: addr.district,
      neighborhood: addr.neighborhood,
      postalCode: addr.postalCode,
      addressDetail: addr.addressDetail,
      addressType: addr.addressType,
      category: addr.category
    });
    setIsModalOpen(true);
  };

  const handleDeleteAddress = async (id: string) => {
    if (!window.confirm('Bu adresi silmek istediğinize emin misiniz?')) return;

    try {
      await addressService.deleteAddress(id);
      notify.success('Adres Silindi', 'Adres başarıyla kaldırıldı.');
      await loadAddresses();
    } catch {
      notify.error('Hata', 'Adres silinemedi.');
    }
  };

  const handleSetDefault = async (id: string, type: AddressType) => {
    try {
      await addressService.setDefaultAddress(id, type);
      notify.success('Varsayılan Adres Güncellendi');
      await loadAddresses();
    } catch {
      notify.error('Hata', 'Varsayılan adres ayarlanamadı.');
    }
  };

  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (editingAddress) {
        const updateData: UpdateAddress = {
          ...formData,
          id: editingAddress.id
        };
        await addressService.updateAddress(updateData);
        notify.success('Adres Güncellendi');
      } else {
        await addressService.createAddress(formData);
        notify.success('Yeni Adres Eklendi');
      }
      setIsModalOpen(false);
      await loadAddresses();
    } catch (err: any) {
      notify.error('Hata', err?.response?.data?.message || 'Adres kaydedilemedi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="account-card">
      <div className="account-card-header">
        <div>
          <h3>Adres Bilgilerim</h3>
          <p>Teslimat ve fatura adreslerinizi yönetin</p>
        </div>
        <button type="button" onClick={handleOpenAddModal} className="btn-primary">
          <i className="fa-solid fa-plus" style={{ marginRight: '6px' }} />
          Yeni Adres Ekle
        </button>
      </div>

      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
          <div style={{ width: '36px', height: '36px', border: '3px dashed #f27a1a', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : addresses.length === 0 ? (
        <div className="empty-state">
          <i className="fa-solid fa-location-dot" style={{ fontSize: '32px', color: '#cbd5e1', marginBottom: '12px' }} />
          <p>Kayıtlı adresiniz bulunmuyor.</p>
        </div>
      ) : (
        <div className="addresses-grid">
          {addresses.map((addr) => (
            <div key={addr.id} className={`address-card ${addr.isDefault ? 'is-default' : ''}`}>
              <div className="address-card-top">
                <div className="address-title-group">
                  <span className="address-title">{addr.title}</span>
                  {addr.isDefault && <span className="default-badge">Varsayılan</span>}
                </div>
                <div className="address-category-icon">
                  <i
                    className={`fa-solid ${
                      addr.category === AddressCategory.Work
                        ? 'fa-briefcase'
                        : addr.category === AddressCategory.Home
                        ? 'fa-house'
                        : 'fa-location-dot'
                    }`}
                  />
                </div>
              </div>

              <div className="address-card-body">
                <strong className="receiver-name">
                  {addr.firstName} {addr.lastName}
                </strong>
                <p className="receiver-phone">
                  <i className="fa-solid fa-phone" style={{ marginRight: '6px', fontSize: '11px', color: '#94a3b8' }} />
                  {addr.phoneNumber}
                </p>
                <p className="receiver-address">
                  {addr.neighborhood ? `${addr.neighborhood} Mah. ` : ''}
                  {addr.addressDetail}
                </p>
                <span className="receiver-location">
                  {addr.district} / {addr.province} {addr.postalCode ? `(${addr.postalCode})` : ''}
                </span>
              </div>

              <div className="address-card-footer">
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(addr.id, addr.addressType)}
                    className="btn-link"
                  >
                    Varsayılan Yap
                  </button>
                )}
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(addr)}
                    className="btn-icon"
                    title="Düzenle"
                  >
                    <i className="fa-solid fa-pen-to-square" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="btn-icon danger"
                    title="Sil"
                  >
                    <i className="fa-solid fa-trash-can" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Address Create/Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h4>{editingAddress ? 'Adresi Düzenle' : 'Yeni Adres Ekle'}</h4>
              <button type="button" className="modal-close-btn" onClick={() => setIsModalOpen(false)}>
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="modal-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Adres Başlığı</label>
                  <input
                    type="text"
                    required
                    placeholder="Evim, İşyeri vb."
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Adres Türü</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: Number(e.target.value) as AddressCategory })}
                  >
                    <option value={AddressCategory.Home}>Ev</option>
                    <option value={AddressCategory.Work}>İş</option>
                    <option value={AddressCategory.Other}>Diğer</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Ad</label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Soyad</label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Telefon Numarası</label>
                  <input
                    type="tel"
                    required
                    placeholder="05xxxxxxxxx"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Posta Kodu</label>
                  <input
                    type="text"
                    placeholder="34000"
                    value={formData.postalCode}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>İl</label>
                  <input
                    type="text"
                    required
                    placeholder="İstanbul"
                    value={formData.province}
                    onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>İlçe</label>
                  <input
                    type="text"
                    required
                    placeholder="Kadıköy"
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Mahalle</label>
                <input
                  type="text"
                  placeholder="Caferağa Mah."
                  value={formData.neighborhood}
                  onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Açık Adres Detayı</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Cadde, sokak, bina no, daire no vb."
                  value={formData.addressDetail}
                  onChange={(e) => setFormData({ ...formData, addressDetail: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-outline">
                  İptal
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? 'Kaydediliyor...' : 'Adresi Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
