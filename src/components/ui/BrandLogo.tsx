import React from 'react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  onDark?: boolean;
  className?: string;
  onClick?: () => void;
}

const sizeMap = {
  sm: { mark: 30, text: '1rem', radius: 9 },
  md: { mark: 36, text: '1.15rem', radius: 11 },
  lg: { mark: 46, text: '1.35rem', radius: 13 },
};

/** Neon gradient tile with a crisp white map-pin mark (Pin + Guru). */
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
      className={`pg-brand-logo group ${onDark ? 'on-dark' : ''} ${className}`.trim()}
      aria-label="PinGuru home"
      onClick={onClick}
    >
      <span
        className="pg-brand-mark transition-transform duration-200 group-hover:scale-105"
        style={{ width: s.mark, height: s.mark, borderRadius: s.radius }}
        aria-hidden="true"
      >
        <svg
          width={Math.round(s.mark * 0.58)}
          height={Math.round(s.mark * 0.58)}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M12 21.5S5 15.9 5 9.8A7 7 0 0 1 19 9.8C19 15.9 12 21.5 12 21.5Z"
            fill="rgba(255,255,255,0.95)"
          />
          <circle cx="12" cy="9.8" r="2.9" fill="#7C3AED" />
          <circle cx="12" cy="9.8" r="1.25" fill="#22D3EE" />
        </svg>
      </span>
      {showWordmark && (
        <span className="pg-brand-wordmark" style={{ fontSize: s.text }}>
          PinGuru
        </span>
      )}
    </Link>
  );
};
