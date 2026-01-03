import React from 'react';

interface MpalataSpiderProps {
  className?: string;
  size?: number;
}

export const MpalataSpider: React.FC<MpalataSpiderProps> = ({ className = '', size = 24 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Spider Body - Center oval */}
      <ellipse cx="50" cy="55" rx="12" ry="16" fill="currentColor" />
      
      {/* Spider Head - Top circle */}
      <circle cx="50" cy="35" r="10" fill="currentColor" />
      
      {/* Spider Eyes */}
      <circle cx="46" cy="33" r="2.5" fill="white" opacity="0.9" />
      <circle cx="54" cy="33" r="2.5" fill="white" opacity="0.9" />
      
      {/* Left Legs */}
      {/* Front left leg */}
      <path
        d="M38 42 Q25 35 15 20"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {/* Second left leg */}
      <path
        d="M38 50 Q22 48 8 40"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {/* Third left leg */}
      <path
        d="M38 58 Q22 62 8 60"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {/* Back left leg */}
      <path
        d="M40 66 Q28 78 15 85"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      
      {/* Right Legs */}
      {/* Front right leg */}
      <path
        d="M62 42 Q75 35 85 20"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {/* Second right leg */}
      <path
        d="M62 50 Q78 48 92 40"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {/* Third right leg */}
      <path
        d="M62 58 Q78 62 92 60"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {/* Back right leg */}
      <path
        d="M60 66 Q72 78 85 85"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
};
