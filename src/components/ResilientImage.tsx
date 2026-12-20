import React, { useState } from 'react';
import { Utensils } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full min-h-[180px] bg-gradient-to-br from-[#edf7f0] via-[#faf9f5] to-[#e4efe7] flex flex-col items-center justify-center p-6 text-center text-[#2f4d3b]"
      >
        <Utensils className="w-8 h-8 mb-2 text-[#15803d]" aria-hidden="true" />
        <p className="text-sm font-medium">{fallbackLabel || alt}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
