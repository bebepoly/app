export function BrandEmblem({ className = 'w-9 h-9', ...props }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="9"
        fill="#151B17"
        stroke="rgba(236, 231, 218, 0.22)"
        strokeWidth="1.5"
      />
      <rect x="6" y="6" width="24" height="5.5" rx="2.5" fill="#2D8A56" />
      <rect
        x="10.5"
        y="14.5"
        width="15"
        height="15"
        rx="4"
        fill="#E5A93C"
      />
      <circle cx="14.5" cy="18.5" r="1.4" fill="#12100B" />
      <circle cx="21.5" cy="18.5" r="1.4" fill="#12100B" />
      <circle cx="18" cy="22" r="1.4" fill="#12100B" />
      <circle cx="14.5" cy="25.5" r="1.4" fill="#12100B" />
      <circle cx="21.5" cy="25.5" r="1.4" fill="#12100B" />
    </svg>
  );
}

export function TragoIcon({ className = 'w-5 h-5', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M6 5h10v13a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V5Z" />
      <path d="M16 8h2.2a2.3 2.3 0 0 1 2.3 2.3v2.4A2.3 2.3 0 0 1 18.2 15H16" />
      <path d="M6 8.5h10" />
      <path d="M9.5 12v5" />
      <path d="M12.5 12v5" />
    </svg>
  );
}

export function MedioVasoIcon({ className = 'w-5 h-5', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M6.5 4h11l-1.4 15.2a2 2 0 0 1-2 1.8H9.9a2 2 0 0 1-2-1.8L6.5 4Z" />
      <path d="M7.3 12.5c1.5-.8 3.2.8 4.7 0s3.2.8 4.7 0" />
      <path d="M8.1 17.5h7.8" />
    </svg>
  );
}

export function ChupitoIcon({ className = 'w-5 h-5', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M7 5h10l-1.5 15h-7L7 5Z" />
      <path d="M8.1 16h7.8" />
      <path d="M7.6 10.5h8.8" />
    </svg>
  );
}

const DIE_PIPS = {
  1: [[12, 12]],
  2: [
    [8.5, 8.5],
    [15.5, 15.5],
  ],
  3: [
    [8.5, 8.5],
    [12, 12],
    [15.5, 15.5],
  ],
  4: [
    [8.5, 8.5],
    [15.5, 8.5],
    [8.5, 15.5],
    [15.5, 15.5],
  ],
  5: [
    [8.5, 8.5],
    [15.5, 8.5],
    [12, 12],
    [8.5, 15.5],
    [15.5, 15.5],
  ],
  6: [
    [8.5, 8],
    [15.5, 8],
    [8.5, 12],
    [15.5, 12],
    [8.5, 16],
    [15.5, 16],
  ],
};

export function DieFaceIcon({ value = 1, className = 'w-6 h-6', ...props }) {
  const pips = DIE_PIPS[value] || DIE_PIPS[1];
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r="1.35"
          fill="currentColor"
          stroke="none"
        />
      ))}
    </svg>
  );
}

export function JailBarsIcon({ className = 'w-5 h-5', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M4 5h16" />
      <path d="M4 19h16" />
      <path d="M7.5 5v14" />
      <path d="M12 5v14" />
      <path d="M16.5 5v14" />
    </svg>
  );
}

export function UberCarIcon({ className = 'w-5 h-5', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M9.5 6h5l.8 2.5H8.7L9.5 6Z" />
      <path d="M5 13l1.7-4.5h10.6L19 13" />
      <path d="M4 13h16v4.5a1 1 0 0 1-1 1h-1.5" />
      <path d="M6.5 18.5H5a1 1 0 0 1-1-1V13" />
      <path d="M9.5 18.5h5" />
      <circle cx="8" cy="18.5" r="1.5" />
      <circle cx="16" cy="18.5" r="1.5" />
    </svg>
  );
}

export function PotIcon({ className = 'w-5 h-5', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="M10 15.5v-7h2.8a2.2 2.2 0 0 1 0 4.4H10" />
    </svg>
  );
}

export function SuddenDeathIcon({ className = 'w-5 h-5', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M13 3L5.5 13h5.5l-1 8L18.5 11H13V3Z" />
    </svg>
  );
}

export function DrinkIconByType({ type, className = 'w-5 h-5', ...props }) {
  if (type === 'mediosVasos' || type === 'medio_vaso') {
    return <MedioVasoIcon className={className} {...props} />;
  }
  if (type === 'chupitos' || type === 'chupito') {
    return <ChupitoIcon className={className} {...props} />;
  }
  return <TragoIcon className={className} {...props} />;
}
