import React from 'react';

interface XboxIconProps {
  className?: string;
}

/**
 * Original Xbox jewel glyph: a glass-green sphere with the crossed X strokes.
 * Uses currentColor so it inherits the Xbox green accent in each panel.
 */
export const XboxIcon: React.FC<XboxIconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <circle
      cx="16"
      cy="16"
      r="14.2"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <circle cx="16" cy="16" r="10.4" fill="none" stroke="currentColor" strokeOpacity="0.35" />
    <path
      d="M10.2 8.6c4.2 2.9 6.3 5.3 5.8 14.8"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M21.8 8.6c-4.2 2.9-6.3 5.3-5.8 14.8"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);
