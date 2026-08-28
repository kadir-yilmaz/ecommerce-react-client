import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CarouselSlide, CreateCarouselSlide } from '../models/carousel';

interface CarouselState {
  slides: CarouselSlide[];
  slideDuration: number; // in seconds (e.g. 5)
  isLoading: boolean;
  addSlide: (slide: CreateCarouselSlide) => void;
  updateSlide: (id: string, updates: Partial<CarouselSlide>) => void;
  deleteSlide: (id: string) => void;
  toggleSlideActive: (id: string) => void;
  reorderSlides: (slides: CarouselSlide[]) => void;
  setSlideDuration: (seconds: number) => void;
  resetToDefaults: () => void;
}

const defaultSlides: CarouselSlide[] = [
  {
    id: 'slide-1',
    type: 'campaign',
    title: 'Samsung Telefonlarda %20 İndirim Fırsatı',
    description: 'Samsung Galaxy serisi akıllı telefonlarda sepette anında %20 indirim avantajı sizleri bekliyor.',
    targetUrl: '/products?brand=Samsung',
    buttonText: 'Samsung Ürünlerini Gör',
    displayOrder: 1,
    isActive: true,
    themeGradient: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)'
  },
  {
    id: 'slide-2',
    type: 'coupon',
    title: '100 TL Hoş Geldin İndirim Kuponu',
    description: '300 TL ve üzeri siparişlerinizde HOSGELDIN100 kodunu kullanarak anında 100 TL indirim kazanın.',
    targetUrl: '/coupons',
    couponCode: 'HOSGELDIN100',
    buttonText: 'Kuponu Kopyala',
    displayOrder: 2,
    isActive: true,
    themeGradient: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #059669 100%)'
  },
  {
    id: 'slide-3',
    type: 'reward',
    title: 'Alışveriş Yaptıkça İndirim Kuponu Kazan',
    description: '30 gün içinde toplam 1.000 TL alışveriş hedefine ulaşın, bir sonraki siparişinizde 100 TL indirim kazanın!',
    targetUrl: '/rewards',
    buttonText: 'Ödül Programına Katıl',
    displayOrder: 3,
    isActive: true,
    themeGradient: 'linear-gradient(135deg, #3b0764 0%, #581c87 50%, #7e22ce 100%)'
  }
];

export const useCarouselStore = create<CarouselState>()(
  persist(
    (set) => ({
      slides: defaultSlides,
      slideDuration: 5,
      isLoading: false,

      addSlide: (newSlideData) => {
        const newSlide: CarouselSlide = {
          ...newSlideData,
          id: 'slide-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6)
        };
        set((state) => ({
          slides: [...state.slides, newSlide].sort((a, b) => a.displayOrder - b.displayOrder)
        }));
      },

      updateSlide: (id, updates) => {
        set((state) => ({
          slides: state.slides
            .map((s) => (s.id === id ? { ...s, ...updates } : s))
            .sort((a, b) => a.displayOrder - b.displayOrder)
        }));
      },

      deleteSlide: (id) => {
        set((state) => ({
          slides: state.slides.filter((s) => s.id !== id)
        }));
      },

      toggleSlideActive: (id) => {
        set((state) => ({
          slides: state.slides.map((s) =>
            s.id === id ? { ...s, isActive: !s.isActive } : s
          )
        }));
      },

      reorderSlides: (orderedSlides) => {
        const updated = orderedSlides.map((s, idx) => ({
          ...s,
          displayOrder: idx + 1
        }));
        set({ slides: updated });
      },

      setSlideDuration: (seconds) => {
        set({ slideDuration: Math.max(2, Math.min(30, seconds)) });
      },

      resetToDefaults: () => {
        set({ slides: defaultSlides, slideDuration: 5 });
      }
    }),
    {
      name: 'ecommerce-carousel-storage'
    }
  )
);
