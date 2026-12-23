export function WaveDividerTop({ fill = '#FFFFFF' }: { fill?: string }) {
  return (
    <div className="w-full overflow-hidden leading-none pointer-events-none select-none -mb-px" aria-hidden="true">
      <svg
        viewBox="0 0 1440 96"
        className="w-full h-12 sm:h-16 md:h-20 block"
        preserveAspectRatio="none"
      >
        <path
          d="M0,48 C220,98 440,6 720,52 C1000,98 1220,12 1440,56 L1440,96 L0,96 Z"
          fill={fill}
        />
      </svg>
    </div>
  );
}

export function WaveDividerGentle({
  topFill = '#FFFFFF',
  bottomFill = '#F6FBFF',
}: {
  topFill?: string;
  bottomFill?: string;
}) {
  return (
    <div
      className="w-full overflow-hidden leading-none pointer-events-none select-none"
      style={{ backgroundColor: topFill }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 84"
        className="w-full h-10 sm:h-14 md:h-16 block"
        preserveAspectRatio="none"
      >
        <path
          d="M0,24 C240,84 480,0 760,44 C1040,88 1260,18 1440,42 L1440,84 L0,84 Z"
          fill={bottomFill}
        />
      </svg>
    </div>
  );
}

export function HeartbeatLineSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 72"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M0 40 H150 L175 18 L205 60 L232 10 L258 54 L280 40 H360 L380 28 L398 50 L416 40 H560"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-heartbeat-draw"
      />
    </svg>
  );
}

export function FloatingCloudSvg({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 68" fill="currentColor" className={className} aria-hidden="true">
      <path d="M98 62H24C12 62 4 54 4 44C4 35 11 27 20 26C23 13 35 4 49 4C62 4 74 12 78 24C80 23 82 23 84 23C97 23 108 32 108 44C108 54 104 62 98 62Z" />
    </svg>
  );
}

export function PlayfulStarSvg({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="currentColor" className={className} aria-hidden="true">
      <path d="M24 3 C25.8 14.5 33.5 22.2 45 24 C33.5 25.8 25.8 33.5 24 45 C22.2 33.5 14.5 25.8 3 24 C14.5 22.2 22.2 14.5 24 3 Z" />
    </svg>
  );
}

export function RainbowArcSvg({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 90" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 82 A64 64 0 0 1 144 82"
        stroke="#F97316"
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M34 82 A46 46 0 0 1 126 82"
        stroke="#FBBF24"
        strokeWidth="11"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d="M52 82 A28 28 0 0 1 108 82"
        stroke="#0D9488"
        strokeWidth="10"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

export function ServiceMiniIllustration({
  variant,
  color,
}: {
  variant: 'nutrition' | 'emergency';
  color: string;
}) {
  if (variant === 'nutrition') {
    return (
      <svg viewBox="0 0 220 140" className="w-full h-full" aria-hidden="true">
        <circle cx="170" cy="36" r="46" fill={color} opacity="0.1" />
        <circle cx="52" cy="112" r="38" fill="#F59E0B" opacity="0.12" />
        <g transform="translate(65, 22)" className="animate-float-slow">
          <path
            d="M46 22 C66 20 84 36 80 62 C76 86 58 98 46 96 C34 98 16 86 12 62 C8 36 26 20 46 22 Z"
            fill={color}
            opacity="0.9"
          />
          <path
            d="M46 22 C46 10 56 4 68 6 C65 18 55 23 46 22 Z"
            fill="#F59E0B"
          />
          <circle cx="34" cy="54" r="4.5" fill="#FFFFFF" />
          <circle cx="58" cy="54" r="4.5" fill="#FFFFFF" />
          <path
            d="M36 69 Q46 78 56 69"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 140" className="w-full h-full" aria-hidden="true">
      <circle cx="48" cy="36" r="44" fill={color} opacity="0.1" />
      <circle cx="182" cy="110" r="38" fill="#F97316" opacity="0.1" />
      <g transform="translate(64, 24)" className="animate-float-reverse">
        <rect x="8" y="8" width="76" height="76" rx="26" fill={color} opacity="0.14" />
        <rect x="38" y="22" width="16" height="48" rx="6" fill={color} />
        <rect x="22" y="38" width="48" height="16" rx="6" fill={color} />
      </g>
      <path
        d="M12 108 H66 L78 90 L94 122 L110 84 L124 108 H208"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity="0.65"
        className="animate-heartbeat-draw"
      />
    </svg>
  );
}
