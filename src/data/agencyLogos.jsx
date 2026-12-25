import React from 'react';

/**
 * 24 Official Agencies + A2O Entertainment (for A2O LITE)
 */
export const AGENCIES = [
  { id: 'SM', name: 'SM', fullName: 'SM Entertainment', primary: '#f472b6', secondary: '#fb7185', bg: '#2b1024' },
  { id: 'JYP', name: 'JYP', fullName: 'JYP Entertainment', primary: '#38bdf8', secondary: '#0ea5e9', bg: '#0c2238' },
  { id: 'YG', name: 'YG', fullName: 'YG Entertainment', primary: '#f8fafc', secondary: '#94a3b8', bg: '#11131a' },
  { id: '스타쉽', name: '스타쉽', fullName: 'STARSHIP Ent.', primary: '#f59e0b', secondary: '#fbbf24', bg: '#2a1d08' },
  { id: '쏘스뮤직', name: '쏘스뮤직', fullName: 'SOURCE MUSIC', primary: '#fb7185', secondary: '#f43f5e', bg: '#2b0f17' },
  { id: '어도어', name: '어도어', fullName: 'ADOR', primary: '#60a5fa', secondary: '#a78bfa', bg: '#131d3b' },
  { id: '빌리프랩', name: '빌리프랩', fullName: 'BELIFT LAB', primary: '#e879f9', secondary: '#c084fc', bg: '#261233' },
  { id: '큐브', name: '큐브', fullName: 'CUBE Entertainment', primary: '#3b82f6', secondary: '#2563eb', bg: '#0f1c3a' },
  { id: '하이업', name: '하이업', fullName: 'HIGH UP Ent.', primary: '#34d399', secondary: '#10b981', bg: '#0b2920' },
  { id: '웨이크원', name: '웨이크원', fullName: 'WAKEONE', primary: '#22d3ee', secondary: '#06b6d4', bg: '#0a2530' },
  { id: '모드하우스', name: '모드하우스', fullName: 'MODHAUS', primary: '#a78bfa', secondary: '#8b5cf6', bg: '#1b1436' },
  { id: '더블랙', name: '더블랙', fullName: 'THEBLACKLABEL', primary: '#fde047', secondary: '#eab308', bg: '#1c190a' },
  { id: '어센드', name: '어센드', fullName: 'ASND', primary: '#f97316', secondary: '#fb923c', bg: '#2d1609' },
  { id: '타마고', name: '타마고', fullName: 'TAMAGO Production', primary: '#facc15', secondary: '#fef08a', bg: '#2b2408' },
  { id: 'S2', name: 'S2', fullName: 'S2 Entertainment', primary: '#ef4444', secondary: '#f87171', bg: '#2c0d10' },
  { id: '어트랙트', name: '어트랙트', fullName: 'ATTRAKT', primary: '#ec4899', secondary: '#f472b6', bg: '#2c0f22' },
  { id: '더뮤즈', name: '더뮤즈', fullName: 'THE MUZE Ent.', primary: '#c084fc', secondary: '#e879f9', bg: '#211333' },
  { id: 'RBW', name: 'RBW', fullName: 'RBW Inc.', primary: '#2dd4bf', secondary: '#14b8a6', bg: '#0b2927' },
  { id: 'WM', name: 'WM', fullName: 'WM Entertainment', primary: '#818cf8', secondary: '#6366f1', bg: '#15193a' },
  { id: 'IST', name: 'IST', fullName: 'IST Entertainment', primary: '#4ade80', secondary: '#22c55e', bg: '#0d2918' },
  { id: 'FNC', name: 'FNC', fullName: 'FNC Entertainment', primary: '#fb923c', secondary: '#f97316', bg: '#2d190b' },
  { id: '울림', name: '울림', fullName: 'Woollim Ent.', primary: '#38bdf8', secondary: '#7dd3fc', bg: '#0e2233' },
  { id: '드림티', name: '드림티', fullName: 'DreamT Ent.', primary: '#fb7185', secondary: '#fda4af', bg: '#2d121a' },
  { id: '바나나컬쳐', name: '바나나컬쳐', fullName: 'Banana Culture', primary: '#fde047', secondary: '#facc15', bg: '#292408' },
  { id: 'A2O', name: 'A2O', fullName: 'A2O Entertainment', primary: '#22d3ee', secondary: '#a3e635', bg: '#0b2229' }
];

export const AGENCY_MAP = AGENCIES.reduce((acc, a) => {
  acc[a.id] = a;
  return acc;
}, {});

export function getAgencyMeta(id) {
  return AGENCY_MAP[id] || AGENCIES[0];
}

