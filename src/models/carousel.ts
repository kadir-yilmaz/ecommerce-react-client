export type CarouselSlideType = 'custom' | 'campaign' | 'coupon' | 'reward';

export interface CarouselSlide {
  id: string;
  type: CarouselSlideType;
  title: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string;
  targetUrl: string;
  badgeText?: string;
  badgeColor?: string;
  discountInfo?: string;
  couponCode?: string;
  buttonText?: string;
  displayOrder: number;
  isActive: boolean;
  themeGradient?: string;
  referenceId?: string;
  productIds?: string[];
}

export type CreateCarouselSlide = Omit<CarouselSlide, 'id'>;
