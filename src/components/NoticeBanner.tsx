import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';

interface NoticeBannerProps {
  variant?: 'warning' | 'info';
  title: string;
  message: string;
}

export const NoticeBanner: React.FC<NoticeBannerProps> = ({
  variant = 'info',
  title,
  message,
}) => {
  const isWarning = variant === 'warning';
  return (
    <div
      role="note"
      className={`rounded-xl border p-4 flex items-start gap-3 ${
        isWarning
          ? 'bg-[#fef9ec] border-[#ebd6a7] text-[#5c3d0b]'
          : 'bg-[#f1f7f3] border-[#cde2d3] text-[#18472b]'
      }`}
    >
      {isWarning ? (
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#b45309]" aria-hidden="true" />
      ) : (
        <Info className="w-5 h-5 shrink-0 mt-0.5 text-[#15803d]" aria-hidden="true" />
      )}
      <div className="text-sm leading-relaxed">
        <p className="font-semibold mb-0.5">{title}</p>
        <p>{message}</p>
      </div>
    </div>
  );
};
