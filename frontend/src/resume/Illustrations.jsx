// تصویرهای کارت‌های «سابقه شغلی»

export function PfChart() {
  return (
    <svg viewBox="0 0 300 190">
      <rect width="300" height="190" style={{ fill: 'var(--thumb)' }} />
      <rect x="14" y="14" width="272" height="162" rx="6" style={{ fill: 'var(--card)' }} />
      <rect x="26" y="26" width="60" height="30" rx="4" fill="#4cb470" />
      <rect x="96" y="26" width="60" height="30" rx="4" fill="#d6ece0" />
      <rect x="166" y="26" width="60" height="30" rx="4" fill="#d6ece0" />
      <rect x="236" y="26" width="38" height="30" rx="4" fill="#2d3b55" />
      <g fill="#4cb470">
        <rect x="30" y="130" width="22" height="34" />
        <rect x="62" y="108" width="22" height="56" />
        <rect x="94" y="120" width="22" height="44" />
        <rect x="126" y="88" width="22" height="76" />
      </g>
      <path d="M170 150l24-22 22 10 24-40 22 14" stroke="currentColor" strokeWidth="3" fill="none" strokeLinejoin="round" />
    </svg>
  )
}

export function PfDatabase() {
  return (
    <svg viewBox="0 0 300 190">
      <rect width="300" height="190" style={{ fill: 'var(--thumb)' }} />
      <g style={{ fill: 'var(--card)' }} stroke="currentColor" strokeWidth="3">
        <ellipse cx="90" cy="50" rx="46" ry="14" />
        <path d="M44 50v70c0 8 20 14 46 14s46-6 46-14V50" />
        <path d="M44 85c0 8 20 14 46 14s46-6 46-14" fill="none" />
      </g>
      <g fill="#4cb470">
        <rect x="170" y="40" width="96" height="16" rx="3" />
        <rect x="170" y="66" width="70" height="16" rx="3" opacity=".7" />
        <rect x="170" y="92" width="86" height="16" rx="3" opacity=".5" />
        <rect x="170" y="118" width="54" height="16" rx="3" opacity=".35" />
      </g>
      <path d="M140 100h20m-8-8 8 8-8 8" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export function PfTerminal() {
  return (
    <svg viewBox="0 0 300 190">
      <rect width="300" height="190" style={{ fill: 'var(--thumb)' }} />
      <rect x="14" y="14" width="272" height="162" rx="6" fill="#2d3b55" />
      <circle cx="30" cy="28" r="4" fill="#ff8a65" />
      <circle cx="44" cy="28" r="4" fill="#ffd54f" />
      <circle cx="58" cy="28" r="4" fill="#4cb470" />
      <g>
        <rect x="30" y="48" width="70" height="8" rx="4" fill="#4cb470" />
        <rect x="44" y="68" width="120" height="8" rx="4" fill="#8aa0c8" />
        <rect x="44" y="88" width="90" height="8" rx="4" fill="#e0b2ff" />
        <rect x="44" y="108" width="140" height="8" rx="4" fill="#8aa0c8" />
        <rect x="30" y="128" width="50" height="8" rx="4" fill="#4cb470" />
      </g>
      <path d="M232 120l8-22 8 22 22 8-22 8-8 22-8-22-22-8z" fill="#4cb470" />
    </svg>
  )
}
