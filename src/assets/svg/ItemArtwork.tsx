import React, { useId } from 'react';
import { getBranchDefinition, getRankInfo } from '../../config/branches';
import type { BaseBranchId, BranchPalette } from '../../types/game';

interface ItemArtworkProps {
  branchId: string;
  tier: number;
  size?: number | string;
  silhouette?: boolean;
  showRankBadge?: boolean;
  className?: string;
}

function renderFamilyForm(
  family: BaseBranchId,
  formIndex: number,
  p: BranchPalette,
  gid: string,
): React.ReactNode {
  const g1 = `url(#${gid}-g1)`;
  const g2 = `url(#${gid}-g2)`;
  const g3 = `url(#${gid}-g3)`;
  const stroke = p.deep;

  switch (family) {
    case 'sakura':
      switch (formIndex) {
        case 0: // Семечко
          return (
            <g>
              <ellipse cx="32" cy="48" rx="14" ry="5" fill={p.glow} />
              <path
                d="M32 18 C43 24 46 39 32 49 C18 39 21 24 32 18 Z"
                fill={g1}
                stroke={stroke}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path d="M28 27 C27 33 27 38 30 43" stroke="#FFF" strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <circle cx="29" cy="25" r="2.2" fill="#FFF" fillOpacity="0.8" />
            </g>
          );
        case 1: // Росток
          return (
            <g>
              <ellipse cx="32" cy="52" rx="14" ry="4.5" fill={p.glow} />
              <path d="M32 51 Q31 37 32 27" stroke={p.accent} strokeWidth="3.5" strokeLinecap="round" fill="none" />
              <path d="M32 37 C21 37 15 29 16 22 C24 22 31 27 32 37 Z" fill={p.accent} stroke={stroke} strokeWidth="1.4" />
              <path d="M32 33 C43 32 49 24 48 16 C40 16 33 22 32 33 Z" fill={g1} stroke={stroke} strokeWidth="1.4" />
              <circle cx="32" cy="22" r="4.5" fill={g2} stroke={stroke} strokeWidth="1.2" />
            </g>
          );
        case 2: // Бутон сакуры
          return (
            <g>
              <ellipse cx="32" cy="52" rx="14" ry="4.5" fill={p.glow} />
              <path d="M32 52 Q33 43 32 38" stroke={p.accent} strokeWidth="3.5" strokeLinecap="round" />
              <path d="M24 41 C20 33 25 22 32 14 C39 22 44 33 40 41 Z" fill={g1} stroke={stroke} strokeWidth="1.6" />
              <path d="M22 40 C26 43 38 43 42 40 C38 34 26 34 22 40 Z" fill={p.accent} stroke={stroke} strokeWidth="1.4" />
              <path d="M28 24 C29 29 29 33 31 36" stroke="#FFF" strokeOpacity="0.6" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            </g>
          );
        case 3: // Пион
          return (
            <g>
              <ellipse cx="32" cy="53" rx="16" ry="4.5" fill={p.glow} />
              <ellipse cx="20" cy="44" rx="8" ry="4.5" transform="rotate(-28 20 44)" fill={p.accent} />
              <ellipse cx="44" cy="44" rx="8" ry="4.5" transform="rotate(28 44 44)" fill={p.accent} />
              <circle cx="32" cy="22" r="10" fill={g1} />
              <circle cx="42" cy="28" r="10" fill={g1} />
              <circle cx="39" cy="40" r="10" fill={g1} />
              <circle cx="25" cy="40" r="10" fill={g1} />
              <circle cx="22" cy="28" r="10" fill={g1} />
              <circle cx="32" cy="31" r="11" fill={g2} stroke={stroke} strokeWidth="1.2" />
              <circle cx="32" cy="31" r="5" fill="#FFE6A3" stroke="#E0A545" strokeWidth="1" />
              <circle cx="29" cy="28" r="1.8" fill="#FFF" fillOpacity="0.9" />
            </g>
          );
        case 4: // Букет
          return (
            <g>
              <ellipse cx="32" cy="55" rx="16" ry="4" fill={p.glow} />
              <path d="M21 31 L32 54 L43 31 Z" fill={p.light} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M25 40 Q32 43 39 40" stroke={p.primary} strokeWidth="3.5" strokeLinecap="round" fill="none" />
              <circle cx="24" cy="24" r="8" fill={g1} stroke={stroke} strokeWidth="1.2" />
              <circle cx="40" cy="24" r="8" fill={g1} stroke={stroke} strokeWidth="1.2" />
              <circle cx="32" cy="18" r="9" fill={g2} stroke={stroke} strokeWidth="1.3" />
              <circle cx="32" cy="28" r="7.5" fill={g3} stroke={stroke} strokeWidth="1.2" />
              <circle cx="32" cy="18" r="3" fill="#FFE6A3" />
              <circle cx="24" cy="24" r="2.2" fill="#FFE6A3" />
              <circle cx="40" cy="24" r="2.2" fill="#FFE6A3" />
            </g>
          );
        case 5: // Цветущий бонсай
          return (
            <g>
              <path d="M19 45 L45 45 L41 55 L23 55 Z" fill={g3} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
              <rect x="17" y="42" width="30" height="4.5" rx="2.2" fill={p.light} stroke={stroke} strokeWidth="1.3" />
              <path d="M32 43 Q29 35 34 29 T28 21" stroke="#8C5A4F" strokeWidth="4.2" strokeLinecap="round" fill="none" />
              <path d="M33 34 Q40 31 44 26" stroke="#8C5A4F" strokeWidth="3" strokeLinecap="round" fill="none" />
              <circle cx="23" cy="24" r="9.5" fill={g1} stroke={stroke} strokeWidth="1.1" />
              <circle cx="33" cy="17" r="10.5" fill={g2} stroke={stroke} strokeWidth="1.1" />
              <circle cx="44" cy="24" r="8.5" fill={g1} stroke={stroke} strokeWidth="1.1" />
              <circle cx="29" cy="15" r="2.5" fill="#FFF" fillOpacity="0.8" />
            </g>
          );
        case 6: // Цветочный венок
          return (
            <g>
              <circle cx="32" cy="32" r="18" fill="none" stroke={p.accent} strokeWidth="6" />
              <circle cx="32" cy="32" r="18" fill="none" stroke={stroke} strokeWidth="1.2" strokeDasharray="3 4" strokeOpacity="0.4" />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const cx = 32 + Math.cos(rad) * 18;
                const cy = 32 + Math.sin(rad) * 18;
                return (
                  <g key={deg}>
                    <circle cx={cx} cy={cy} r="6.8" fill={deg % 120 === 0 ? g1 : g2} stroke={stroke} strokeWidth="1.1" />
                    <circle cx={cx} cy={cy} r="2.2" fill="#FFE6A3" />
                  </g>
                );
              })}
            </g>
          );
        case 7: // Хрустальная оранжерея
          return (
            <g>
              <path d="M12 52 L52 52 L49 57 L15 57 Z" fill={p.accent} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
              <path
                d="M16 52 L16 28 Q32 6 48 28 L48 52 Z"
                fill={g2}
                fillOpacity="0.58"
                stroke={stroke}
                strokeWidth="1.8"
              />
              <path d="M32 10 L32 52 M16 32 L48 32" stroke="#FFF" strokeWidth="1.5" strokeOpacity="0.8" />
              <path d="M23 19 Q32 14 41 19" stroke="#FFF" strokeWidth="1.2" strokeOpacity="0.7" fill="none" />
              <circle cx="32" cy="38" r="8" fill={g1} stroke={stroke} strokeWidth="1.2" />
              <circle cx="24" cy="43" r="5" fill={p.secondary} />
              <circle cx="40" cy="43" r="5" fill={p.secondary} />
              <circle cx="32" cy="10" r="3" fill="#FFE6A3" stroke={stroke} strokeWidth="1" />
            </g>
          );
        case 8: // Арка цветения
          return (
            <g>
              <path d="M14 54 L14 30 A18 18 0 0 1 50 30 L50 54" fill="none" stroke={p.accent} strokeWidth="6" strokeLinecap="round" />
              <path d="M14 54 L14 30 A18 18 0 0 1 50 30 L50 54" fill="none" stroke={stroke} strokeWidth="1.4" />
              <path d="M10 54 L20 54 M44 54 L54 54" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
              {[180, 225, 270, 315, 0].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const cx = 32 + Math.cos(rad) * 18;
                const cy = 30 + Math.sin(rad) * 18;
                return (
                  <g key={deg}>
                    <circle cx={cx} cy={cy} r="6.2" fill={g1} stroke={stroke} strokeWidth="1.1" />
                    <circle cx={cx} cy={cy} r="2" fill="#FFE6A3" />
                  </g>
                );
              })}
              <circle cx="32" cy="44" r="4" fill={g2} stroke={stroke} strokeWidth="1" />
            </g>
          );
        case 9: // Садовый павильон
          return (
            <g>
              <rect x="13" y="49" width="38" height="5" rx="2.5" fill={p.light} stroke={stroke} strokeWidth="1.4" />
              <path d="M19 49 L19 29 M32 49 L32 29 M45 49 L45 29" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
              <path d="M10 30 Q32 10 54 30 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M16 30 Q32 17 48 30" fill="none" stroke="#FFF" strokeOpacity="0.65" strokeWidth="1.5" />
              <circle cx="32" cy="14" r="4" fill="#FFE6A3" stroke={stroke} strokeWidth="1.2" />
              <circle cx="25" cy="41" r="4.5" fill={g2} stroke={stroke} strokeWidth="1" />
              <circle cx="39" cy="41" r="4.5" fill={g2} stroke={stroke} strokeWidth="1" />
            </g>
          );
        case 10: // Лунная роща
          return (
            <g>
              <circle cx="32" cy="30" r="21" fill={p.glow} />
              <path d="M40 12 A15 15 0 1 0 43 38 A11.5 11.5 0 1 1 40 12 Z" fill="#FFF4C9" stroke={stroke} strokeWidth="1.3" />
              <path d="M14 52 Q32 42 50 52 Z" fill={p.accent} stroke={stroke} strokeWidth="1.4" />
              <path d="M22 48 L22 33 M42 48 L42 35" stroke="#8C5A4F" strokeWidth="3" strokeLinecap="round" />
              <circle cx="22" cy="29" r="9" fill={g1} stroke={stroke} strokeWidth="1.2" />
              <circle cx="42" cy="31" r="7.5" fill={g2} stroke={stroke} strokeWidth="1.2" />
              <circle cx="32" cy="24" r="2.2" fill="#FFF" />
            </g>
          );
        default: // Вечный сад сакуры
          return (
            <g>
              <circle cx="32" cy="32" r="24" fill={p.glow} />
              <ellipse cx="32" cy="52" rx="22" ry="6" fill={p.accent} stroke={stroke} strokeWidth="1.5" />
              <path d="M32 50 Q29 38 33 28" stroke="#7A4C43" strokeWidth="4.6" strokeLinecap="round" fill="none" />
              <path d="M31 38 Q21 34 15 28 M32 34 Q42 30 48 25" stroke="#7A4C43" strokeWidth="3" strokeLinecap="round" fill="none" />
              <circle cx="17" cy="25" r="9.5" fill={g1} stroke={stroke} strokeWidth="1.2" />
              <circle cx="47" cy="24" r="9.5" fill={g1} stroke={stroke} strokeWidth="1.2" />
              <circle cx="32" cy="18" r="12" fill={g2} stroke={stroke} strokeWidth="1.3" />
              <circle cx="32" cy="18" r="4.2" fill="#FFE6A3" stroke="#E0A545" strokeWidth="1" />
              <path d="M32 3 L34 8 L39 9 L34 10 L32 15 L30 10 L25 9 L30 8 Z" fill="#FFF7CA" stroke={stroke} strokeWidth="0.9" />
            </g>
          );
      }

    case 'mint':
      switch (formIndex) {
        case 0: // Капля росы
          return (
            <g>
              <ellipse cx="32" cy="52" rx="12" ry="4" fill={p.glow} />
              <path d="M32 12 C45 27 48 40 32 50 C16 40 19 27 32 12 Z" fill={g1} stroke={stroke} strokeWidth="1.7" />
              <path d="M26 30 C25 36 26 41 29 44" stroke="#FFF" strokeOpacity="0.8" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            </g>
          );
        case 1: // Листик мяты
          return (
            <g>
              <ellipse cx="32" cy="52" rx="14" ry="4" fill={p.glow} />
              <path d="M18 48 C14 30 28 14 48 14 C48 34 34 48 18 48 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M16 50 L42 20" stroke={stroke} strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M26 39 L24 31 M33 32 L41 32 M31 28 L30 22" stroke="#FFF" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" />
            </g>
          );
        case 2: // Чайная заварка
          return (
            <g>
              <ellipse cx="32" cy="52" rx="15" ry="4.5" fill={p.glow} />
              <path d="M32 50 Q31 35 32 23" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <path d="M32 38 C20 38 14 29 17 21 C25 22 31 28 32 38 Z" fill={g1} stroke={stroke} strokeWidth="1.4" />
              <path d="M32 34 C44 33 49 24 46 16 C38 18 33 24 32 34 Z" fill={g2} stroke={stroke} strokeWidth="1.4" />
              <circle cx="32" cy="18" r="4.5" fill={p.accent} stroke={stroke} strokeWidth="1.2" />
            </g>
          );
        case 3: // Чашка матча
          return (
            <g>
              <ellipse cx="32" cy="50" rx="20" ry="5" fill={p.light} stroke={stroke} strokeWidth="1.5" />
              <path d="M16 27 L48 27 L44 46 Q32 52 20 46 Z" fill="#FFFDF9" stroke={stroke} strokeWidth="1.7" />
              <ellipse cx="32" cy="27" rx="16" ry="5" fill={g1} stroke={stroke} strokeWidth="1.4" />
              <path d="M47 31 Q55 31 53 39 Q51 44 44 43" fill="none" stroke={stroke} strokeWidth="2.2" />
              <path d="M26 19 Q24 14 27 11 M34 18 Q32 13 35 9" stroke={p.secondary} strokeWidth="2" strokeLinecap="round" fill="none" />
            </g>
          );
        case 4: // Фарфоровый чайник
          return (
            <g>
              <ellipse cx="32" cy="53" rx="18" ry="4.5" fill={p.glow} />
              <path d="M16 34 Q8 28 11 23 Q15 24 19 29" fill={g2} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M46 29 Q55 29 54 38 Q52 45 44 44" fill="none" stroke={stroke} strokeWidth="2.8" />
              <ellipse cx="32" cy="36" rx="16" ry="15" fill={g1} stroke={stroke} strokeWidth="1.7" />
              <ellipse cx="32" cy="22" rx="9" ry="3.5" fill={p.light} stroke={stroke} strokeWidth="1.5" />
              <circle cx="32" cy="17" r="3" fill={p.accent} stroke={stroke} strokeWidth="1.2" />
              <path d="M22 36 Q32 42 42 36" stroke="#FFF" strokeOpacity="0.65" strokeWidth="2" fill="none" />
            </g>
          );
        case 5: // Лунный настой
          return (
            <g>
              <ellipse cx="32" cy="54" rx="16" ry="4" fill={p.glow} />
              <rect x="27" y="13" width="10" height="8" rx="2" fill={p.accent} stroke={stroke} strokeWidth="1.4" />
              <circle cx="32" cy="36" r="16" fill={g2} stroke={stroke} strokeWidth="1.8" />
              <path d="M18 36 A14 14 0 0 0 46 36 Z" fill={g1} />
              <path d="M35 28 A6 6 0 1 0 38 38 A4.8 4.8 0 1 1 35 28 Z" fill="#FFF7D4" />
              <circle cx="24" cy="29" r="2.2" fill="#FFF" fillOpacity="0.85" />
            </g>
          );
        case 6: // Изумрудный флакон
          return (
            <g>
              <path d="M25 11 L39 11 L36 18 L28 18 Z" fill={p.accent} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M28 18 L36 18 L48 34 L32 54 L16 34 Z" fill={g1} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M28 18 L32 54 L16 34 Z" fill="#FFF" fillOpacity="0.22" />
              <path d="M22 34 L42 34 L32 47 Z" fill={g2} />
              <circle cx="32" cy="33" r="3.5" fill="#FFF" fillOpacity="0.8" />
            </g>
          );
        case 7: // Эликсир гармонии
          return (
            <g>
              <circle cx="32" cy="35" r="22" fill={p.glow} />
              <path d="M27 10 L37 10 L35 18 L29 18 Z" fill={p.accent} stroke={stroke} strokeWidth="1.4" />
              <circle cx="32" cy="36" r="17" fill={g1} stroke={stroke} strokeWidth="1.8" />
              <ellipse cx="32" cy="36" rx="22" ry="6" transform="rotate(-18 32 36)" fill="none" stroke={p.accent} strokeWidth="2.6" />
              <path d="M24 31 C28 25 36 25 40 31" stroke="#FFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <circle cx="32" cy="38" r="5" fill="#FFF7D6" stroke={stroke} strokeWidth="1.2" />
            </g>
          );
        case 8: // Чайная беседка
          return (
            <g>
              <rect x="13" y="49" width="38" height="5" rx="2.5" fill={p.accent} stroke={stroke} strokeWidth="1.3" />
              <path d="M20 49 L20 31 M44 49 L44 31" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
              <path d="M9 32 L32 13 L55 32 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M16 26 L48 26" stroke="#FFF" strokeOpacity="0.55" strokeWidth="1.6" />
              <ellipse cx="32" cy="43" rx="8" ry="6" fill={g2} stroke={stroke} strokeWidth="1.4" />
              <circle cx="32" cy="12" r="3.2" fill={p.accent} stroke={stroke} strokeWidth="1.1" />
            </g>
          );
        case 9: // Изумрудный родник
          return (
            <g>
              <ellipse cx="32" cy="46" rx="22" ry="8" fill={g1} stroke={stroke} strokeWidth="1.6" />
              <ellipse cx="32" cy="45" rx="15" ry="5" fill="#D4FAF0" />
              <path d="M24 44 C22 28 29 18 32 11 C35 18 42 28 40 44" fill={g2} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M28 40 C28 31 30 24 32 19" stroke="#FFF" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              <circle cx="19" cy="36" r="3" fill="#FFF" fillOpacity="0.8" />
              <circle cx="45" cy="33" r="2.5" fill="#FFF" fillOpacity="0.8" />
            </g>
          );
        case 10: // Нефритовый фонтан
          return (
            <g>
              <ellipse cx="32" cy="51" rx="21" ry="5.5" fill={g1} stroke={stroke} strokeWidth="1.6" />
              <rect x="28" y="34" width="8" height="16" fill={p.accent} stroke={stroke} strokeWidth="1.3" />
              <ellipse cx="32" cy="34" rx="15" ry="4.5" fill={g2} stroke={stroke} strokeWidth="1.5" />
              <path d="M32 34 Q18 16 14 48 M32 34 Q46 16 50 48 M32 34 Q32 8 32 18" fill="none" stroke="#BDF7E6" strokeWidth="3" strokeLinecap="round" />
              <circle cx="32" cy="14" r="3.5" fill="#FFF" stroke={stroke} strokeWidth="1" />
            </g>
          );
        default: // Храм росы и мяты
          return (
            <g>
              <circle cx="32" cy="32" r="23" fill={p.glow} />
              <path d="M12 52 L52 52 L49 56 L15 56 Z" fill={p.accent} stroke={stroke} strokeWidth="1.3" />
              <path d="M16 52 L16 32 Q32 8 48 32 L48 52 Z" fill={g2} stroke={stroke} strokeWidth="1.8" />
              <path d="M22 52 L22 36 Q32 22 42 36 L42 52 Z" fill={g1} stroke={stroke} strokeWidth="1.4" />
              <circle cx="32" cy="36" r="6" fill="#FFF6CE" stroke={stroke} strokeWidth="1.2" />
              <path d="M32 6 L34 11 L39 12 L34 13 L32 18 L30 13 L25 12 L30 11 Z" fill={p.accent} stroke={stroke} strokeWidth="0.9" />
            </g>
          );
      }

    case 'lavender':
      switch (formIndex) {
        case 0: // Осколок
          return (
            <g>
              <ellipse cx="32" cy="52" rx="13" ry="4" fill={p.glow} />
              <path d="M32 14 L44 33 L32 50 L20 33 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M32 14 L32 50 L20 33 Z" fill="#FFF" fillOpacity="0.3" />
            </g>
          );
        case 1: // Кварц
          return (
            <g>
              <ellipse cx="32" cy="52" rx="15" ry="4" fill={p.glow} />
              <path d="M32 10 L43 22 L40 49 L24 49 L21 22 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M32 10 L32 49 L24 49 L21 22 Z" fill="#FFF" fillOpacity="0.28" />
              <path d="M27 20 L37 20" stroke="#FFF" strokeOpacity="0.7" strokeWidth="1.6" />
            </g>
          );
        case 2: // Друза
          return (
            <g>
              <ellipse cx="32" cy="53" rx="19" ry="4.5" fill={p.glow} />
              <path d="M16 49 L14 27 L23 19 L29 49 Z" fill={g2} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M48 49 L50 28 L41 20 L35 49 Z" fill={g2} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M25 50 L23 20 L32 10 L41 20 L39 50 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M32 10 L32 50 L25 50 L23 20 Z" fill="#FFF" fillOpacity="0.25" />
            </g>
          );
        case 3: // Огранённый аметист
          return (
            <g>
              <path d="M20 18 L44 18 L52 30 L32 53 L12 30 Z" fill={g1} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M20 18 L32 30 L44 18 M12 30 L52 30 M24 30 L32 53 L40 30" stroke="#FFF" strokeWidth="1.4" strokeOpacity="0.75" fill="none" />
              <path d="M20 18 L24 30 L32 18 Z" fill="#FFF" fillOpacity="0.45" />
            </g>
          );
        case 4: // Диадема
          return (
            <g>
              <ellipse cx="32" cy="49" rx="19" ry="4" fill={p.glow} />
              <path d="M12 43 Q32 50 52 43 L48 26 L39 34 L32 17 L25 34 L16 26 Z" fill={g2} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="32" cy="17" r="3.8" fill={p.accent} stroke={stroke} strokeWidth="1.1" />
              <circle cx="32" cy="34" r="4.2" fill={g1} stroke={stroke} strokeWidth="1.1" />
              <circle cx="16" cy="26" r="2.5" fill={p.accent} />
              <circle cx="48" cy="26" r="2.5" fill={p.accent} />
            </g>
          );
        case 5: // Астральная сфера
          return (
            <g>
              <ellipse cx="32" cy="54" rx="13" ry="4" fill={p.glow} />
              <path d="M23 52 L41 52 L37 46 L27 46 Z" fill={p.accent} stroke={stroke} strokeWidth="1.4" />
              <circle cx="32" cy="30" r="16" fill={g1} stroke={stroke} strokeWidth="1.7" />
              <ellipse cx="32" cy="30" rx="22" ry="7" transform="rotate(-22 32 30)" fill="none" stroke="#FFE9A8" strokeWidth="2.4" />
              <circle cx="26" cy="24" r="3" fill="#FFF" fillOpacity="0.85" />
              <circle cx="39" cy="35" r="2" fill="#FFF" fillOpacity="0.7" />
            </g>
          );
        case 6: // Хрустальный скипетр
          return (
            <g>
              <line x1="16" y1="52" x2="42" y2="26" stroke={stroke} strokeWidth="4.2" strokeLinecap="round" />
              <line x1="16" y1="52" x2="42" y2="26" stroke="#F6D98B" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="44" cy="22" r="12" fill="none" stroke="#F6D98B" strokeWidth="2.5" />
              <path d="M44 12 L52 22 L44 32 L36 22 Z" fill={g1} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
              <circle cx="42" cy="19" r="2" fill="#FFF" fillOpacity="0.9" />
            </g>
          );
        case 7: // Корона сумерек
          return (
            <g>
              <circle cx="32" cy="32" r="22" fill={p.glow} />
              <path d="M12 45 L14 23 L24 31 L32 14 L40 31 L50 23 L52 45 Q32 51 12 45 Z" fill={g1} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M12 41 Q32 46 52 41" stroke="#FFE9A8" strokeWidth="3" fill="none" />
              <circle cx="32" cy="30" r="4.5" fill={p.accent} stroke="#FFF" strokeWidth="1.3" />
              <circle cx="32" cy="14" r="3" fill="#FFE9A8" stroke={stroke} strokeWidth="1" />
              <circle cx="14" cy="23" r="2.6" fill="#FFE9A8" stroke={stroke} strokeWidth="1" />
              <circle cx="50" cy="23" r="2.6" fill="#FFE9A8" stroke={stroke} strokeWidth="1" />
            </g>
          );
        case 8: // Лавандовый фонарь
          return (
            <g>
              <circle cx="32" cy="35" r="19" fill={p.glow} />
              <path d="M26 15 Q32 8 38 15" fill="none" stroke={stroke} strokeWidth="2.2" />
              <path d="M21 15 L43 15 L47 23 L17 23 Z" fill={p.accent} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M19 23 L45 23 L41 48 L23 48 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M32 27 L39 35 L32 43 L25 35 Z" fill="#FFF7D8" stroke={stroke} strokeWidth="1.1" />
              <rect x="20" y="48" width="24" height="5" rx="2" fill={stroke} />
            </g>
          );
        case 9: // Аметистовый обелиск
          return (
            <g>
              <ellipse cx="32" cy="54" rx="18" ry="4.5" fill={p.glow} />
              <rect x="18" y="49" width="28" height="6" rx="2" fill={p.accent} stroke={stroke} strokeWidth="1.4" />
              <path d="M32 8 L42 22 L40 49 L24 49 L22 22 Z" fill={g1} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M32 8 L32 49 L24 49 L22 22 Z" fill="#FFF" fillOpacity="0.26" />
              <path d="M32 22 L36 29 L32 36 L28 29 Z" fill="#FFF4C9" />
            </g>
          );
        case 10: // Обсерватория снов
          return (
            <g>
              <rect x="16" y="34" width="32" height="20" rx="3" fill={g2} stroke={stroke} strokeWidth="1.6" />
              <path d="M14 34 A18 18 0 0 1 50 34 Z" fill={g1} stroke={stroke} strokeWidth="1.8" />
              <path d="M34 16 L49 8" stroke="#FFE9A8" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="32" cy="45" r="5" fill="#FFF4C9" stroke={stroke} strokeWidth="1.2" />
              <circle cx="15" cy="14" r="2.2" fill="#FFF" />
              <circle cx="52" cy="21" r="2" fill="#FFE9A8" />
            </g>
          );
        default: // Астральный венец
          return (
            <g>
              <circle cx="32" cy="32" r="24" fill={p.glow} />
              <ellipse cx="32" cy="32" rx="22" ry="9" transform="rotate(-24 32 32)" fill="none" stroke="#FFE9A8" strokeWidth="2.6" />
              <ellipse cx="32" cy="32" rx="22" ry="9" transform="rotate(24 32 32)" fill="none" stroke={p.accent} strokeWidth="2.2" />
              <path d="M32 10 L41 24 L32 54 L23 24 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="32" cy="28" r="5.5" fill="#FFF7D4" stroke={stroke} strokeWidth="1.1" />
            </g>
          );
      }

    case 'peach':
      switch (formIndex) {
        case 0: // Ягодка
          return (
            <g>
              <ellipse cx="32" cy="52" rx="13" ry="4" fill={p.glow} />
              <path d="M32 22 Q36 14 41 16" stroke="#6DB394" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <ellipse cx="27" cy="20" rx="5.5" ry="3" transform="rotate(-24 27 20)" fill="#7EC2A4" />
              <circle cx="32" cy="36" r="14" fill={g1} stroke={stroke} strokeWidth="1.7" />
              <circle cx="27" cy="31" r="3.2" fill="#FFF" fillOpacity="0.6" />
            </g>
          );
        case 1: // Макарун
          return (
            <g>
              <ellipse cx="32" cy="50" rx="19" ry="4.5" fill={p.glow} />
              <rect x="13" y="29" width="38" height="10" rx="5" fill="#FFF7EE" stroke={stroke} strokeWidth="1.5" />
              <path d="M13 30 Q13 18 32 18 Q51 18 51 30 Z" fill={g1} stroke={stroke} strokeWidth="1.7" />
              <path d="M13 38 Q13 48 32 48 Q51 48 51 38 Z" fill={g2} stroke={stroke} strokeWidth="1.7" />
              <path d="M22 24 Q32 21 42 24" stroke="#FFF" strokeOpacity="0.6" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            </g>
          );
        case 2: // Капкейк
          return (
            <g>
              <path d="M18 35 L46 35 L42 53 L22 53 Z" fill={g3} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M26 35 L27 53 M32 35 L32 53 M38 35 L37 53" stroke={stroke} strokeOpacity="0.3" strokeWidth="1.2" />
              <path d="M15 35 Q15 24 24 22 Q24 14 32 14 Q40 14 40 22 Q49 24 49 35 Z" fill="#FFF7F0" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="32" cy="14" r="4.5" fill={p.accent} stroke={stroke} strokeWidth="1.2" />
              <circle cx="24" cy="28" r="1.8" fill={p.primary} />
              <circle cx="39" cy="27" r="1.8" fill="#F2C86E" />
            </g>
          );
        case 3: // Фруктовый тарт
          return (
            <g>
              <path d="M12 33 L52 33 L47 49 L17 49 Z" fill="#E8C089" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <ellipse cx="32" cy="33" rx="20" ry="7" fill="#FFF6E6" stroke={stroke} strokeWidth="1.5" />
              <circle cx="24" cy="31" r="5" fill={g1} stroke={stroke} strokeWidth="1.1" />
              <circle cx="40" cy="31" r="5" fill={g1} stroke={stroke} strokeWidth="1.1" />
              <circle cx="32" cy="27" r="5.5" fill={p.accent} stroke={stroke} strokeWidth="1.1" />
              <ellipse cx="32" cy="36" rx="4.5" ry="3.2" fill="#7EC2A4" />
            </g>
          );
        case 4: // Ярусный торт
          return (
            <g>
              <ellipse cx="32" cy="54" rx="22" ry="4.5" fill={p.light} stroke={stroke} strokeWidth="1.4" />
              <rect x="14" y="34" width="36" height="19" rx="5" fill={g1} stroke={stroke} strokeWidth="1.7" />
              <path d="M14 38 Q20 43 26 38 Q32 43 38 38 Q44 43 50 38" fill="none" stroke="#FFF9F3" strokeWidth="4" strokeLinecap="round" />
              <rect x="21" y="19" width="22" height="16" rx="4" fill={g2} stroke={stroke} strokeWidth="1.6" />
              <circle cx="32" cy="14" r="4.5" fill={p.accent} stroke={stroke} strokeWidth="1.2" />
            </g>
          );
        case 5: // Золотой десерт
          return (
            <g>
              <path d="M23 53 L41 53 L35 45 L29 45 Z" fill="#F2C86E" stroke={stroke} strokeWidth="1.4" />
              <path d="M17 30 Q17 47 32 47 Q47 47 47 30 Z" fill="#FFF8EE" fillOpacity="0.88" stroke={stroke} strokeWidth="1.6" />
              <circle cx="26" cy="26" r="7" fill={g1} stroke={stroke} strokeWidth="1.3" />
              <circle cx="38" cy="26" r="7" fill={g2} stroke={stroke} strokeWidth="1.3" />
              <circle cx="32" cy="19" r="7.5" fill="#F7D57E" stroke={stroke} strokeWidth="1.3" />
              <circle cx="32" cy="11" r="2.8" fill={p.accent} />
            </g>
          );
        case 6: // Карамельный замок
          return (
            <g>
              <rect x="18" y="32" width="28" height="21" rx="3" fill={g2} stroke={stroke} strokeWidth="1.6" />
              <rect x="13" y="25" width="9" height="28" rx="2" fill={g1} stroke={stroke} strokeWidth="1.5" />
              <rect x="42" y="25" width="9" height="28" rx="2" fill={g1} stroke={stroke} strokeWidth="1.5" />
              <path d="M12 25 L17.5 14 L23 25 Z M41 25 L46.5 14 L52 25 Z M26 32 L32 18 L38 32 Z" fill={p.accent} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M28 53 L28 43 A4 4 0 0 1 36 43 L36 53 Z" fill="#FFF4E8" stroke={stroke} strokeWidth="1.3" />
            </g>
          );
        case 7: // Амброзия ателье
          return (
            <g>
              <circle cx="32" cy="34" r="22" fill={p.glow} />
              <path d="M16 40 Q32 54 48 40 L44 26 Q32 10 20 26 Z" fill={g1} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M24 27 Q32 18 40 27" stroke="#FFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <circle cx="32" cy="35" r="7" fill="#FFE69A" stroke={stroke} strokeWidth="1.3" />
              <path d="M32 7 L34 13 L40 15 L34 17 L32 23 L30 17 L24 15 L30 13 Z" fill="#FFE69A" stroke={stroke} strokeWidth="1" />
            </g>
          );
        case 8: // Кондитерская карусель
          return (
            <g>
              <rect x="13" y="49" width="38" height="5" rx="2.5" fill={p.light} stroke={stroke} strokeWidth="1.4" />
              <line x1="20" y1="28" x2="20" y2="49" stroke="#F2C86E" strokeWidth="2.5" />
              <line x1="32" y1="26" x2="32" y2="49" stroke="#F2C86E" strokeWidth="2.5" />
              <line x1="44" y1="28" x2="44" y2="49" stroke="#F2C86E" strokeWidth="2.5" />
              <path d="M10 29 L32 12 L54 29 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M22 29 L32 12 L42 29" fill="#FFF7F0" fillOpacity="0.7" />
              <circle cx="20" cy="41" r="4.5" fill={p.accent} stroke={stroke} strokeWidth="1" />
              <circle cx="44" cy="41" r="4.5" fill={g2} stroke={stroke} strokeWidth="1" />
              <circle cx="32" cy="11" r="3.2" fill="#FFE69A" stroke={stroke} strokeWidth="1.1" />
            </g>
          );
        case 9: // Шоколадный фонтан
          return (
            <g>
              <ellipse cx="32" cy="51" rx="21" ry="5.5" fill="#9E6248" stroke={stroke} strokeWidth="1.5" />
              <ellipse cx="32" cy="39" rx="15" ry="4.5" fill={g1} stroke={stroke} strokeWidth="1.4" />
              <ellipse cx="32" cy="27" rx="10" ry="3.5" fill="#8C533E" stroke={stroke} strokeWidth="1.4" />
              <path d="M29 14 L35 14 L38 50 L26 50 Z" fill="#A96A50" stroke={stroke} strokeWidth="1.3" />
              <circle cx="32" cy="14" r="4" fill={p.accent} stroke={stroke} strokeWidth="1.1" />
              <circle cx="22" cy="48" r="2.6" fill="#FFF6E6" />
              <circle cx="42" cy="48" r="2.6" fill="#FFF6E6" />
            </g>
          );
        case 10: // Витраж патиссерии
          return (
            <g>
              <path d="M16 53 L16 28 A16 16 0 0 1 48 28 L48 53 Z" fill={g2} stroke={stroke} strokeWidth="1.9" />
              <path d="M32 12 L32 53 M16 32 L48 32" stroke="#F2C86E" strokeWidth="2.4" />
              <circle cx="32" cy="28" r="9" fill={g1} stroke="#F2C86E" strokeWidth="2" />
              <circle cx="32" cy="28" r="4" fill="#FFF6D4" />
              <circle cx="24" cy="43" r="4" fill={p.accent} />
              <circle cx="40" cy="43" r="4" fill="#FFE69A" />
            </g>
          );
        default: // Дворец сладостей
          return (
            <g>
              <circle cx="32" cy="34" r="23" fill={p.glow} />
              <rect x="15" y="31" width="34" height="23" rx="4" fill={g2} stroke={stroke} strokeWidth="1.7" />
              <rect x="11" y="23" width="9" height="31" rx="2" fill={g1} stroke={stroke} strokeWidth="1.5" />
              <rect x="44" y="23" width="9" height="31" rx="2" fill={g1} stroke={stroke} strokeWidth="1.5" />
              <path d="M10 23 L15.5 11 L21 23 Z M43 23 L48.5 11 L54 23 Z M23 31 L32 12 L41 31 Z" fill={p.accent} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
              <circle cx="32" cy="10" r="3.5" fill="#FFE69A" stroke={stroke} strokeWidth="1.1" />
              <path d="M27 54 L27 42 A5 5 0 0 1 37 42 L37 54 Z" fill="#FFF7F0" stroke={stroke} strokeWidth="1.3" />
            </g>
          );
      }

    case 'sky':
      switch (formIndex) {
        case 0: // Искра
          return (
            <g>
              <circle cx="32" cy="32" r="18" fill={p.glow} />
              <path d="M32 12 L37 27 L52 32 L37 37 L32 52 L27 37 L12 32 L27 27 Z" fill={g1} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
              <circle cx="32" cy="32" r="5" fill="#FFF" />
            </g>
          );
        case 1: // Облачко
          return (
            <g>
              <ellipse cx="32" cy="50" rx="18" ry="4" fill={p.glow} />
              <path d="M18 43 Q10 43 11 34 Q12 26 21 26 Q24 16 34 18 Q44 19 46 28 Q54 29 53 38 Q52 43 45 43 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M19 37 Q32 42 46 37" stroke={p.secondary} strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </g>
          );
        case 2: // Полумесяц
          return (
            <g>
              <circle cx="32" cy="32" r="20" fill={p.glow} />
              <path d="M39 14 A19 19 0 1 0 44 45 A14.5 14.5 0 1 1 39 14 Z" fill={p.accent} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="43" cy="24" r="3" fill="#FFF" />
            </g>
          );
        case 3: // Созвездие
          return (
            <g>
              <path d="M15 43 L25 26 L36 33 L49 18 M25 26 L33 15" stroke={p.primary} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3 3" fill="none" />
              {[[15, 43, 4], [25, 26, 5.5], [36, 33, 4.5], [49, 18, 5], [33, 15, 3.8]].map(([cx, cy, r], i) => (
                <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 === 0 ? p.accent : g1} stroke={stroke} strokeWidth="1.3" />
              ))}
            </g>
          );
        case 4: // Ловец снов
          return (
            <g>
              <circle cx="32" cy="25" r="14" fill="none" stroke={stroke} strokeWidth="2.4" />
              <circle cx="32" cy="25" r="12" fill="none" stroke={p.secondary} strokeWidth="2" />
              <path d="M22 18 L42 32 M42 18 L22 32 M32 11 L32 39" stroke={p.primary} strokeWidth="1.2" strokeOpacity="0.7" />
              <circle cx="32" cy="25" r="3.5" fill={p.accent} stroke={stroke} strokeWidth="1" />
              <path d="M24 37 L21 53 M32 39 L32 56 M40 37 L43 53" stroke={p.primary} strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="21" cy="52" r="2.6" fill={p.accent} />
              <circle cx="32" cy="55" r="3" fill={g1} />
              <circle cx="43" cy="52" r="2.6" fill={p.accent} />
            </g>
          );
        case 5: // Северное сияние
          return (
            <g>
              <path d="M12 46 Q20 12 32 28 Q44 44 52 14 L52 46 Z" fill={g1} fillOpacity="0.78" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M16 48 Q26 20 38 36 Q46 46 50 28" stroke="#9BF0D5" strokeWidth="4" strokeLinecap="round" fill="none" />
              <circle cx="20" cy="18" r="2.2" fill="#FFF" />
              <circle cx="40" cy="14" r="2.6" fill={p.accent} />
            </g>
          );
        case 6: // Небесный компас
          return (
            <g>
              <circle cx="32" cy="32" r="19" fill={g2} stroke={stroke} strokeWidth="2" />
              <circle cx="32" cy="32" r="14" fill="#FFFDF9" stroke={p.primary} strokeWidth="1.4" />
              <path d="M32 14 L37 32 L32 50 L27 32 Z" fill={p.primary} stroke={stroke} strokeWidth="1" />
              <path d="M14 32 L32 27 L50 32 L32 37 Z" fill={p.accent} stroke={stroke} strokeWidth="1" />
              <circle cx="32" cy="32" r="3.5" fill="#FFF" stroke={stroke} strokeWidth="1.2" />
            </g>
          );
        case 7: // Звёздный купол
          return (
            <g>
              <circle cx="32" cy="32" r="22" fill={p.glow} />
              <circle cx="32" cy="32" r="18" fill={g1} stroke={stroke} strokeWidth="1.8" />
              <ellipse cx="32" cy="32" rx="18" ry="8" fill="none" stroke="#FFF" strokeOpacity="0.7" strokeWidth="1.6" />
              <ellipse cx="32" cy="32" rx="8" ry="18" fill="none" stroke="#FFF" strokeOpacity="0.7" strokeWidth="1.6" />
              <path d="M32 20 L35 29 L44 32 L35 35 L32 44 L29 35 L20 32 L29 29 Z" fill={p.accent} stroke={stroke} strokeWidth="1.2" />
            </g>
          );
        case 8: // Облачный корабль
          return (
            <g>
              <path d="M12 37 Q16 50 32 50 Q48 50 52 37 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <line x1="32" y1="37" x2="32" y2="12" stroke={stroke} strokeWidth="2.4" />
              <path d="M32 13 Q49 21 32 34 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M15 51 Q25 46 32 51 Q41 46 50 51" fill="none" stroke={p.secondary} strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="32" cy="11" r="2.8" fill={p.accent} />
            </g>
          );
        case 9: // Лунный маяк
          return (
            <g>
              <circle cx="32" cy="18" r="12" fill="rgba(246, 217, 139, 0.45)" />
              <path d="M23 53 L27 22 L37 22 L41 53 Z" fill={g2} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M25 41 L39 41 L38 33 L26 33 Z" fill={p.primary} />
              <rect x="26" y="16" width="12" height="7" rx="2" fill={p.accent} stroke={stroke} strokeWidth="1.3" />
              <path d="M24 16 L32 8 L40 16 Z" fill={p.primary} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
              <ellipse cx="32" cy="54" rx="19" ry="4" fill={p.glow} />
            </g>
          );
        case 10: // Небесный планетарий
          return (
            <g>
              <circle cx="32" cy="32" r="22" fill={p.glow} />
              <circle cx="32" cy="32" r="19" fill="none" stroke={p.accent} strokeWidth="2.6" />
              <circle cx="32" cy="32" r="13" fill="none" stroke={p.primary} strokeWidth="1.8" strokeDasharray="4 3" />
              <circle cx="32" cy="32" r="7" fill={p.accent} stroke={stroke} strokeWidth="1.3" />
              <circle cx="15" cy="24" r="3.6" fill={g1} stroke={stroke} strokeWidth="1.1" />
              <circle cx="48" cy="40" r="4" fill={p.secondary} stroke={stroke} strokeWidth="1.1" />
            </g>
          );
        default: // Корона млечного пути
          return (
            <g>
              <circle cx="32" cy="32" r="24" fill={p.glow} />
              <ellipse cx="32" cy="32" rx="23" ry="8" transform="rotate(-18 32 32)" fill="none" stroke={p.accent} strokeWidth="3" />
              <path d="M12 44 L15 24 L25 32 L32 13 L39 32 L49 24 L52 44 Q32 50 12 44 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="32" cy="29" r="5" fill="#FFF7D0" stroke={stroke} strokeWidth="1.1" />
              <circle cx="32" cy="12" r="3" fill="#FFF" />
            </g>
          );
      }

    case 'amber':
      switch (formIndex) {
        case 0: // Кокон
          return (
            <g>
              <ellipse cx="32" cy="52" rx="13" ry="4" fill={p.glow} />
              <ellipse cx="32" cy="33" rx="12" ry="17" fill={g1} stroke={stroke} strokeWidth="1.7" />
              <path d="M21 28 Q32 23 43 28 M20 36 Q32 31 44 36 M23 43 Q32 40 41 43" stroke="#FFF" strokeOpacity="0.65" strokeWidth="1.8" fill="none" />
            </g>
          );
        case 1: // Светлячок
          return (
            <g>
              <circle cx="32" cy="40" r="14" fill="rgba(255, 224, 120, 0.52)" />
              <ellipse cx="22" cy="28" rx="9" ry="5" transform="rotate(-28 22 28)" fill="#FFF7E2" stroke={stroke} strokeWidth="1.2" />
              <ellipse cx="42" cy="28" rx="9" ry="5" transform="rotate(28 42 28)" fill="#FFF7E2" stroke={stroke} strokeWidth="1.2" />
              <ellipse cx="32" cy="33" rx="6" ry="11" fill={g1} stroke={stroke} strokeWidth="1.5" />
              <circle cx="32" cy="41" r="6" fill="#FFF099" />
            </g>
          );
        case 2: // Мотылёк
          return (
            <g>
              <path d="M32 32 C16 14 8 24 16 38 C20 45 28 42 32 36 Z" fill={g2} stroke={stroke} strokeWidth="1.6" />
              <path d="M32 32 C48 14 56 24 48 38 C44 45 36 42 32 36 Z" fill={g2} stroke={stroke} strokeWidth="1.6" />
              <ellipse cx="32" cy="34" rx="4" ry="12" fill={stroke} />
              <circle cx="21" cy="28" r="3" fill="#FFF" fillOpacity="0.7" />
              <circle cx="43" cy="28" r="3" fill="#FFF" fillOpacity="0.7" />
            </g>
          );
        case 3: // Золотая бабочка
          return (
            <g>
              <path d="M32 30 C16 10 6 22 14 34 C20 38 28 36 32 32 Z" fill={g1} stroke={stroke} strokeWidth="1.6" />
              <path d="M32 30 C48 10 58 22 50 34 C44 38 36 36 32 32 Z" fill={g1} stroke={stroke} strokeWidth="1.6" />
              <path d="M32 33 C18 35 12 46 21 51 C27 52 31 44 32 35 Z" fill={g2} stroke={stroke} strokeWidth="1.5" />
              <path d="M32 33 C46 35 52 46 43 51 C37 52 33 44 32 35 Z" fill={g2} stroke={stroke} strokeWidth="1.5" />
              <ellipse cx="32" cy="34" rx="3.4" ry="12" fill={stroke} />
              <circle cx="19" cy="24" r="2.8" fill="#FFF6D4" />
              <circle cx="45" cy="24" r="2.8" fill="#FFF6D4" />
            </g>
          );
        case 4: // Фонарик
          return (
            <g>
              <circle cx="32" cy="36" r="18" fill="rgba(255, 224, 120, 0.36)" />
              <path d="M26 16 Q32 8 38 16" fill="none" stroke={stroke} strokeWidth="2.2" />
              <rect x="21" y="16" width="22" height="5" rx="2" fill={stroke} />
              <rect x="19" y="21" width="26" height="27" rx="8" fill={g1} stroke={stroke} strokeWidth="1.8" />
              <rect x="24" y="25" width="16" height="19" rx="5" fill="#FFF6C4" />
              <rect x="20" y="48" width="24" height="5" rx="2" fill={stroke} />
            </g>
          );
        case 5: // Солнечный амулет
          return (
            <g>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <line
                    key={deg}
                    x1={32 + Math.cos(rad) * 14}
                    y1={32 + Math.sin(rad) * 14}
                    x2={32 + Math.cos(rad) * 23}
                    y2={32 + Math.sin(rad) * 23}
                    stroke={p.primary}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                );
              })}
              <circle cx="32" cy="32" r="13" fill={g1} stroke={stroke} strokeWidth="1.7" />
              <circle cx="32" cy="32" r="7" fill="#FFF5C4" />
            </g>
          );
        case 6: // Янтарное перо
          return (
            <g>
              <path d="M16 50 Q26 16 49 12 Q47 36 24 44 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M14 52 L44 17" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M27 32 L35 33 M33 25 L41 26 M23 39 L30 40" stroke="#FFF" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" />
            </g>
          );
        case 7: // Светоч рассвета
          return (
            <g>
              <circle cx="32" cy="32" r="23" fill={p.glow} />
              <path d="M32 8 L39 24 L56 26 L43 38 L47 55 L32 46 L17 55 L21 38 L8 26 L25 24 Z" fill={g1} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
              <circle cx="32" cy="32" r="9" fill="#FFF7CA" stroke={stroke} strokeWidth="1.2" />
            </g>
          );
        case 8: // Янтарные часы
          return (
            <g>
              <rect x="19" y="12" width="26" height="5" rx="2.5" fill={stroke} />
              <rect x="19" y="47" width="26" height="5" rx="2.5" fill={stroke} />
              <path d="M22 17 L42 17 Q41 29 32 32 Q41 35 42 47 L22 47 Q23 35 32 32 Q23 29 22 17 Z" fill={g2} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M26 45 L38 45 L32 36 Z" fill={p.primary} />
              <circle cx="32" cy="24" r="3" fill={p.primary} />
            </g>
          );
        case 9: // Золотой фонарь леса
          return (
            <g>
              <circle cx="32" cy="34" r="21" fill="rgba(255, 224, 120, 0.4)" />
              <path d="M16 24 L32 10 L48 24 Z" fill={stroke} />
              <rect x="20" y="24" width="24" height="24" rx="6" fill={g1} stroke={stroke} strokeWidth="1.8" />
              <circle cx="32" cy="36" r="8" fill="#FFF7C8" />
              <path d="M32 30 L34 34 L38 36 L34 38 L32 42 L30 38 L26 36 L30 34 Z" fill={p.accent} />
              <rect x="17" y="48" width="30" height="5" rx="2.5" fill={stroke} />
            </g>
          );
        case 10: // Хранитель зари
          return (
            <g>
              <circle cx="32" cy="32" r="22" fill={p.glow} />
              <path d="M32 12 L42 26 L32 52 L22 26 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M24 30 Q10 20 8 34 Q18 39 26 35 Z" fill={g2} stroke={stroke} strokeWidth="1.4" />
              <path d="M40 30 Q54 20 56 34 Q46 39 38 35 Z" fill={g2} stroke={stroke} strokeWidth="1.4" />
              <circle cx="32" cy="27" r="4.5" fill="#FFF7CA" />
            </g>
          );
        default: // Солнечное сердце
          return (
            <g>
              <circle cx="32" cy="32" r="24" fill="rgba(255, 224, 120, 0.5)" />
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <line
                    key={deg}
                    x1={32 + Math.cos(rad) * 16}
                    y1={32 + Math.sin(rad) * 16}
                    x2={32 + Math.cos(rad) * (deg % 60 === 0 ? 25 : 21)}
                    y2={32 + Math.sin(rad) * (deg % 60 === 0 ? 25 : 21)}
                    stroke={p.primary}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                );
              })}
              <path d="M32 45 C18 36 16 23 25 20 C29 19 32 23 32 23 C32 23 35 19 39 20 C48 23 46 36 32 45 Z" fill={p.accent} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
              <circle cx="27" cy="27" r="2.5" fill="#FFF7CA" />
            </g>
          );
      }

    case 'ocean':
      switch (formIndex) {
        case 0: // Морская капля
          return (
            <g>
              <ellipse cx="32" cy="52" rx="13" ry="4" fill={p.glow} />
              <path d="M32 13 C44 27 47 40 32 50 C17 40 20 27 32 13 Z" fill={g1} stroke={stroke} strokeWidth="1.7" />
              <path d="M26 30 C25 36 26 41 29 44" stroke="#FFF" strokeOpacity="0.82" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            </g>
          );
        case 1: // Галька
          return (
            <g>
              <ellipse cx="32" cy="50" rx="19" ry="4.5" fill={p.glow} />
              <ellipse cx="32" cy="36" rx="18" ry="13" fill={g2} stroke={stroke} strokeWidth="1.7" />
              <path d="M18 34 Q32 24 46 34" stroke="#FFF" strokeOpacity="0.7" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              <circle cx="26" cy="40" r="3" fill={p.accent} fillOpacity="0.7" />
            </g>
          );
        case 2: // Ракушка
          return (
            <g>
              <ellipse cx="32" cy="52" rx="16" ry="4" fill={p.glow} />
              <path d="M12 34 Q14 14 32 14 Q50 14 52 34 L38 50 L26 50 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M32 14 L32 50 M22 18 L29 50 M42 18 L35 50" stroke="#FFF" strokeOpacity="0.7" strokeWidth="1.5" />
            </g>
          );
        case 3: // Морская звезда
          return (
            <g>
              <circle cx="32" cy="32" r="20" fill={p.glow} />
              <path d="M32 10 L38 25 L54 26 L41 36 L46 52 L32 42 L18 52 L23 36 L10 26 L26 25 Z" fill={p.accent} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="32" cy="32" r="4" fill="#FFF3EE" />
              <circle cx="32" cy="19" r="1.8" fill="#FFF3EE" />
              <circle cx="22" cy="43" r="1.8" fill="#FFF3EE" />
              <circle cx="42" cy="43" r="1.8" fill="#FFF3EE" />
            </g>
          );
        case 4: // Ветвь коралла
          return (
            <g>
              <ellipse cx="32" cy="54" rx="16" ry="4" fill={p.glow} />
              <path d="M32 52 L32 28 M32 41 Q19 37 16 22 M32 37 Q44 33 48 20 M24 31 Q24 21 20 16 M40 29 Q40 19 42 14" fill="none" stroke={p.accent} strokeWidth="6" strokeLinecap="round" />
              <path d="M32 52 L32 28 M32 41 Q19 37 16 22 M32 37 Q44 33 48 20" fill="none" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
            </g>
          );
        case 5: // Жемчужина
          return (
            <g>
              <path d="M12 41 Q32 53 52 41 L46 21 Q32 13 18 21 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="32" cy="35" r="11" fill="#FFF9FC" stroke={p.secondary} strokeWidth="1.6" />
              <circle cx="28" cy="31" r="3.2" fill="#FFF" />
            </g>
          );
        case 6: // Морской конёк
          return (
            <g>
              <path d="M34 12 C44 12 46 23 39 29 C47 36 44 50 32 52 C24 53 20 46 25 41 C29 38 33 43 30 46" fill="none" stroke={g1} strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M34 12 C44 12 46 23 39 29 C47 36 44 50 32 52 C24 53 20 46 25 41" fill="none" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
              <path d="M35 19 L49 20" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="37" cy="17" r="1.8" fill={stroke} />
              <path d="M26 27 Q19 29 22 36" fill={p.accent} stroke={stroke} strokeWidth="1.2" />
            </g>
          );
        case 7: // Флакон прибоя
          return (
            <g>
              <rect x="27" y="12" width="10" height="8" rx="2" fill={p.accent} stroke={stroke} strokeWidth="1.4" />
              <circle cx="32" cy="36" r="16" fill={g2} stroke={stroke} strokeWidth="1.8" />
              <path d="M18 35 Q25 30 32 35 Q39 40 46 35 A14 14 0 0 1 18 35 Z" fill={g1} />
              <circle cx="26" cy="28" r="2.2" fill="#FFF" />
            </g>
          );
        case 8: // Диадема волн
          return (
            <g>
              <path d="M12 44 Q32 50 52 44 L48 25 Q39 34 32 16 Q25 34 16 25 Z" fill={g1} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="32" cy="34" r="5" fill="#FFF9FC" stroke={stroke} strokeWidth="1.2" />
              <circle cx="32" cy="16" r="3" fill={p.accent} />
            </g>
          );
        case 9: // Жемчужный грот
          return (
            <g>
              <path d="M12 52 L14 26 Q32 8 50 26 L52 52 Z" fill={g1} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M20 52 L22 32 Q32 20 42 32 L44 52 Z" fill="#184C57" />
              <circle cx="32" cy="40" r="8" fill="#FFF9FC" stroke={p.secondary} strokeWidth="1.5" />
              <circle cx="29" cy="37" r="2.4" fill="#FFF" />
            </g>
          );
        case 10: // Маяк лагуны
          return (
            <g>
              <ellipse cx="32" cy="52" rx="20" ry="5" fill={g1} stroke={stroke} strokeWidth="1.4" />
              <path d="M24 51 L27 20 L37 20 L40 51 Z" fill="#FFFDF9" stroke={stroke} strokeWidth="1.6" />
              <rect x="26" y="31" width="12" height="7" fill={p.accent} />
              <rect x="26" y="14" width="12" height="6" rx="2" fill="#FFF3B8" stroke={stroke} strokeWidth="1.2" />
              <path d="M24 14 L32 6 L40 14 Z" fill={p.primary} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
            </g>
          );
        default: // Сердце океана
          return (
            <g>
              <circle cx="32" cy="32" r="24" fill={p.glow} />
              <path d="M32 52 C14 39 10 21 22 15 C28 12 32 19 32 19 C32 19 36 12 42 15 C54 21 50 39 32 52 Z" fill={g1} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M32 24 L38 33 L32 42 L26 33 Z" fill="#E9FCFF" stroke="#FFF" strokeWidth="1.2" />
              <circle cx="23" cy="24" r="2.8" fill="#FFF" fillOpacity="0.85" />
            </g>
          );
      }

    case 'forest':
      switch (formIndex) {
        case 0: // Жёлудь
          return (
            <g>
              <ellipse cx="32" cy="52" rx="13" ry="4" fill={p.glow} />
              <path d="M20 28 L44 28 Q44 46 32 50 Q20 46 20 28 Z" fill="#D4A46A" stroke={stroke} strokeWidth="1.6" />
              <path d="M16 28 Q18 16 32 16 Q46 16 48 28 Z" fill={g1} stroke={stroke} strokeWidth="1.7" />
              <path d="M32 16 L34 10" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
            </g>
          );
        case 1: // Веточка мха
          return (
            <g>
              <ellipse cx="32" cy="52" rx="15" ry="4" fill={p.glow} />
              <path d="M18 48 Q24 30 44 16" fill="none" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="24" cy="40" r="6" fill={g1} stroke={stroke} strokeWidth="1.2" />
              <circle cx="32" cy="30" r="7" fill={g2} stroke={stroke} strokeWidth="1.2" />
              <circle cx="42" cy="21" r="6" fill={g1} stroke={stroke} strokeWidth="1.2" />
            </g>
          );
        case 2: // Лист папоротника
          return (
            <g>
              <path d="M32 53 Q27 32 42 12" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
              {[[31, 44, -10, -4], [30, 36, -12, -5], [31, 28, -10, -5], [34, 21, -7, -4], [33, 42, 10, -5], [33, 34, 12, -5], [35, 26, 10, -5]].map(([x, y, dx, dy], i) => (
                <path key={i} d={`M${x} ${y} Q${x + dx} ${y + dy} ${x + dx * 1.2} ${y - 7} Q${x + dx * 0.3} ${y - 2} ${x} ${y}`} fill={i % 2 === 0 ? g1 : g2} stroke={stroke} strokeWidth="1" />
              ))}
            </g>
          );
        case 3: // Лесная ягода
          return (
            <g>
              <circle cx="24" cy="37" r="10" fill="#D45B78" stroke={stroke} strokeWidth="1.5" />
              <circle cx="40" cy="37" r="10" fill="#C44C69" stroke={stroke} strokeWidth="1.5" />
              <circle cx="32" cy="28" r="10" fill="#E36B88" stroke={stroke} strokeWidth="1.5" />
              <path d="M32 18 L24 12 M32 18 L40 12" stroke={g1} strokeWidth="4" strokeLinecap="round" />
              <circle cx="29" cy="25" r="2.2" fill="#FFF" fillOpacity="0.7" />
            </g>
          );
        case 4: // Лисичка
          return (
            <g>
              <path d="M27 34 L37 34 L35 52 L29 52 Z" fill="#F2C97D" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M12 24 Q20 35 32 34 Q44 35 52 24 Q42 18 32 22 Q22 18 12 24 Z" fill={p.accent} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
            </g>
          );
        case 5: // Шишка
          return (
            <g>
              <ellipse cx="32" cy="34" rx="14" ry="18" fill="#8D6344" stroke={stroke} strokeWidth="1.7" />
              <path d="M21 26 Q32 32 43 26 M18 34 Q32 41 46 34 M21 43 Q32 48 43 43" fill="none" stroke="#E5C08D" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          );
        case 6: // Моховый террариум
          return (
            <g>
              <circle cx="32" cy="34" r="19" fill={p.light} stroke={stroke} strokeWidth="1.8" />
              <path d="M15 41 Q32 49 49 41 A17 17 0 0 1 15 41 Z" fill={g1} />
              <circle cx="26" cy="37" r="6" fill={g2} />
              <circle cx="38" cy="38" r="5" fill={p.primary} />
              <circle cx="32" cy="24" r="3" fill={p.accent} />
            </g>
          );
        case 7: // Фонарь эльфа
          return (
            <g>
              <circle cx="32" cy="36" r="18" fill="rgba(229, 178, 84, 0.36)" />
              <path d="M22 24 Q32 10 42 24 Z" fill={g1} stroke={stroke} strokeWidth="1.6" />
              <circle cx="32" cy="37" r="12" fill="#FFF3B8" stroke={stroke} strokeWidth="1.6" />
              <circle cx="32" cy="37" r="5" fill={p.accent} />
            </g>
          );
        case 8: // Дубовая арка
          return (
            <g>
              <path d="M15 54 L15 30 A17 17 0 0 1 49 30 L49 54" fill="none" stroke="#855C40" strokeWidth="7" strokeLinecap="round" />
              <circle cx="17" cy="24" r="7" fill={g1} stroke={stroke} strokeWidth="1.1" />
              <circle cx="32" cy="14" r="8" fill={g2} stroke={stroke} strokeWidth="1.1" />
              <circle cx="47" cy="24" r="7" fill={g1} stroke={stroke} strokeWidth="1.1" />
              <circle cx="32" cy="40" r="4" fill={p.accent} />
            </g>
          );
        case 9: // Лесной родник
          return (
            <g>
              <ellipse cx="32" cy="44" rx="22" ry="9" fill="#6BBFB8" stroke={stroke} strokeWidth="1.6" />
              <circle cx="18" cy="34" r="7" fill={g1} stroke={stroke} strokeWidth="1.2" />
              <circle cx="46" cy="34" r="7" fill={g2} stroke={stroke} strokeWidth="1.2" />
              <ellipse cx="32" cy="43" rx="12" ry="4" fill="#E3FAF8" />
              <circle cx="32" cy="26" r="3" fill={p.accent} />
            </g>
          );
        case 10: // Кристалл чащи
          return (
            <g>
              <circle cx="32" cy="32" r="21" fill={p.glow} />
              <path d="M32 9 L44 25 L39 51 L25 51 L20 25 Z" fill={g1} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M32 9 L32 51 L25 51 L20 25 Z" fill="#FFF" fillOpacity="0.25" />
              <circle cx="32" cy="31" r="4.5" fill={p.accent} />
            </g>
          );
        default: // Древо жизни
          return (
            <g>
              <circle cx="32" cy="30" r="24" fill={p.glow} />
              <path d="M18 54 Q32 45 46 54" fill="none" stroke="#7A5339" strokeWidth="4" strokeLinecap="round" />
              <path d="M32 51 L32 29 M32 39 L20 31 M32 39 L44 31" stroke="#7A5339" strokeWidth="4.6" strokeLinecap="round" />
              <circle cx="18" cy="26" r="10" fill={g1} stroke={stroke} strokeWidth="1.2" />
              <circle cx="46" cy="26" r="10" fill={g1} stroke={stroke} strokeWidth="1.2" />
              <circle cx="32" cy="17" r="12" fill={g2} stroke={stroke} strokeWidth="1.3" />
              <circle cx="32" cy="17" r="4.5" fill={p.accent} stroke={stroke} strokeWidth="1" />
              <circle cx="20" cy="24" r="2.2" fill="#FFF4C9" />
              <circle cx="44" cy="24" r="2.2" fill="#FFF4C9" />
            </g>
          );
      }
  }
}

