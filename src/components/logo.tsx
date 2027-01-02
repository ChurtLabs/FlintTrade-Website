/** The FlintTrade mark: an F with a struck spark. Takes its colour from the text around it. */
export function LogoIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
      <rect x="3" y="3" width="5" height="26" rx="1" fill="currentColor" />
      <rect x="3" y="3" width="20" height="5" rx="1" fill="currentColor" />
      <rect x="3" y="13" width="14" height="5" rx="1" fill="currentColor" />
      <polygon points="24,1 29,6 24,11 21,7 24,5 21,3" fill="#22c55e" />
      <polygon points="25,0 28,3 26,3 24,1" fill="#4ade80" opacity="0.75" />
    </svg>
  );
}
