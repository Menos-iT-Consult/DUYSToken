export function VerifiedBadge({ size = 16 }: { size?: number }) {
  return (
    <span
      className="verified-badge"
      role="img"
      aria-label="Verified"
      title="Verified"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="9" fill="#21A66A" />
        <path d="M6.2 10.2l2.4 2.4 5.2-5.2" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