function renderPrestigeForm(
  formIndex: number,
  rankIndex: number,
  p: BranchPalette,
  rankColor: string,
  gid: string,
): React.ReactNode {
  const g1 = `url(#${gid}-g1)`;
  const g2 = `url(#${gid}-g2)`;
  const g3 = `url(#${gid}-g3)`;
  const gRank = `url(#${gid}-grank)`;
  const stroke = p.deep;

  // Higher prestige ranks add a subtle crystalline crest halo behind the relic
  const rankCrest =
    rankIndex >= 2 ? (
      <g opacity="0.55">
        {rankIndex % 3 === 2 && (
          <polygon
            points="32,4 56,18 56,46 32,60 8,46 8,18"
            fill="none"
            stroke={rankColor}
            strokeWidth="1.2"
          />
        )}
        {rankIndex % 3 === 0 && (
          <polygon
            points="32,3 41,21 60,32 41,43 32,61 23,43 4,32 23,21"
            fill="none"
            stroke={rankColor}
            strokeWidth="1.15"
          />
        )}
        {rankIndex % 3 === 1 && (
          <circle
            cx="32"
            cy="32"
            r="27"
            fill="none"
            stroke={rankColor}
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
        )}
      </g>
    ) : null;

  let body: React.ReactNode;
  switch (formIndex) {
    case 0: // Росинка эфира
      body = (
        <g>
          <ellipse cx="32" cy="54" rx="14" ry="4" fill={p.glow} />
          <path
            d="M32 10 L46 32 L32 52 L18 32 Z"
            fill={gRank}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M32 10 L39 32 L32 52 L25 32 Z" fill={g2} opacity="0.85" />
          <circle cx="32" cy="32" r="5" fill="#FFFDF5" opacity="0.9" />
          <circle cx="15" cy="24" r="2.6" fill={g3} stroke={stroke} strokeWidth="0.8" />
          <circle cx="49" cy="39" r="2.2" fill={g1} stroke={stroke} strokeWidth="0.8" />
        </g>
      );
      break;
    case 1: // Крылатый росток
      body = (
        <g>
          <ellipse cx="32" cy="54" rx="15" ry="4" fill={p.glow} />
          <path d="M32 52 L32 24" stroke={rankColor} strokeWidth="3.2" strokeLinecap="round" />
          <path
            d="M32 36 C19 35 10 26 11 16 C21 17 29 24 32 36 Z"
            fill={gRank}
            stroke={stroke}
            strokeWidth="1.4"
          />
          <path
            d="M32 36 C45 35 54 26 53 16 C43 17 35 24 32 36 Z"
            fill={gRank}
            stroke={stroke}
            strokeWidth="1.4"
          />
          <path d="M16 21 C22 23 26 27 29 32" stroke="#FFF" strokeOpacity="0.65" strokeWidth="1.5" fill="none" />
          <path d="M48 21 C42 23 38 27 35 32" stroke="#FFF" strokeOpacity="0.65" strokeWidth="1.5" fill="none" />
          <polygon points="32,12 37,21 32,27 27,21" fill="#FFF6C4" stroke={stroke} strokeWidth="1.2" />
        </g>
      );
      break;
    case 2: // Хрустальный лотос
      body = (
        <g>
          <ellipse cx="32" cy="52" rx="18" ry="4.5" fill={p.glow} />
          <path d="M32 48 L12 36 L22 28 Z" fill={g1} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M32 48 L52 36 L42 28 Z" fill={g1} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M32 48 L18 22 L32 26 Z" fill={gRank} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M32 48 L46 22 L32 26 Z" fill={gRank} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="32,11 40,30 32,48 24,30" fill={g2} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="32" cy="31" r="4.2" fill="#FFF6C4" stroke={rankColor} strokeWidth="1" />
        </g>
      );
      break;
    case 3: // Амулет лепестков
      body = (
        <g>
          <circle cx="32" cy="14" r="4.5" fill="none" stroke={rankColor} strokeWidth="2.4" />
          <circle cx="32" cy="36" r="17" fill={gRank} stroke={stroke} strokeWidth="1.6" />
          <circle cx="32" cy="36" r="12.5" fill={p.light} stroke={rankColor} strokeWidth="1.4" />
          {[0, 72, 144, 216, 288].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 32 + Math.cos(rad) * 7.2;
            const cy = 36 + Math.sin(rad) * 7.2;
            return <circle key={deg} cx={cx} cy={cy} r="3.6" fill={g1} stroke={stroke} strokeWidth="0.9" />;
          })}
          <polygon points="32,29 36.5,36 32,43 27.5,36" fill="#FFF6C4" stroke={stroke} strokeWidth="1" />
        </g>
      );
      break;
    case 4: // Флакон звёздной пыли
      body = (
        <g>
          <ellipse cx="32" cy="55" rx="15" ry="4" fill={p.glow} />
          <polygon points="27,11 37,11 35,19 29,19" fill="#FFE699" stroke={stroke} strokeWidth="1.3" />
          <rect x="25" y="18" width="14" height="4.5" rx="2" fill={g3} stroke={stroke} strokeWidth="1.2" />
          <path
            d="M27 22.5 L37 22.5 L49 38 C51 46 44 53 32 53 C20 53 13 46 15 38 Z"
            fill={gRank}
            stroke={stroke}
            strokeWidth="1.6"
          />
          <path d="M18 41 C24 37 40 44 46 39 C47 46 41 51 32 51 C23 51 17 46 18 41 Z" fill={g2} opacity="0.85" />
          <path d="M32 31 L33.8 35.2 L38 37 L33.8 38.8 L32 43 L30.2 38.8 L26 37 L30.2 35.2 Z" fill="#FFFDF0" />
          <circle cx="24" cy="44" r="1.8" fill="#FFFDF0" />
          <circle cx="40" cy="45" r="1.5" fill="#FFFDF0" />
        </g>
      );
      break;
    case 5: // Небесная бабочка
      body = (
        <g>
          <path
            d="M32 30 C23 14 8 14 10 27 C12 36 22 36 32 34 Z"
            fill={gRank}
            stroke={stroke}
            strokeWidth="1.4"
          />
          <path
            d="M32 30 C41 14 56 14 54 27 C52 36 42 36 32 34 Z"
            fill={gRank}
            stroke={stroke}
            strokeWidth="1.4"
          />
          <path
            d="M32 35 C22 36 14 43 18 50 C23 54 30 48 32 40 Z"
            fill={g2}
            stroke={stroke}
            strokeWidth="1.4"
          />
          <path
            d="M32 35 C42 36 50 43 46 50 C41 54 34 48 32 40 Z"
            fill={g2}
            stroke={stroke}
            strokeWidth="1.4"
          />
          <circle cx="20" cy="25" r="3.5" fill="#FFF7CC" opacity="0.9" />
          <circle cx="44" cy="25" r="3.5" fill="#FFF7CC" opacity="0.9" />
          <ellipse cx="32" cy="34" rx="2.6" ry="12" fill={stroke} />
          <path d="M30 22 Q26 15 23 15 M34 22 Q38 15 41 15" stroke={stroke} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      );
      break;
    case 6: // Солнечный компас
      body = (
        <g>
          <circle cx="32" cy="32" r="21" fill="none" stroke={rankColor} strokeWidth="2.4" />
          <circle cx="32" cy="32" r="16" fill={p.light} stroke={stroke} strokeWidth="1.4" />
          <polygon points="32,11 36,28 53,32 36,36 32,53 28,36 11,32 28,28" fill={gRank} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="32,18 34.5,29.5 46,32 34.5,34.5 32,46 29.5,34.5 18,32 29.5,29.5" fill="#FFF5C4" />
          <circle cx="32" cy="32" r="4" fill={g1} stroke={stroke} strokeWidth="1.1" />
        </g>
      );
      break;
    case 7: // Диадема флоры
      body = (
        <g>
          <ellipse cx="32" cy="52" rx="20" ry="4" fill={p.glow} />
          <path
            d="M11 43 L16 24 L25 34 L32 16 L39 34 L48 24 L53 43 Q32 49 11 43 Z"
            fill={gRank}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M13 43 Q32 48 51 43" stroke="#FFF4C2" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <polygon points="32,22 36,30 32,37 28,30" fill="#FFF7CC" stroke={stroke} strokeWidth="1.1" />
          <circle cx="17" cy="31" r="2.6" fill={g2} stroke={stroke} strokeWidth="1" />
          <circle cx="47" cy="31" r="2.6" fill={g2} stroke={stroke} strokeWidth="1" />
          <circle cx="32" cy="14" r="2.6" fill="#FFF7CC" stroke={stroke} strokeWidth="1" />
        </g>
      );
      break;
    case 8: // Часы вечности
      body = (
        <g>
          <rect x="17" y="11" width="30" height="4.5" rx="2.2" fill={g3} stroke={stroke} strokeWidth="1.4" />
          <rect x="17" y="48.5" width="30" height="4.5" rx="2.2" fill={g3} stroke={stroke} strokeWidth="1.4" />
          <path
            d="M21 15.5 L43 15.5 C43 25 36 30 32 32 C36 34 43 39 43 48.5 L21 48.5 C21 39 28 34 32 32 C28 30 21 25 21 15.5 Z"
            fill={p.light}
            stroke={stroke}
            strokeWidth="1.5"
          />
          <path d="M24 20 L40 20 C39 26 35 29 32 30.5 C29 29 25 26 24 20 Z" fill={gRank} />
          <path d="M24 47 L40 47 C38 41 35 38 32 37 C29 38 26 41 24 47 Z" fill="#FFE082" />
          <line x1="32" y1="31" x2="32" y2="39" stroke="#FFE082" strokeWidth="1.8" strokeDasharray="2 2" />
        </g>
      );
      break;
    case 9: // Фонарь света
      body = (
        <g>
          <path d="M27 12 Q32 7 37 12" stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M21 18 L43 18 L39 13 L25 13 Z" fill={g3} stroke={stroke} strokeWidth="1.4" />
          <path d="M19 18 L45 18 L49 34 L43 47 L21 47 L15 34 Z" fill={gRank} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="32,22 39,33 32,43 25,33" fill="#FFF7C4" opacity="0.95" />
          <rect x="22" y="47" width="20" height="4" rx="2" fill={g3} stroke={stroke} strokeWidth="1.3" />
          <path d="M32 51 L32 57" stroke={rankColor} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="57.5" r="2.2" fill="#FFE082" stroke={stroke} strokeWidth="0.9" />
        </g>
      );
      break;
    case 10: // Хрустальная арфа
      body = (
        <g>
          <ellipse cx="32" cy="55" rx="16" ry="3.8" fill={p.glow} />
          <path
            d="M44 13 C24 11 13 24 16 40 C18 49 27 54 40 53 L43 47 C32 48 25 43 24 36 C23 26 30 19 42 20 Z"
            fill={gRank}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line x1="41" y1="19" x2="39" y2="48" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="35" y1="20" x2="34" y2="47" stroke="#FFF6C4" strokeWidth="1.4" />
          <line x1="30" y1="22" x2="29.5" y2="46" stroke="#FFF6C4" strokeWidth="1.4" />
          <line x1="25.5" y1="27" x2="25.5" y2="43" stroke="#FFF6C4" strokeWidth="1.2" />
          <path d="M44 10 L45.6 14 L49.6 15.6 L45.6 17.2 L44 21.2 L42.4 17.2 L38.4 15.6 L42.4 14 Z" fill="#FFF7CC" />
        </g>
      );
      break;
    default: // Венец мироздания (11)
      body = (
        <g>
          <circle cx="32" cy="32" r="22" fill={gRank} opacity="0.22" />
          <circle cx="32" cy="32" r="17" fill="none" stroke={rankColor} strokeWidth="2.2" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 32 + Math.cos(rad) * 14;
            const y1 = 32 + Math.sin(rad) * 14;
            const x2 = 32 + Math.cos(rad) * 23;
            const y2 = 32 + Math.sin(rad) * 23;
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={deg % 90 === 0 ? '#FFE27A' : rankColor}
                strokeWidth={deg % 90 === 0 ? '2.4' : '1.6'}
                strokeLinecap="round"
              />
            );
          })}
          <polygon
            points="32,14 45,32 32,50 19,32"
            fill={gRank}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="32,20 39,32 32,44 25,32" fill={g2} />
          <circle cx="32" cy="32" r="5" fill="#FFFDF0" stroke={rankColor} strokeWidth="1.2" />
        </g>
      );
      break;
  }

  return (
    <g>
      {rankCrest}
      {body}
    </g>
  );
}

