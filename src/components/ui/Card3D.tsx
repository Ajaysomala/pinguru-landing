import React from 'react';

interface Card3DProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  glowColor?: string;
}

/**
 * Legacy wrapper kept so existing imports keep working. The clear design
 * is flat: no pointer tilt, no glow. The intensity/glowColor props are
 * accepted and ignored.
 */
export const Card3D: React.FC<Card3DProps> = ({ children, className = '' }) => (
  <div className={`relative ${className}`}>
    {children}
  </div>
);