/**
 * Custom High-Contrast SVG Emblem Component for all agencies
 */
export function AgencyLogo({ agency = 'SM', size = 36, className = '' }) {
  const meta = getAgencyMeta(agency);
  const { id, primary, secondary, bg } = meta;
  const gradId = `ag-grad-${id.replace(/[^a-zA-Z0-9]/g, '')}-${size}`;

  const renderMark = () => {
    switch (id) {
      case 'SM':
        return (
          <g>
            <circle cx="32" cy="32" r="22" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.8" />
            <text x="32" y="39" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="20" letterSpacing="-1">
              SM
            </text>
            <circle cx="48" cy="18" r="3" fill={primary} />
          </g>
        );
      case 'JYP':
        return (
          <g>
            <polygon points="32,8 56,22 56,42 32,56 8,42 8,22" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.8" />
            <text x="32" y="38" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="17" letterSpacing="0.5">
              JYP
            </text>
          </g>
        );
      case 'YG':
        return (
          <g>
            <rect x="10" y="10" width="44" height="44" rx="8" fill="none" stroke="#fff" strokeWidth="2.8" />
            <path d="M10 44 L54 20" stroke={secondary} strokeWidth="1.5" opacity="0.35" />
            <text x="32" y="39" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="21" letterSpacing="-0.5">
              YG
            </text>
          </g>
        );
      case '스타쉽':
        return (
          <g>
            <polygon
              points="32,8 37.5,23 53,23 40.5,32.5 45,48 32,38.5 19,48 23.5,32.5 11,23 26.5,23"
              fill={`url(#${gradId})`}
              opacity="0.92"
            />
            <circle cx="32" cy="30" r="6" fill={bg} />
            <text x="32" y="33.5" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="9">
              S
            </text>
          </g>
        );
      case '쏘스뮤직':
        return (
          <g>
            <path d="M14 44 L26 16 L38 44 L50 16" fill="none" stroke={`url(#${gradId})`} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="26" cy="16" r="3" fill="#fff" />
            <circle cx="50" cy="16" r="3" fill="#fff" />
          </g>
        );
      case '어도어':
        return (
          <g>
            <path d="M16 44 C16 20, 48 20, 48 44" fill="none" stroke={`url(#${gradId})`} strokeWidth="3.2" />
            <circle cx="24" cy="24" r="4" fill={primary} />
            <circle cx="40" cy="24" r="4" fill={secondary} />
            <text x="32" y="45" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="12" letterSpacing="1">
              ADOR
            </text>
          </g>
        );
      case '빌리프랩':
        return (
          <g>
            <rect x="12" y="14" width="40" height="36" rx="18" fill="none" stroke={`url(#${gradId})`} strokeWidth="3" />
            <line x1="12" y1="32" x2="52" y2="32" stroke={primary} strokeWidth="2" opacity="0.55" />
            <text x="32" y="38" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="15" letterSpacing="1">
              BLF
            </text>
          </g>
        );
      case '큐브':
        return (
          <g>
            <polygon points="32,10 52,21 52,43 32,54 12,43 12,21" fill={`url(#${gradId})`} fillOpacity="0.22" stroke={primary} strokeWidth="2.8" />
            <path d="M32 10 L32 32 L52 21 M32 32 L12 21" stroke={primary} strokeWidth="2" opacity="0.7" />
            <text x="32" y="46" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="11">
              CUBE
            </text>
          </g>
        );
      case '하이업':
        return (
          <g>
            <path d="M16 44 L32 14 L48 44" fill="none" stroke={`url(#${gradId})`} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M23 44 L32 28 L41 44" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case '웨이크원':
        return (
          <g>
            <circle cx="32" cy="32" r="21" fill="none" stroke={primary} strokeWidth="2.5" strokeDasharray="6 3" />
            <text x="32" y="38" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="16">
              W1
            </text>
          </g>
        );
      case '모드하우스':
        return (
          <g>
            <polygon points="32,10 52,26 46,50 18,50 12,26" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.8" />
            <text x="32" y="39" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="14" letterSpacing="0.5">
              MOD
            </text>
          </g>
        );
      case '더블랙':
        return (
          <g>
            <rect x="9" y="16" width="46" height="32" rx="4" fill="#09090b" stroke={primary} strokeWidth="2.6" />
            <text x="32" y="37" textAnchor="middle" fill={primary} fontWeight="900" fontSize="14" letterSpacing="1">
              TBL
            </text>
          </g>
        );
      case '어센드':
        return (
          <g>
            <polygon points="32,10 52,48 12,48" fill="none" stroke={`url(#${gradId})`} strokeWidth="3" strokeLinejoin="round" />
            <line x1="21" y1="36" x2="43" y2="36" stroke="#fff" strokeWidth="2.5" />
            <circle cx="32" cy="24" r="3" fill={primary} />
          </g>
        );
      case '타마고':
        return (
          <g>
            <ellipse cx="32" cy="33" rx="16" ry="20" fill="#fff" fillOpacity="0.14" stroke={primary} strokeWidth="2.8" />
            <circle cx="32" cy="36" r="8" fill={primary} />
            <circle cx="29.5" cy="33.5" r="2.2" fill="#fff" opacity="0.8" />
          </g>
        );
      case 'S2':
        return (
          <g>
            <path
              d="M32 49 C18 39 12 31 12 23 C12 16 17 12 23 12 C27.5 12 30.5 14.8 32 18 C33.5 14.8 36.5 12 41 12 C47 12 52 16 52 23 C52 31 46 39 32 49 Z"
              fill={`url(#${gradId})`}
              fillOpacity="0.28"
              stroke={primary}
              strokeWidth="2.6"
            />
            <text x="32" y="35" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="16">
              S2
            </text>
          </g>
        );
      case '어트랙트':
        return (
          <g>
            <circle cx="26" cy="32" r="13" fill="none" stroke={primary} strokeWidth="2.8" />
            <circle cx="38" cy="32" r="13" fill="none" stroke="#fff" strokeWidth="2.4" opacity="0.85" />
            <text x="32" y="36" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="11">
              AT
            </text>
          </g>
        );
      case '더뮤즈':
        return (
          <g>
            <path d="M16 44 L16 20 L32 34 L48 20 L48 44" fill="none" stroke={`url(#${gradId})`} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="32" cy="16" r="3.2" fill="#fff" />
          </g>
        );
      case 'RBW':
        return (
          <g>
            <path d="M14 40 A18 18 0 0 1 50 40" fill="none" stroke={primary} strokeWidth="3.4" strokeLinecap="round" />
            <path d="M20 40 A12 12 0 0 1 44 40" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
            <text x="32" y="51" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="11" letterSpacing="1">
              RBW
            </text>
          </g>
        );
      case 'WM':
        return (
          <g>
            <rect x="11" y="13" width="42" height="38" rx="10" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.8" />
            <text x="32" y="38" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="16">
              WM
            </text>
          </g>
        );
      case 'IST':
        return (
          <g>
            <circle cx="32" cy="32" r="20" fill={`url(#${gradId})`} fillOpacity="0.18" stroke={primary} strokeWidth="2.8" />
            <text x="32" y="38" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="17" letterSpacing="1">
              IST
            </text>
          </g>
        );
      case 'FNC':
        return (
          <g>
            <polygon points="14,14 50,14 54,32 50,50 14,50 10,32" fill="none" stroke={primary} strokeWidth="2.8" />
            <text x="32" y="38" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="16">
              FNC
            </text>
          </g>
        );
      case '울림':
        return (
          <g>
            <circle cx="32" cy="32" r="21" fill="none" stroke={primary} strokeWidth="2" opacity="0.5" />
            <circle cx="32" cy="32" r="14" fill="none" stroke={primary} strokeWidth="2.6" />
            <circle cx="32" cy="32" r="6" fill="#fff" />
          </g>
        );
      case '드림티':
        return (
          <g>
            <path d="M16 20 L48 20 M32 20 L32 48" stroke={`url(#${gradId})`} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="44" cy="36" r="5" fill={secondary} />
          </g>
        );
      case '바나나컬쳐':
        return (
          <g>
            <path d="M20 44 C26 48, 46 40, 46 18 C42 30, 30 36, 20 44 Z" fill={primary} stroke="#fff" strokeWidth="1.5" />
            <text x="26" y="29" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="11">
              BC
            </text>
          </g>
        );
      case 'A2O':
        return (
          <g>
            <polygon points="32,8 54,32 32,56 10,32" fill={`url(#${gradId})`} fillOpacity="0.2" stroke={`url(#${gradId})`} strokeWidth="2.8" />
            <text x="32" y="37" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="14.5" letterSpacing="0.5">
              A2O
            </text>
          </g>
        );
      default:
        return (
          <text x="32" y="38" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="16">
            {id.slice(0, 2)}
          </text>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 select-none ${className}`}
      aria-label={`${meta.name} 엠블럼`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={primary} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="14" fill={bg} stroke={primary} strokeOpacity="0.5" strokeWidth="2" />
      {renderMark()}
    </svg>
  );
}
