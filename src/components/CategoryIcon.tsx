import {
  Car,
  Coffee,
  Dices,
  FileText,
  Shirt,
  ShoppingCart,
  Smartphone,
  Utensils,
} from 'lucide-react';
import { getCategoryMeta } from '../types';

interface CategoryIconProps {
  category: string;
  size?: 'sm' | 'md';
}

function renderLucideIcon(category: string, className: string) {
  switch (category) {
    case 'ماكلة':
      return <Utensils className={className} aria-hidden="true" />;
    case 'قهوة':
      return <Coffee className={className} aria-hidden="true" />;
    case 'طرونسبور':
      return <Car className={className} aria-hidden="true" />;
    case 'التقدية':
      return <ShoppingCart className={className} aria-hidden="true" />;
    case 'تعبئة':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'فواتير':
      return <FileText className={className} aria-hidden="true" />;
    case 'حوايج':
      return <Shirt className={className} aria-hidden="true" />;
    default:
      return <Dices className={className} aria-hidden="true" />;
  }
}

export function CategoryIcon({ category, size = 'md' }: CategoryIconProps) {
  const meta = getCategoryMeta(category);
  const boxClass = size === 'sm' ? 'h-9 w-9 rounded-lg' : 'h-10 w-10 rounded-xl';
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]';

  return (
    <div
      className={`${boxClass} ${meta.softBg} ${meta.textClass} flex shrink-0 items-center justify-center`}
    >
      {renderLucideIcon(category, iconClass)}
    </div>
  );
}
