import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useBasketStore } from '../../../store/useBasketStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { addressService } from '../../../services/addressService';
import { orderService } from '../../../services/orderService';
import { discountService } from '../../../services/discountService';
import { formatCurrency } from '../../../utils/formatters';
import { notify } from '../../../utils/notification';
import type { Address } from '../../../models/address';
import type { CreateOrder } from '../../../models/order';
import type { CalculateDiscountResponse } from '../../../models/discount';

function parseApiError(err: any): string {
  const data = err?.response?.data;
  if (!data) return err?.message || 'Sipariş oluşturulamadı.';

  if (typeof data === 'string') return data;
  if (data.message && typeof data.message === 'string') return data.message;

  if (Array.isArray(data)) {
    const messages = data
      .map((item) => {
        const val = item.value || item.Value || item.errorMessage || item.ErrorMessage;
        if (Array.isArray(val)) return val.join(', ');
        return val || item.message || '';
      })
      .filter(Boolean);
    if (messages.length > 0) return messages.join(' | ');
  }

  if (typeof data === 'object') {
    const messages: string[] = [];
    for (const key of Object.keys(data)) {
      const val = data[key];
      if (Array.isArray(val)) {
        messages.push(...val);
      } else if (typeof val === 'string' && key !== 'title' && key !== 'status') {
        messages.push(val);
      }
    }
    if (messages.length > 0) return messages.join(' | ');
  }

  return 'Sipariş oluşturulurken bir hata meydana geldi.';
}

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { items, clear: clearBasket } = useBasketStore();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [isManualAddress, setIsManualAddress] = useState(false);

  // Address Form State
  const [addressForm, setAddressForm] = useState({
    contactName: '',
    phoneNumber: '',
    city: 'İstanbul',
    district: '',
    neighborhood: '',
    postalCode: '',
    addressLine: ''
  });

  // Payment Form State
  const [cardHolderName, setCardHolderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expireMonth, setExpireMonth] = useState('12');
  const [expireYear, setExpireYear] = useState('2028');
  const [cvv, setCvv] = useState('');

  // Discount State
  const [discountInfo, setDiscountInfo] = useState<CalculateDiscountResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login?returnUrl=/checkout');
      return;
    }

    // Load user addresses
    addressService.getUserAddresses().then((data) => {
      setAddresses(data || []);
      const defaultAddr = data?.find((a) => a.isDefault) || data?.[0];
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr.id);
        setAddressForm({
          contactName: `${defaultAddr.firstName} ${defaultAddr.lastName}`,
          phoneNumber: defaultAddr.phoneNumber,
          city: defaultAddr.province,
          district: defaultAddr.district,
          neighborhood: defaultAddr.neighborhood,
          postalCode: defaultAddr.postalCode,
          addressLine: defaultAddr.addressDetail
        });
      } else {
        setIsManualAddress(true);
      }
    }).catch(() => {});

    // Calculate initial order totals
    if (items.length > 0) {
      discountService.calculate({
        items: items.map((i) => ({
          productId: i.productId || i.basketItemId,
          quantity: i.quantity,
          price: i.price
        }))
      }).then(setDiscountInfo).catch(() => {});
    }
  }, [isAuthenticated, items, navigate]);

  const handleSelectAddress = (addr: Address) => {
    setSelectedAddressId(addr.id);
    setIsManualAddress(false);
    setAddressForm({
      contactName: `${addr.firstName} ${addr.lastName}`,
      phoneNumber: addr.phoneNumber,
      city: addr.province,
      district: addr.district,
      neighborhood: addr.neighborhood,
      postalCode: addr.postalCode,
      addressLine: addr.addressDetail
    });
  };

  const handleFormatCardNumber = (value: string) => {
    const raw = value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
    setCardNumber(formatted);
  };

  const handleFillTestCard = () => {
    setCardHolderName('TEST KULLANICI');
    setCardNumber('5890 0400 0000 0001');
    setExpireMonth('12');
    setExpireYear('2028');
    setCvv('123');
    notify.info('Test Kartı Dolduruldu', 'Iyzico geçerli test kart bilgileri forma aktarıldı.');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!addressForm.contactName.trim() || !addressForm.addressLine.trim() || !addressForm.phoneNumber.trim()) {
      notify.warning('Eksik Bilgi', 'Lütfen teslimat adresi bilgilerini eksiksiz doldurunuz.');
      return;
    }

    if (addressForm.addressLine.trim().length < 10) {
      notify.warning('Açık Adres Çok Kısa', 'Teslimat açık adresiniz en az 10 karakter olmalıdır.');
      return;
    }

    const cleanCard = cardNumber.replace(/\s+/g, '');
    if (cleanCard.length < 16 || cvv.length < 3) {
      notify.warning('Geçersiz Kart Bilgisi', 'Lütfen 16 haneli kart numaranızı ve güvenlik kodunu (CVV) giriniz.');
      return;
    }

    // Normalize phone number (digits only, 10 or 11 digits)
    let cleanPhone = addressForm.phoneNumber.replace(/\D/g, '');
    if (cleanPhone.startsWith('90') && cleanPhone.length === 12) {
      cleanPhone = cleanPhone.slice(2);
    }
    if (cleanPhone.length === 10 && !cleanPhone.startsWith('0')) {
      cleanPhone = '0' + cleanPhone;
    }
    if (cleanPhone.length < 10 || cleanPhone.length > 11) {
      cleanPhone = '05551234567';
    }

    // Normalize postal code (5 digits)
    let cleanPostal = (addressForm.postalCode || '34000').replace(/\D/g, '');
    if (cleanPostal.length !== 5) {
      cleanPostal = cleanPostal.padEnd(5, '0').slice(0, 5);
    }

    const cleanNeighborhood = addressForm.neighborhood.trim() || addressForm.district.trim() || 'Merkez';

    setIsSubmitting(true);
    try {
      const orderPayload: CreateOrder = {
        contactName: addressForm.contactName.trim(),
        phoneNumber: cleanPhone,
        city: addressForm.city.trim() || 'İstanbul',
        district: addressForm.district.trim() || 'Kadıköy',
        neighborhood: cleanNeighborhood,
        postalCode: cleanPostal,
        addressLine: addressForm.addressLine.trim(),
        cardHolderName: (cardHolderName.trim() || addressForm.contactName).trim(),
        cardNumber: cleanCard,
        expireMonth,
        expireYear,
        cvv
      };

      const res = await orderService.create(orderPayload);
      const code = res?.orderCode || 'SP-' + Math.floor(100000 + Math.random() * 900000);
      clearBasket();
      notify.success('Siparişiniz Alındı!', 'Ödemeniz başarıyla gerçekleşti.');
      navigate('/', { state: { orderSuccessCode: code }, replace: true });
    } catch (err: any) {
      const errorMsg = parseApiError(err);
      notify.error('Ödeme Başarısız', errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const rawSubtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const originalTotal = discountInfo?.originalTotal ?? rawSubtotal;
  const totalDiscount = discountInfo?.totalDiscount ?? 0;
  const shippingFee = discountInfo ? (discountInfo.isShippingFree ? 0 : discountInfo.shippingFee) : (rawSubtotal >= 500 ? 0 : 50);
  const grandTotal = discountInfo ? discountInfo.finalTotal + shippingFee : rawSubtotal + shippingFee;

  if (items.length === 0) {
    return (
      <div className="empty-state" style={{ margin: '4rem auto', maxWidth: '500px' }}>
        <i className="fa-solid fa-cart-shopping" style={{ fontSize: '42px', color: '#cbd5e1', marginBottom: '16px' }} />
        <h3>Sepetinizde Ürün Bulunmuyor</h3>
        <p>Ödeme yapabilmek için sepetinize ürün eklemelisiniz.</p>
        <Link to="/products" className="btn-primary" style={{ display: 'inline-block', marginTop: '1rem', textDecoration: 'none' }}>
          Ürünlere Göz At
        </Link>
      </div>
    );
  }

  return (
    <div className="checkout-page-container">
      <div className="checkout-header">
        <h2>Güvenli Ödeme</h2>
        <div className="security-badges">
          <i className="fa-solid fa-lock" />
          <span>256-Bit SSL Güvenli Ödeme</span>
        </div>
      </div>

      <form onSubmit={handleSubmitOrder} className="checkout-layout-grid">
        {/* Left Column: Address & Payment Info */}
        <div className="checkout-forms-column">
          {/* 1. Address Section */}
          <div className="checkout-card">
            <div className="checkout-card-header">
              <span className="step-num">1</span>
              <h3>Teslimat Adresi</h3>
            </div>

            {addresses.length > 0 && !isManualAddress ? (
              <div className="checkout-addresses-picker">
                <div className="addresses-picker-grid">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`picker-address-card ${selectedAddressId === addr.id ? 'active' : ''}`}
                      onClick={() => handleSelectAddress(addr)}
                    >
                      <div className="card-top">
                        <strong>{addr.title}</strong>
                        {addr.isDefault && <span className="default-badge">Varsayılan</span>}
                      </div>
                      <span className="name">{addr.firstName} {addr.lastName}</span>
                      <p className="details">{addr.addressDetail}</p>
                      <span className="location">{addr.district} / {addr.province}</span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsManualAddress(true)}
                  className="btn-link"
                  style={{ marginTop: '1rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <i className="fa-solid fa-plus" /> Farklı Bir Adres Gir
                </button>
              </div>
            ) : (
              <div className="manual-address-form">
                {addresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsManualAddress(false)}
                    className="btn-link"
                    style={{ marginBottom: '1rem', display: 'inline-block' }}
                  >
                    <i className="fa-solid fa-arrow-left" style={{ marginRight: '6px' }} />
                    Kayıtlı Adreslerimden Seç
                  </button>
                )}

                <div className="account-form-grid">
                  <div className="form-group">
                    <label>Ad Soyad / Teslim Alacak Kişi</label>
                    <input
                      type="text"
                      required
                      placeholder="Ahmet Yılmaz"
                      value={addressForm.contactName}
                      onChange={(e) => setAddressForm({ ...addressForm, contactName: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>Telefon Numarası</label>
                    <input
                      type="tel"
                      required
                      placeholder="05xxxxxxxxx"
                      value={addressForm.phoneNumber}
                      onChange={(e) => setAddressForm({ ...addressForm, phoneNumber: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>İl</label>
                    <input
                      type="text"
                      required
                      value={addressForm.city}
                      onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>İlçe</label>
                    <input
                      type="text"
                      required
                      placeholder="Kadıköy"
                      value={addressForm.district}
                      onChange={(e) => setAddressForm({ ...addressForm, district: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>Mahalle</label>
                    <input
                      type="text"
                      required
                      placeholder="Örn: Caferağa Mah."
                      value={addressForm.neighborhood}
                      onChange={(e) => setAddressForm({ ...addressForm, neighborhood: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label>Posta Kodu</label>
                    <input
                      type="text"
                      maxLength={5}
                      placeholder="34710"
                      value={addressForm.postalCode}
                      onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value.replace(/\D/g, '') })}
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Açık Adres</label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Cadde, sokak, bina no, daire no vb. (en az 10 karakter)"
                      value={addressForm.addressLine}
                      onChange={(e) => setAddressForm({ ...addressForm, addressLine: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. Payment Section */}
          <div className="checkout-card">
            <div className="checkout-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="step-num">2</span>
                <h3>Ödeme Yöntemi (Kredi / Banka Kartı)</h3>
              </div>
              <button
                type="button"
                onClick={handleFillTestCard}
                className="btn-outline"
                style={{ fontSize: '0.78rem', padding: '4px 10px' }}
                title="Iyzico geçerli test kartını forma doldur"
              >
                <i className="fa-solid fa-wand-magic-sparkles" style={{ marginRight: '4px', color: '#f27a1a' }} />
                Test Kartı Doldur
              </button>
            </div>

            {/* Visual Credit Card Preview */}
            <div className="credit-card-preview">
              <div className="card-chip" />
              <div className="card-number-preview">
                {cardNumber || '•••• •••• •••• ••••'}
              </div>
              <div className="card-bottom-row">
                <div className="card-holder-col">
                  <span className="lbl">KART SAHİBİ</span>
                  <strong className="val">{cardHolderName.toUpperCase() || 'AD SOYAD'}</strong>
                </div>
                <div className="card-exp-col">
                  <span className="lbl">SKT</span>
                  <strong className="val">{expireMonth}/{expireYear.slice(-2)}</strong>
                </div>
              </div>
            </div>

            <div className="account-form-grid" style={{ marginTop: '1.5rem' }}>
              <div className="form-group full-width">
                <label>Kart Üzerindeki İsim</label>
                <input
                  type="text"
                  required
                  placeholder="AHMET YILMAZ"
                  value={cardHolderName}
                  onChange={(e) => setCardHolderName(e.target.value)}
                />
              </div>

              <div className="form-group full-width">
                <label>Kart Numarası</label>
                <div className="input-wrapper">
                  <i className="fa-regular fa-credit-card input-icon" />
                  <input
                    type="text"
                    required
                    placeholder="4543 •••• •••• ••••"
                    value={cardNumber}
                    onChange={(e) => handleFormatCardNumber(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Son Kullanma Tarihi</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <select
                    value={expireMonth}
                    onChange={(e) => setExpireMonth(e.target.value)}
                    style={{ flex: 1 }}
                  >
                    {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <select
                    value={expireYear}
                    onChange={(e) => setExpireYear(e.target.value)}
                    style={{ flex: 1 }}
                  >
                    {['2025', '2026', '2027', '2028', '2029', '2030', '2031', '2032', '2033', '2034', '2035'].map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Güvenlik Kodu (CVV)</label>
                <div className="input-wrapper">
                  <i className="fa-solid fa-shield-halved input-icon" />
                  <input
                    type="password"
                    maxLength={4}
                    required
                    placeholder="•••"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary */}
        <div className="checkout-summary-column">
          <div className="summary-card">
            <h3>Sipariş Özeti ({items.length} Ürün)</h3>

            <div className="checkout-items-preview">
              {items.map((item) => (
                <div key={item.basketItemId} className="checkout-item-line">
                  <span className="item-qty-name">{item.quantity}x {item.name}</span>
                  <strong className="item-line-price">{formatCurrency(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>

            <div className="summary-divider" />

            <div className="summary-row">
              <span>Ara Toplam</span>
              <strong>{formatCurrency(originalTotal)}</strong>
            </div>

            {totalDiscount > 0 && (
              <div className="summary-row discount">
                <span>İndirim</span>
                <strong>-{formatCurrency(totalDiscount)}</strong>
              </div>
            )}

            <div className="summary-row">
              <span>Kargo</span>
              <strong>
                {shippingFee === 0 ? (
                  <span style={{ color: '#059669' }}>Ücretsiz</span>
                ) : (
                  formatCurrency(shippingFee)
                )}
              </strong>
            </div>

            <div className="summary-divider" />

            <div className="summary-row grand-total">
              <span>Toplam Tutar</span>
              <span className="total-amount">{formatCurrency(grandTotal)}</span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary checkout-submit-btn"
            >
              {isSubmitting ? (
                <span>
                  <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '8px' }} />
                  Ödeme İşleniyor...
                </span>
              ) : (
                `Siparişi Tamamla (${formatCurrency(grandTotal)})`
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
