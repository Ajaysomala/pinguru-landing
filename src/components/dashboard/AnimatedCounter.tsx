import React, { useEffect, useRef, useState } from 'react';

interface AnimatedCounterProps {
  /** Real value to count up to. Never pass placeholder/fake numbers. */
  value: number;
  /** Decimal places to show (e.g. 1 for a percentage). */
  decimals?: number;
  suffix?: string;
}

/**
 * Counts up to a real metric on mount / value change.
 * Respects prefers-reduced-motion (shows the final value immediately)
 * and exposes the final value to assistive tech, not the animation.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  decimals = 0,
  suffix = '',
}) => {
  const [display, setDisplay] = useState(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || value === 0) {
      setDisplay(value);
      return;
    }
    const duration = 750;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [value]);

  const format = (n: number) =>
    `${n.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`;

  return (
    <>
      <span aria-hidden="true">{format(display)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
};

export default AnimatedCounter;
