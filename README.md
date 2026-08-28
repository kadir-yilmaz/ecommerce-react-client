# E-Commerce React Client

Bu proje, modern bir e-ticaret platformunun React tabanlı kullanıcı ve yönetim (admin) arayüzüdür.

## Backend API

Bu istemci, .NET Core mimarisiyle geliştirilmiş olan aşağıdaki backend API projesi ile haberleşir:
- Backend Deposu: https://github.com/kadir-yilmaz/ECommerce.git

## Kullanılan Teknolojiler

- React 19
- TypeScript
- Vite
- React Router DOM
- Zustand (Durum Yönetimi)
- Axios (HTTP İstemcisi)
- SignalR (@microsoft/signalr)
- Sonner (Bildirimler)

## Başlangıç ve Kurulum

### 1. Bağımlılıkları Yükleme
```bash
npm install
```

### 2. Geliştirme Sunucusunu Başlatma
```bash
npm run dev
```
Uygulama varsayılan olarak `http://localhost:5173` adresinde çalışmaya başlar.

### 3. Üretim Derlemesi (Build)
```bash
npm run build
```

## Temel Özellikler

### Müşteri Arayüzü
- Ürün listeleme, filtreleme, arama ve sıralama
- Ürün detay sayfası ve çoklu görsel galerisi
- Sepet ve favori ürün yönetimi
- Kullanıcı kayıt, giriş ve profil işlemleri
- Sipariş takibi, adres yönetimi ve kupon kullanımı
- Ürün değerlendirme ve yorum sistemi

### Yönetim (Admin) Paneli
- Ürün yönetimi (ekleme, güncelleme, silme, vitrin belirleme, çoklu görsel yükleme)
- Hiyerarşik kategori yönetimi (ağaç görünümü, alt kategori ekleme, vitrin ve sıralama yönetimi)
- Sipariş takibi, kargo ve durum güncelleme işlemleri

## Docker ile Çalıştırma

```bash
docker build -t ecommerce-react-client .
docker run -p 80:80 ecommerce-react-client
```
