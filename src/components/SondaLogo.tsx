import React from 'react';

interface SondaLogoProps {
  className?: string;
}

export const SondaLogo: React.FC<SondaLogoProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="15" fill="#111214" />
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="12"
        fill="#1A1C20"
        stroke="#2D3038"
        strokeWidth="1.5"
      />
      <rect
        x="11"
        y="17"
        width="42"
        height="25"
        rx="4"
        fill="#111214"
        stroke="#343842"
        strokeWidth="1.25"
      />
      <rect x="19" y="26.5" width="26" height="6" rx="1.5" fill="#23262E" />
      <circle cx="22" cy="29.5" r="6" fill="#1A1C20" stroke="#E4E4E7" strokeWidth="1.5" />
      <circle cx="22" cy="29.5" r="2.3" fill="#111214" stroke="#FF5A1F" strokeWidth="1.5" />
      <circle cx="42" cy="29.5" r="6" fill="#1A1C20" stroke="#E4E4E7" strokeWidth="1.5" />
      <circle cx="42" cy="29.5" r="2.3" fill="#111214" stroke="#E4E4E7" strokeWidth="1.5" />
      <rect x="25.5" y="46.5" width="13" height="2.5" rx="1.25" fill="#FF5A1F" />
    </svg>
  );
};
