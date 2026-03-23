interface PoolTableSVGProps {
  width?: number;
  height?: number;
  className?: string;
}

export function PoolTableSVG({
  width = 160,
  height = 100,
  className = "",
}: PoolTableSVGProps) {
  const pw = width;
  const ph = height;
  const pr = 8;
  const pocketR = Math.max(5, pw * 0.04);
  const cushion = Math.max(6, pw * 0.04);
  const ballR = Math.max(3, pw * 0.025);

  const pockets = [
    { x: cushion, y: cushion, key: "tl" },
    { x: pw / 2, y: cushion * 0.6, key: "tm" },
    { x: pw - cushion, y: cushion, key: "tr" },
    { x: cushion, y: ph - cushion, key: "bl" },
    { x: pw / 2, y: ph - cushion * 0.6, key: "bm" },
    { x: pw - cushion, y: ph - cushion, key: "br" },
  ];

  return (
    <svg
      width={pw}
      height={ph}
      viewBox={`0 0 ${pw} ${ph}`}
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="feltGrad" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#1FB56A" />
          <stop offset="100%" stopColor="#0A6B3A" />
        </radialGradient>
        <radialGradient id="cushionGrad" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#0F5C32" />
          <stop offset="100%" stopColor="#083D22" />
        </radialGradient>
      </defs>

      <rect
        x={0}
        y={0}
        width={pw}
        height={ph}
        rx={pr + 2}
        ry={pr + 2}
        fill="url(#cushionGrad)"
      />
      <rect
        x={cushion / 2}
        y={cushion / 2}
        width={pw - cushion}
        height={ph - cushion}
        rx={pr}
        ry={pr}
        fill="url(#feltGrad)"
      />

      <line
        x1={pw / 2}
        y1={cushion}
        x2={pw / 2}
        y2={ph - cushion}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={0.8}
        strokeDasharray="3 3"
      />
      <path
        d={`M ${pw * 0.28} ${ph * 0.3} A ${ph * 0.2} ${ph * 0.2} 0 0 0 ${pw * 0.28} ${ph * 0.7}`}
        fill="none"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={0.8}
      />

      {pockets.map((p) => (
        <circle
          key={p.key}
          cx={p.x}
          cy={p.y}
          r={pocketR}
          fill="#050D08"
          opacity={0.9}
        />
      ))}

      <circle cx={pw * 0.65} cy={ph / 2} r={ballR} fill="white" opacity={0.9} />
      <circle
        cx={pw * 0.65 - ballR * 0.25}
        cy={ph / 2 - ballR * 0.25}
        r={ballR * 0.3}
        fill="rgba(255,255,255,0.6)"
      />
      <circle
        cx={pw * 0.38}
        cy={ph / 2}
        r={ballR}
        fill="#E53E3E"
        opacity={0.85}
      />
    </svg>
  );
}
