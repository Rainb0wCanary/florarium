import React, { useId } from 'react';
import { getBranchDefinition } from '../../config/branches';

interface GeneratorArtworkProps {
  branchId: string;
  size?: number | string;
  className?: string;
}

export const GeneratorArtwork: React.FC<GeneratorArtworkProps> = React.memo(({
  branchId,
  size = '100%',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const branch = getBranchDefinition(branchId);
  const p = branch.palette;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-vase`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="50%" stopColor={p.secondary} />
          <stop offset="100%" stopColor={p.primary} />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#F5D58E" />
          <stop offset="50%" stopColor="#FFF5D4" />
          <stop offset="100%" stopColor="#D6A144" />
        </linearGradient>
      </defs>

      {/* Soft shadow */}
      <ellipse cx="32" cy="55" rx="19" ry="5" fill={p.glow} />

      {/* Decorative brass base */}
      <path d="M21 50 L43 50 L45 55 L19 55 Z" fill={`url(#${uid}-rim)`} stroke={p.deep} strokeWidth="1.2" strokeLinejoin="round" />

      {/* Terrarium dome/vessel body */}
      <path
        d="M14 40 C12 24 22 15 32 15 C42 15 52 24 50 40 C49 48 42 51 32 51 C22 51 15 48 14 40 Z"
        fill={`url(#${uid}-vase)`}
        stroke={p.deep}
        strokeWidth="1.9"
      />

      {/* Side curved handles */}
      <path d="M14 31 Q7 32 9 39 Q11 43 16 42" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M50 31 Q57 32 55 39 Q53 43 48 42" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="3.2" strokeLinecap="round" />

      {/* Golden collar & spout opening */}
      <ellipse cx="32" cy="17" rx="11" ry="4" fill={`url(#${uid}-rim)`} stroke={p.deep} strokeWidth="1.4" />
      <ellipse cx="32" cy="16.5" rx="7.5" ry="2.4" fill={p.deep} fillOpacity="0.4" />

      {/* Glowing core emblem */}
      <circle cx="32" cy="34" r="9" fill="#FFFFFF" fillOpacity="0.52" />
      <path
        d="M32 25 L35.2 31 L41.5 34 L35.2 37 L32 43 L28.8 37 L22.5 34 L28.8 31 Z"
        fill={p.primary}
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Highlight sweep */}
      <path
        d="M21 25 C18 30 18 37 21 43"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeOpacity="0.72"
        strokeLinecap="round"
        fill="none"
      />

      {/* Floating top sprout/spark */}
      <path
        d="M32 4 L33.8 8.5 L38.5 10 L33.8 11.5 L32 16 L30.2 11.5 L25.5 10 L30.2 8.5 Z"
        fill="#FFF5C4"
        stroke={p.deep}
        strokeWidth="0.9"
      />
    </svg>
  );
});