const SILHOUETTE_PALETTE: BranchPalette = {
  primary: '#8B8089',
  secondary: '#9F949E',
  light: '#B3A9B2',
  deep: '#786D76',
  accent: '#9A9098',
  glow: 'transparent',
  bgSoft: 'transparent',
  border: 'transparent',
  text: '#786D76',
};

export const ItemArtwork: React.FC<ItemArtworkProps> = React.memo(({
  branchId,
  tier,
  size = '100%',
  silhouette = false,
  showRankBadge = true,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const branch = getBranchDefinition(branchId);
  const rank = getRankInfo(tier);
  const p = silhouette ? SILHOUETTE_PALETTE : branch.palette;

  return (
    <div
      className={`relative flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Procedural aura for rank >= 1 */}
      {!silhouette && rank.hasAura && (
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${rank.rankColor}55 0%, transparent 72%)`,
          }}
        />
      )}

      {/* Rotating prism ring for rank >= 3 */}
      {!silhouette && rank.hasPrismRing && (
        <div
          className="absolute inset-[2%] rounded-full border border-dashed animate-rank-spin pointer-events-none"
          style={{ borderColor: `${rank.rankColor}AA` }}
        />
      )}

      <svg
        viewBox="0 0 64 64"
        width="100%"
        height="100%"
        className="relative z-10 overflow-visible"
        aria-hidden="true"
        style={silhouette ? { opacity: 0.34 } : undefined}
      >
        <defs>
          <linearGradient id={`${uid}-g1`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p.secondary} />
            <stop offset="100%" stopColor={p.primary} />
          </linearGradient>
          <linearGradient id={`${uid}-g2`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.light} />
            <stop offset="100%" stopColor={p.secondary} />
          </linearGradient>
          <linearGradient id={`${uid}-g3`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p.accent} />
            <stop offset="100%" stopColor={p.primary} />
          </linearGradient>
          <linearGradient id={`${uid}-grank`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={silhouette ? p.light : rank.rankColor} />
            <stop offset="55%" stopColor={p.secondary} />
            <stop offset="100%" stopColor={p.primary} />
          </linearGradient>
        </defs>

        {rank.rankIndex === 0
          ? renderFamilyForm(branch.family, rank.formIndex, p, uid)
          : renderPrestigeForm(rank.formIndex, rank.rankIndex, p, silhouette ? p.deep : rank.rankColor, uid)}

        {/* Extra sparkles for rank >= 2 */}
        {!silhouette && rank.hasSparkles && (
          <g fill="#FFF9D6" stroke={rank.rankColor} strokeWidth="0.6">
            <path d="M51 11 L52.5 15 L56.5 16.5 L52.5 18 L51 22 L49.5 18 L45.5 16.5 L49.5 15 Z" />
            <path d="M12 16 L13 19 L16 20 L13 21 L12 24 L11 21 L8 20 L11 19 Z" />
          </g>
        )}
      </svg>

      {/* Prestige rank emblem badge (floral/crystal/star/moon/crown symbols instead of numbers) */}
      {!silhouette && showRankBadge && rank.shortBadge && (
        <span
          className="absolute -top-0.5 -right-0.5 z-20 px-1 min-w-[16px] h-[16px] flex items-center justify-center rounded-full text-[9.5px] font-extrabold text-white shadow-sm leading-none"
          style={{ background: rank.rankColor }}
        >
          {rank.shortBadge}
        </span>
      )}
    </div>
  );
});
