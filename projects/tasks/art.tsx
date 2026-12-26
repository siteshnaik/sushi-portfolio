/** The salmon nigiri of this project's dish, the same drawing as the site icon. */
export function Nigiri({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="4 10 56 44" aria-hidden="true">
      <rect x="10" y="32" width="44" height="19" rx="9.5" fill="#FBFAEF" stroke="#17323A" strokeWidth="3" />
      <path
        d="M7 35c0-14 11-21 26-21s24 8 24 21c0 3-3 4-6 3-12-4-26-4-38 0-3 1-6 0-6-3z"
        fill="#FF8A5C"
        stroke="#17323A"
        strokeWidth="3"
      />
      <path d="M21 20l-5 9M33 18l-3 9M45 21l-1 9" stroke="#FFD2B8" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyPlate() {
  return (
    <svg viewBox="0 0 96 44" width="96" height="44" aria-hidden="true">
      <ellipse cx="48" cy="28" rx="44" ry="13" fill="#F2FBF5" stroke="#2456A6" strokeWidth="3" />
      <ellipse cx="48" cy="27" rx="30" ry="7" fill="none" stroke="#2456A6" strokeWidth="1.5" />
      <path d="M58 6L90 24M64 3l28 15" stroke="#7A4A35" strokeWidth="3" strokeLinecap="round" />
      <path d="M22 26c3-9 12-8 12 0z" fill="#8CC63F" stroke="#17323A" strokeWidth="2" />
    </svg>
  );
}

export function Grip() {
  return (
    <svg viewBox="0 0 12 20" width="12" height="20" fill="currentColor" aria-hidden="true">
      {[3, 10, 17].map((y) => (
        <g key={y}>
          <circle cx="3" cy={y} r="2" />
          <circle cx="9" cy={y} r="2" />
        </g>
      ))}
    </svg>
  );
}
