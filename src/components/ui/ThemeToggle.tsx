import React from 'react';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

/**
 * PinGuru is light only in the clear design, so there is no theme toggle.
 * This component stays as a no-op so existing pages that render it keep
 * working until their stage removes the import. The theme context itself
 * is left harmless: index.html forces light before paint.
 */
export const ThemeToggle: React.FC<ThemeToggleProps> = () => null;
