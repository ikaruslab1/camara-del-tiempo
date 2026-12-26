import type { PhotoMethodId } from '../data/methods';

/**
 * Miniature specimen emblems representing each historical process's visual materiality
 * on the vintage museum index cards.
 */
export function getSpecimenSvg(methodId: PhotoMethodId): string {
  switch (methodId) {
    case 'daguerrotipo':
      return `
        <svg viewBox="0 0 82 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="goldRim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#E5C06B"/>
              <stop offset="50%" stop-color="#A67A2A"/>
              <stop offset="100%" stop-color="#F0D488"/>
            </linearGradient>
            <radialGradient id="silverPlate" cx="50%" cy="46%" r="58%">
              <stop offset="0%" stop-color="#CFE1E4"/>
              <stop offset="62%" stop-color="#6B8890"/>
              <stop offset="100%" stop-color="#192326"/>
            </radialGradient>
          </defs>
          <rect width="82" height="96" fill="url(#goldRim)"/>
          <rect x="6" y="6" width="70" height="84" rx="14" fill="url(#silverPlate)" stroke="#5B3F12" stroke-width="1.4"/>
          <circle cx="41" cy="37" r="11" fill="#D9E8EA" opacity="0.68"/>
          <path d="M21 76 C24 58, 58 58, 61 76 Z" fill="#C4D8DC" opacity="0.55"/>
          <rect x="3" y="3" width="76" height="90" fill="none" stroke="#F8E4A8" stroke-width="0.7" opacity="0.6"/>
        </svg>`;

    case 'calotipo':
      return `
        <svg viewBox="0 0 82 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="sepiaPaper" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#DEC6A0"/>
              <stop offset="100%" stop-color="#7B5530"/>
            </linearGradient>
            <filter id="caloBlur"><feGaussianBlur stdDeviation="1.4"/></filter>
          </defs>
          <rect width="82" height="96" fill="#2A1D12"/>
          <rect x="6" y="6" width="70" height="84" fill="url(#sepiaPaper)"/>
          <g filter="url(#caloBlur)">
            <path d="M12 68 Q30 42 46 56 T72 48 L72 86 L12 86 Z" fill="#462C15"/>
            <circle cx="56" cy="28" r="9" fill="#F2E2C4"/>
          </g>
          <line x1="41" y1="6" x2="41" y2="90" stroke="#F2E2C4" stroke-width="0.9" stroke-dasharray="3 2" opacity="0.7"/>
          <rect x="41" y="6" width="35" height="84" fill="#1F1208" opacity="0.32"/>
        </svg>`;

    case 'cianotipia':
      return `
        <svg viewBox="0 0 82 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect width="82" height="96" fill="#0C4D86"/>
          <g fill="#FFFFFF">
            <path d="M41 80 L41 18" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
            <ellipse cx="30" cy="60" rx="11" ry="4.5" transform="rotate(-24 30 60)"/>
            <ellipse cx="52" cy="54" rx="11" ry="4.5" transform="rotate(24 52 54)"/>
            <ellipse cx="31" cy="44" rx="10" ry="4" transform="rotate(-26 31 44)"/>
            <ellipse cx="51" cy="38" rx="10" ry="4" transform="rotate(26 51 38)"/>
            <ellipse cx="34" cy="29" rx="7.5" ry="3.4" transform="rotate(-24 34 29)"/>
            <ellipse cx="48" cy="25" rx="7" ry="3.2" transform="rotate(24 48 25)"/>
            <circle cx="41" cy="17" r="3.5"/>
          </g>
        </svg>`;

    case 'heliografia':
      return `
        <svg viewBox="0 0 82 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="pewter" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#9A9792"/>
              <stop offset="55%" stop-color="#5B5853"/>
              <stop offset="100%" stop-color="#292724"/>
            </linearGradient>
            <filter id="helioBlur"><feGaussianBlur stdDeviation="2.6"/></filter>
          </defs>
          <rect width="82" height="96" fill="url(#pewter)"/>
          <g filter="url(#helioBlur)">
            <polygon points="0,34 32,46 32,96 0,96" fill="#2E2D2A"/>
            <polygon points="52,22 82,12 82,96 52,96" fill="#242320"/>
            <polygon points="28,58 58,48 64,96 24,96" fill="#77746F"/>
          </g>
          <g fill="#E5E2DC" opacity="0.22">
            <circle cx="14" cy="18" r="1.2"/><circle cx="38" cy="24" r="1.4"/><circle cx="62" cy="30" r="1.1"/>
            <circle cx="22" cy="48" r="1.3"/><circle cx="48" cy="56" r="1.5"/><circle cx="70" cy="68" r="1.2"/>
            <circle cx="18" cy="76" r="1.4"/><circle cx="44" cy="82" r="1.1"/><circle cx="66" cy="84" r="1.3"/>
          </g>
        </svg>`;
  }
}
