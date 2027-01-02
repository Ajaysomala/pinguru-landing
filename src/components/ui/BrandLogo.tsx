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
  sm: { mark: 32, text: '1.0625rem', radius: 11 },
  md: { mark: 38, text: '1.25rem', radius: 13 },
  lg: { mark: 48, text: '1.5rem', radius: 16 },
};

/** Blue chat bubble with a white tick, plus the PinGuru wordmark. */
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
      <span
        className="pg-brand-mark"
        style={{
          width: s.mark,
          height: s.mark,
          /* Bubble shape: round corners, one small corner bottom-left */
          borderRadius: `${s.radius}px ${s.radius}px ${s.radius}px 4px`,
        }}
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
            d="M4.5 12.5 L9.5 17.5 L19.5 6.5"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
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
