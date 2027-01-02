import React from 'react';
import { Link } from 'react-router-dom';
import PinGuruMark from '../PinGuruMark';

interface BrandLogoProps {
  to?: string;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  onDark?: boolean;
  className?: string;
  onClick?: () => void;
}

const sizeMap = {
  sm: { mark: 32, text: '1.0625rem', radius: 11 },
  md: { mark: 38, text: '1.25rem', radius: 13 },
  lg: { mark: 48, text: '1.5rem', radius: 16 },
};

/** New PinGuru mark (blue rounded square, white P, amber dot) plus wordmark. */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  to = '/',
  size = 'md',
  showWordmark = true,
  onDark = false,
  className = '',
  onClick,
}) => {
  const s = sizeMap[size];
  return (
    <Link
      to={to}
      className={`pg-brand-logo ${onDark ? 'on-dark' : ''} ${className}`.trim()}
      aria-label="PinGuru home"
      onClick={onClick}
    >
      <PinGuruMark size={s.mark} />
      {showWordmark && (
        <span className="pg-brand-wordmark" style={{ fontSize: s.text }}>
          PinGuru
        </span>
      )}
    </Link>
  );
};
