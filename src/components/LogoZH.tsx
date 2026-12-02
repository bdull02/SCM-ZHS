import React from 'react';

interface LogoZHProps {
  size?: number;
  className?: string;
  withContainer?: boolean;
}

export const LogoZH: React.FC<LogoZHProps> = ({ size = 88, className = '', withContainer = true }) => {
  const imgSize = withContainer ? Math.round(size * 0.85) : size;
  const content = (
    <img
      src="/logo-zhs.jpg"
      alt="Logo Zamzam Hidden Spot"
      width={imgSize}
      height={imgSize}
      style={{ width: `${imgSize}px`, height: `${imgSize}px` }}
      className="object-contain select-none rounded-xl"
    />
  );

  if (!withContainer) {
    return <div className={`inline-flex items-center justify-center ${className}`}>{content}</div>;
  }

  return (
    <div
      style={{ width: `${size}px`, height: `${size}px` }}
      className={`bg-white rounded-2xl shadow-xl flex items-center justify-center p-1 transition-transform duration-300 hover:scale-105 hover:shadow-2xl border border-slate-100/50 overflow-hidden ${className}`}
    >
      {content}
    </div>
  );
};
