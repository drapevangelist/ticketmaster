import React from 'react';

interface TicketmasterLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Ticketmaster monogram emblem (authentic slanted lowercase "t" mark)
 * paired with the bold forward-slanted lowercase wordmark.
 */
export const TicketmasterLogo: React.FC<TicketmasterLogoProps> = ({
  compact = false,
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      {/* Iconic Ticketmaster blue tile with slanted lowercase italic "t" */}
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="tmTileGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0276F0" />
            <stop offset="100%" stopColor="#0256B8" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="8" fill="url(#tmTileGrad)" />
        {/* Crisp slanted lowercase "t" */}
        <path
          d="M20.6 7.4L19.2 13.4H24.6L23.7 17.3H18.3L16.7 24.0C16.3 25.6 17.1 26.5 18.7 26.5C19.8 26.5 20.9 26.2 21.8 25.6L22.5 29.0C21.0 29.9 19.1 30.4 16.9 30.4C12.5 30.4 10.6 28.1 11.5 24.1L13.1 17.3H9.7L10.6 13.4H14.0L15.1 8.6L20.6 7.4Z"
          fill="#FFFFFF"
        />
      </svg>

      {!compact && (
        <span className="inline-flex items-start leading-none">
          <span
            className="font-display font-extrabold text-[23px] tracking-[-0.045em] text-white lowercase inline-block"
            style={{ transform: 'skewX(-11deg)' }}
          >
            ticketmaster
          </span>
          <span className="text-[9px] font-semibold text-primary/90 ml-0.5 mt-0.5 leading-none">
            ®
          </span>
        </span>
      )}
    </span>
  );
};
