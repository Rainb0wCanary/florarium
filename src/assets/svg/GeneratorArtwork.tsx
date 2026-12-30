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
  const family = branch.family;

  const bodyFill = `url(#${uid}-body)`;
  const rimFill = `url(#${uid}-rim)`;

  const renderVessel = () => {
    switch (family) {
      case 'mint':
        // Cozy teapot with spout, curved handle, and domed lid
        return (
          <>
            <path d="M21 50 L43 50 L45 55 L19 55 Z" fill={rimFill} stroke={p.deep} strokeWidth="1.2" strokeLinejoin="round" />
            {/* Spout */}
            <path
              d="M15 36 Q7 33 7 24 Q10 23 13 27 Q14 30 17 30"
              fill={bodyFill}
              stroke={p.deep}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Handle */}
            <path
              d="M49 27 Q58 27 57 37 Q56 44 47 43"
              fill="none"
              stroke={rimFill}
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            {/* Teapot belly */}
            <ellipse cx="32" cy="37" rx="18" ry="14.5" fill={bodyFill} stroke={p.deep} strokeWidth="1.9" />
            {/* Lid */}
            <path d="M20 24 Q32 16 44 24 Z" fill={rimFill} stroke={p.deep} strokeWidth="1.5" strokeLinejoin="round" />
            <circle cx="32" cy="17.5" r="3" fill={rimFill} stroke={p.deep} strokeWidth="1.3" />
            {/* Mint leaf emblem */}
            <circle cx="32" cy="38" r="8.5" fill="#FFFFFF" fillOpacity="0.56" />
            <path
              d="M32 30 C38 33 39 40 32 45 C25 40 26 33 32 30 Z"
              fill={p.primary}
              stroke="#FFFFFF"
              strokeWidth="1.1"
            />
            <path d="M32 32 L32 44 M32 36 L35.5 34 M32 39 L28.5 37" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" />
            {/* Dewdrop top */}
            <path d="M32 5 C35 9.5 35 12.5 32 13.5 C29 12.5 29 9.5 32 5 Z" fill="#D8FFF4" stroke={p.deep} strokeWidth="1" />
          </>
        );

      case 'lavender':
        // Faceted crystal prism flask with floating crystal shard
        return (
          <>
            <path d="M23 51 L41 51 L43 55 L21 55 Z" fill={rimFill} stroke={p.deep} strokeWidth="1.2" strokeLinejoin="round" />
            {/* Hexagonal faceted crystal body */}
            <polygon
              points="32,16 48,26 46,44 32,52 18,44 16,26"
              fill={bodyFill}
              stroke={p.deep}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Facet lines */}
            <path
              d="M32 16 L32 52 M16 26 L48 26 M18 44 L46 44"
              stroke="#FFFFFF"
              strokeOpacity="0.34"
              strokeWidth="1.1"
            />
            {/* Golden neck */}
            <rect x="26" y="13" width="12" height="5" rx="2" fill={rimFill} stroke={p.deep} strokeWidth="1.3" />
            {/* Astral star emblem */}
            <circle cx="32" cy="35" r="8.5" fill="#FFFFFF" fillOpacity="0.54" />
            <path
              d="M32 27 L34.6 32.4 L40 35 L34.6 37.6 L32 43 L29.4 37.6 L24 35 L29.4 32.4 Z"
              fill={p.primary}
              stroke="#FFFFFF"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            {/* Floating amethyst shard */}
            <polygon points="32,3 35.5,8.5 32,12 28.5,8.5" fill={p.secondary} stroke={p.deep} strokeWidth="1" />
          </>
        );

      case 'peach':
        // Patisserie scalloped jar / cloche with macaron-peach emblem
        return (
          <>
            <ellipse cx="32" cy="52" rx="17" ry="4" fill={rimFill} stroke={p.deep} strokeWidth="1.3" />
            {/* Rounded dome jar */}
            <path
              d="M15 44 C14 27 21 18 32 18 C43 18 50 27 49 44 C49 49 42 52 32 52 C22 52 15 49 15 44 Z"
              fill={bodyFill}
              stroke={p.deep}
              strokeWidth="1.9"
            />
            {/* Scalloped bakery rim */}
            <path
              d="M16 25 Q20 29 24 25 Q28 29 32 25 Q36 29 40 25 Q44 29 48 25"
              fill="none"
              stroke="#FFF6E8"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Dome knob */}
            <circle cx="32" cy="14" r="4" fill={rimFill} stroke={p.deep} strokeWidth="1.3" />
            {/* Peach emblem */}
            <circle cx="32" cy="38" r="8.5" fill="#FFFFFF" fillOpacity="0.58" />
            <path
              d="M32 32 C37 31 39 36 37 41 C35 44 32 45 32 45 C32 45 29 44 27 41 C25 36 27 31 32 32 Z"
              fill={p.primary}
              stroke="#FFFFFF"
              strokeWidth="1.1"
            />
            <path d="M32 32 Q36 28 39 31" fill="none" stroke="#68B886" strokeWidth="1.8" strokeLinecap="round" />
            {/* Berry spark */}
            <circle cx="32" cy="7" r="3" fill={p.accent} stroke={p.deep} strokeWidth="0.9" />
          </>
        );

      case 'sky':
        // Celestial lantern with winged side scrolls, cloud emblem & crescent moon
        return (
          <>
            <path d="M23 51 L41 51 L43 55 L21 55 Z" fill={rimFill} stroke={p.deep} strokeWidth="1.2" strokeLinejoin="round" />
            {/* Winged handles */}
            <path d="M15 33 Q6 25 10 21 Q14 24 16 29" fill={rimFill} stroke={p.deep} strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M49 33 Q58 25 54 21 Q50 24 48 29" fill={rimFill} stroke={p.deep} strokeWidth="1.3" strokeLinejoin="round" />
            {/* Lantern sphere */}
            <circle cx="32" cy="35" r="16.5" fill={bodyFill} stroke={p.deep} strokeWidth="1.9" />
            {/* Gold meridian ring */}
            <ellipse cx="32" cy="35" rx="16.5" ry="5.5" fill="none" stroke={rimFill} strokeWidth="1.7" strokeOpacity="0.85" />
            {/* Cloud emblem */}
            <circle cx="32" cy="35" r="8.5" fill="#FFFFFF" fillOpacity="0.55" />
            <path
              d="M25.5 38.5 H38.5 C40 38.5 40.5 36.2 38.8 35.4 C38.7 32.8 36.2 31.4 34 32.3 C32.6 30.6 29.4 31.2 28.8 33.4 C26.6 33.6 25.5 35.4 25.5 38.5 Z"
              fill={p.primary}
              stroke="#FFFFFF"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            {/* Crescent moon on top */}
            <path
              d="M34.5 5.5 A5.5 5.5 0 1 0 34.5 15.5 A4.2 4.2 0 1 1 34.5 5.5 Z"
              fill="#FFE9A3"
              stroke={p.deep}
              strokeWidth="0.9"
            />
          </>
        );

      case 'amber':
        // Warm glowing honey/amber lantern with butterfly emblem & firefly
        return (
          <>
            <path d="M21 51 L43 51 L45 55 L19 55 Z" fill={rimFill} stroke={p.deep} strokeWidth="1.2" strokeLinejoin="round" />
            {/* Lantern top cap & arch */}
            <path d="M22 17 Q32 7 42 17" fill="none" stroke={rimFill} strokeWidth="2.4" strokeLinecap="round" />
            <rect x="20" y="16" width="24" height="4.5" rx="2.2" fill={rimFill} stroke={p.deep} strokeWidth="1.3" />
            {/* Tapered lantern glass */}
            <path
              d="M21 20.5 L43 20.5 L47 44 C47 49 41 51 32 51 C23 51 17 49 17 44 Z"
              fill={bodyFill}
              stroke={p.deep}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Butterfly emblem */}
            <circle cx="32" cy="36" r="8.8" fill="#FFFFFF" fillOpacity="0.56" />
            <path
              d="M32 36 C28 30 23 31 24 36 C25 40 29 40 32 37 C35 40 39 40 40 36 C41 31 36 30 32 36 Z"
              fill={p.primary}
              stroke="#FFFFFF"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <line x1="32" y1="31" x2="32" y2="41" stroke={p.deep} strokeWidth="1.3" strokeLinecap="round" />
            {/* Glowing firefly dot */}
            <circle cx="32" cy="8" r="3.2" fill="#FFF2A8" stroke={p.deep} strokeWidth="0.9" />
          </>
        );

      case 'ocean':
        // Pearlescent amphora with wave-scroll handles, scallop shell & pearl
        return (
          <>
            <path d="M22 50 L42 50 L45 55 L19 55 Z" fill={rimFill} stroke={p.deep} strokeWidth="1.2" strokeLinejoin="round" />
            {/* Scroll handles */}
            <path d="M19 25 C10 23 9 36 17 39" fill="none" stroke={rimFill} strokeWidth="3" strokeLinecap="round" />
            <path d="M45 25 C54 23 55 36 47 39" fill="none" stroke={rimFill} strokeWidth="3" strokeLinecap="round" />
            {/* Amphora vase */}
            <path
              d="M24 17 L40 17 L39 22 C47 26 50 35 46 44 C43 49 38 51 32 51 C26 51 21 49 18 44 C14 35 17 26 25 22 Z"
              fill={bodyFill}
              stroke={p.deep}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <ellipse cx="32" cy="17" rx="9" ry="3" fill={rimFill} stroke={p.deep} strokeWidth="1.3" />
            {/* Scallop shell emblem */}
            <circle cx="32" cy="36" r="8.5" fill="#FFFFFF" fillOpacity="0.56" />
            <path
              d="M24.5 38 C25 31.5 28.5 29.5 32 29.5 C35.5 29.5 39 31.5 39.5 38 L32 42.5 Z"
              fill={p.primary}
              stroke="#FFFFFF"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <path d="M32 30 L32 41 M28.5 31.5 L31 40.5 M35.5 31.5 L33 40.5" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
            {/* Floating pearl */}
            <circle cx="32" cy="8.5" r="4" fill="#FFF9F5" stroke={p.deep} strokeWidth="1.1" />
            <circle cx="30.8" cy="7.3" r="1.2" fill="#FFFFFF" />
          </>
        );

      case 'forest':
        // Woodland terrarium house with leafy ears & acorn emblem
        return (
          <>
            <path d="M20 50 L44 50 L46 55 L18 55 Z" fill={rimFill} stroke={p.deep} strokeWidth="1.2" strokeLinejoin="round" />
            {/* Side sprout leaves */}
            <path d="M16 33 C9 29 9 23 15 24 C17 25 18 29 16 33 Z" fill={p.secondary} stroke={p.deep} strokeWidth="1.3" />
            <path d="M48 33 C55 29 55 23 49 24 C47 25 46 29 48 33 Z" fill={p.secondary} stroke={p.deep} strokeWidth="1.3" />
            {/* Terrarium peaked house body */}
            <path
              d="M32 14 L48 25 L47 45 C47 49 41 51 32 51 C23 51 17 49 17 45 L16 25 Z"
              fill={bodyFill}
              stroke={p.deep}
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Roof trim */}
            <path d="M15 26 L32 14 L49 26" fill="none" stroke={rimFill} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            {/* Acorn emblem */}
            <circle cx="32" cy="36" r="8.5" fill="#FFFFFF" fillOpacity="0.56" />
            <path d="M26.5 34.5 Q32 30 37.5 34.5 Z" fill={p.deep} stroke="#FFFFFF" strokeWidth="0.9" />
            <path d="M27.5 34.5 C27.5 40 30 43 32 43.5 C34 43 36.5 40 36.5 34.5 Z" fill={p.primary} stroke="#FFFFFF" strokeWidth="1" />
            {/* Top sprout */}
            <path d="M32 13 L32 7 M32 9 Q36 6 38 9 M32 10 Q28 7 26 10" fill="none" stroke={p.deep} strokeWidth="1.5" strokeLinecap="round" />
          </>
        );

      case 'sakura':
      default:
        // Classic porcelain sakura vase with 5-petal blossom emblem
        return (
          <>
            <path d="M21 50 L43 50 L45 55 L19 55 Z" fill={rimFill} stroke={p.deep} strokeWidth="1.2" strokeLinejoin="round" />
            <path
              d="M14 40 C12 24 22 15 32 15 C42 15 52 24 50 40 C49 48 42 51 32 51 C22 51 15 48 14 40 Z"
              fill={bodyFill}
              stroke={p.deep}
              strokeWidth="1.9"
            />
            <path d="M14 31 Q7 32 9 39 Q11 43 16 42" fill="none" stroke={rimFill} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M50 31 Q57 32 55 39 Q53 43 48 42" fill="none" stroke={rimFill} strokeWidth="3.2" strokeLinecap="round" />
            <ellipse cx="32" cy="17" rx="11" ry="4" fill={rimFill} stroke={p.deep} strokeWidth="1.4" />
            <ellipse cx="32" cy="16.5" rx="7.5" ry="2.4" fill={p.deep} fillOpacity="0.4" />
            {/* 5-petal sakura flower emblem */}
            <circle cx="32" cy="35" r="9" fill="#FFFFFF" fillOpacity="0.55" />
            <g fill={p.primary} stroke="#FFFFFF" strokeWidth="0.9">
              <circle cx="32" cy="30" r="3.2" />
              <circle cx="36.8" cy="33.5" r="3.2" />
              <circle cx="35" cy="39" r="3.2" />
              <circle cx="29" cy="39" r="3.2" />
              <circle cx="27.2" cy="33.5" r="3.2" />
            </g>
            <circle cx="32" cy="35" r="2.3" fill="#FFF3B8" />
            {/* Floating blossom spark */}
            <path
              d="M32 4 L33.8 8.5 L38.5 10 L33.8 11.5 L32 16 L30.2 11.5 L25.5 10 L30.2 8.5 Z"
              fill="#FFF5C4"
              stroke={p.deep}
              strokeWidth="0.9"
            />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="1" y2="1">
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
      <ellipse cx="32" cy="55.5" rx="19" ry="4.5" fill={p.glow} />

      {renderVessel()}

      {/* Highlight sweep */}
      <path
        d="M21 26 C18.5 31 18.5 37 21 42"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeOpacity="0.65"
        strokeLinecap="round"
        fill="none"
      />

      {/* Rare procedural generator crown-star badge */}
      {branch.isProcedural && (
        <g>
          <circle cx="51" cy="14" r="6.5" fill="#FFF7D6" stroke="#C98E2C" strokeWidth="1.3" />
          <path
            d="M51 9.5 L52.3 12.6 L55.5 14 L52.3 15.4 L51 18.5 L49.7 15.4 L46.5 14 L49.7 12.6 Z"
            fill="#E2A434"
          />
        </g>
      )}
    </svg>
  );
});

GeneratorArtwork.displayName = 'GeneratorArtwork';
