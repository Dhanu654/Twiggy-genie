import { useState } from 'react';
import { Utensils } from 'lucide-react';
import { getDishImage, getFoodImageSrc } from '../utils/images';

interface FoodImageProps {
  imageKey?: string;
  dishName?: string;
  src?: string;
  alt: string;
  className?: string;
}

export function FoodImage({
  imageKey,
  dishName,
  src,
  alt,
  className = 'w-full h-full object-cover',
}: FoodImageProps) {
  const [failed, setFailed] = useState(false);

  let resolvedSrc = src || '';
  let focalClass = '';

  if (!resolvedSrc) {
    if (dishName) {
      const match = getDishImage(dishName, imageKey);
      resolvedSrc = match.src;
      focalClass = match.objectClass;
    } else {
      resolvedSrc = getFoodImageSrc(imageKey);
    }
  }

  if (failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#172040] via-[#1C1842] to-[#261B38] flex flex-col items-center justify-center gap-2 text-[#A4B0CE] p-4">
        <Utensils className="w-6 h-6 text-[#A08BFF]" />
        <span className="text-xs text-center line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} ${focalClass}`.trim()}
    />
  );
}
