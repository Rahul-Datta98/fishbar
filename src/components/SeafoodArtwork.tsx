import type { ArtworkKind } from '../types/pos';

interface SeafoodArtworkProps {
  kind: ArtworkKind;
  accent: 'cyan' | 'amber' | 'pink' | 'emerald';
  className?: string;
}

const ACCENT_PALETTES = {
  cyan: {
    primary: '#00E5FF',
    secondary: '#38BDF8',
    warm: '#FFB800',
    glow: 'rgba(0, 229, 255, 0.28)',
    bgFrom: '#071A2F',
    bgTo: '#0B1124',
  },
  amber: {
    primary: '#FFB800',
    secondary: '#FF6B00',
    warm: '#00E5FF',
    glow: 'rgba(255, 184, 0, 0.28)',
    bgFrom: '#23160A',
    bgTo: '#0C1020',
  },
  pink: {
    primary: '#FF2E93',
    secondary: '#FF6EC7',
    warm: '#FFB800',
    glow: 'rgba(255, 46, 147, 0.28)',
    bgFrom: '#250C22',
    bgTo: '#0B1022',
  },
  emerald: {
    primary: '#00FF87',
    secondary: '#00E5FF',
    warm: '#FFB800',
    glow: 'rgba(0, 255, 135, 0.24)',
    bgFrom: '#07221B',
    bgTo: '#0A1121',
  },
};

export function SeafoodArtwork({ kind, accent, className = '' }: SeafoodArtworkProps) {
  const palette = ACCENT_PALETTES[accent];
  const gradId = `art-grad-${kind}-${accent}`;
  const glowId = `art-glow-${kind}-${accent}`;

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 42%, ${palette.glow}, transparent 68%), linear-gradient(145deg, ${palette.bgFrom} 0%, ${palette.bgTo} 100%)`,
      }}
      aria-hidden="true"
    >
      {/* Subtle neon reef rings */}
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-105"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.primary} />
            <stop offset="100%" stopColor={palette.warm} />
          </linearGradient>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.primary} stopOpacity="0.45" />
            <stop offset="100%" stopColor={palette.primary} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ambient plate glow & wave accents */}
        <circle cx="160" cy="102" r="76" fill={`url(#${glowId})`} />
        <ellipse
          cx="160"
          cy="112"
          rx="108"
          ry="42"
          stroke={palette.primary}
          strokeOpacity="0.24"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        <path
          d="M28 164 Q80 150 132 164 T236 164 T300 158"
          stroke={palette.secondary}
          strokeOpacity="0.22"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Dish-specific luminous neon vector illustration */}
        {(kind === 'pomfret' || kind === 'surmai') && (
          <g className="transition-transform duration-300 origin-center group-hover:-rotate-2">
            {/* Ceramic platter */}
            <ellipse cx="160" cy="116" rx="92" ry="34" fill="#0E172E" stroke={palette.primary} strokeOpacity="0.55" strokeWidth="2" />
            {/* Whole grilled fish silhouette */}
            <path
              d="M78 104 C105 64 185 60 226 100 C185 138 105 138 78 104 Z"
              fill={`url(#${gradId})`}
              fillOpacity="0.92"
              stroke="#FFF8E7"
              strokeWidth="2.5"
            />
            {/* Tail fin */}
            <path
              d="M222 100 L256 76 L246 102 L258 124 Z"
              fill={palette.secondary}
              stroke="#FFF8E7"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Dorsal fin */}
            <path d="M126 70 Q158 48 190 72" stroke={palette.primary} strokeWidth="3.5" strokeLinecap="round" />
            {/* Tandoor grill score marks */}
            <path d="M126 88 L138 114 M148 84 L160 116 M170 86 L182 114" stroke="#060913" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
            {/* Fish eye */}
            <circle cx="104" cy="98" r="5" fill="#060913" stroke="#FFFFFF" strokeWidth="2" />
            {/* Citrus lime wedge */}
            <path d="M98 134 A18 18 0 0 0 132 134 Z" fill="#FFB800" stroke="#FFF" strokeWidth="1.5" />
            {/* Floating neon sparks */}
            <circle cx="80" cy="64" r="3" fill={palette.warm} />
            <circle cx="242" cy="58" r="2.5" fill={palette.primary} />
          </g>
        )}

        {kind === 'prawns' && (
          <g className="transition-transform duration-300 origin-center group-hover:scale-105">
            <ellipse cx="160" cy="118" rx="88" ry="32" fill="#0E172E" stroke={palette.primary} strokeOpacity="0.5" strokeWidth="2" />
            {/* Curled Tiger Prawns */}
            {[
              { tx: -34, ty: -4, rot: -14 },
              { tx: 22, ty: -8, rot: 18 },
              { tx: -4, ty: 14, rot: 4 },
            ].map((p, idx) => (
              <g key={idx} transform={`translate(${160 + p.tx}, ${104 + p.ty}) rotate(${p.rot})`}>
                <path
                  d="M-24 6 C-28 -18 8 -26 24 -8 C32 2 22 18 8 14 C16 6 12 -6 0 -4 C-10 -2 -10 10 -4 14"
                  fill={`url(#${gradId})`}
                  stroke="#FFF7ED"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path d="M-24 6 L-36 16 L-26 20 Z" fill={palette.secondary} stroke="#FFF" strokeWidth="1.4" />
                <path d="M-6 -14 L-4 -4 M8 -14 L6 -4" stroke="#060913" strokeOpacity="0.55" strokeWidth="2" />
              </g>
            ))}
            {/* Herb & garlic butter droplets */}
            <circle cx="110" cy="72" r="4" fill="#00FF87" />
            <circle cx="212" cy="78" r="3.5" fill="#FFB800" />
            <circle cx="164" cy="62" r="3" fill="#00E5FF" />
          </g>
        )}

        {(kind === 'tuna' || kind === 'salmon') && (
          <g className="transition-transform duration-300 origin-center group-hover:-translate-y-1">
            {/* Slate crudo board */}
            <rect x="66" y="72" width="188" height="74" rx="18" fill="#0F172A" stroke={palette.primary} strokeOpacity="0.6" strokeWidth="2" />
            {/* Sashimi / Crudo slices */}
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={`translate(${94 + i * 36}, 90) rotate(-14)`}>
                <rect
                  x="0"
                  y="0"
                  width="26"
                  height="42"
                  rx="8"
                  fill={`url(#${gradId})`}
                  stroke="#FFF"
                  strokeWidth="1.8"
                />
                <path d="M4 12 L22 8 M4 22 L22 18 M4 32 L22 28" stroke="#FFF" strokeOpacity="0.55" strokeWidth="1.5" />
              </g>
            ))}
            {/* Micro-herb & yuzu drops */}
            <circle cx="88" cy="126" r="5" fill="#00FF87" />
            <circle cx="236" cy="88" r="5" fill="#FFB800" />
            <circle cx="222" cy="130" r="3.5" fill="#00E5FF" />
          </g>
        )}

        {kind === 'calamari' && (
          <g className="transition-transform duration-300 origin-center group-hover:rotate-3">
            <ellipse cx="160" cy="120" rx="84" ry="30" fill="#0E172E" stroke={palette.primary} strokeOpacity="0.5" strokeWidth="2" />
            {/* Golden crispy calamari rings */}
            {[
              { cx: 126, cy: 102, r: 22 },
              { cx: 170, cy: 92, r: 24 },
              { cx: 196, cy: 112, r: 20 },
              { cx: 148, cy: 118, r: 21 },
            ].map((ring, idx) => (
              <g key={idx}>
                <circle cx={ring.cx} cy={ring.cy} r={ring.r} fill="none" stroke={`url(#${gradId})`} strokeWidth="10" />
                <circle cx={ring.cx} cy={ring.cy} r={ring.r} fill="none" stroke="#FFFBEB" strokeOpacity="0.6" strokeWidth="1.5" />
              </g>
            ))}
            {/* Aioli dipping cup */}
            <circle cx="232" cy="116" r="14" fill="#FF2E93" stroke="#FFF" strokeWidth="2" />
            <circle cx="232" cy="116" r="6" fill="#FFB800" />
          </g>
        )}

        {(kind === 'crab' || kind === 'lobster') && (
          <g className="transition-transform duration-300 origin-center group-hover:scale-105">
            <ellipse cx="160" cy="120" rx="90" ry="32" fill="#0E172E" stroke={palette.primary} strokeOpacity="0.55" strokeWidth="2" />
            {/* Center carapace */}
            <ellipse cx="160" cy="106" rx="44" ry="30" fill={`url(#${gradId})`} stroke="#FFF" strokeWidth="2.4" />
            {/* Left & Right Claws */}
            <path d="M118 96 C92 84 86 60 104 54 C112 62 110 72 118 74 C114 62 124 54 130 62 C134 74 128 88 122 96 Z" fill={palette.primary} stroke="#FFF" strokeWidth="2" />
            <path d="M202 96 C228 84 234 60 216 54 C208 62 210 72 202 74 C206 62 196 54 190 62 C186 74 192 88 198 96 Z" fill={palette.primary} stroke="#FFF" strokeWidth="2" />
            {/* Legs */}
            <path d="M116 112 L84 126 M120 122 L92 138 M204 112 L236 126 M200 122 L228 138" stroke={palette.warm} strokeWidth="4" strokeLinecap="round" />
            {/* Eyes */}
            <circle cx="146" cy="84" r="4" fill="#FFF" />
            <circle cx="174" cy="84" r="4" fill="#FFF" />
            <circle cx="146" cy="84" r="2" fill="#060913" />
            <circle cx="174" cy="84" r="2" fill="#060913" />
          </g>
        )}

        {(kind === 'oysters' || kind === 'mussels') && (
          <g className="transition-transform duration-300 origin-center group-hover:-translate-y-1">
            <ellipse cx="160" cy="122" rx="88" ry="30" fill="#0E172E" stroke={palette.primary} strokeOpacity="0.5" strokeWidth="2" />
            {[
              { x: 112, y: 102, rot: -18 },
              { x: 162, y: 92, rot: 4 },
              { x: 208, y: 106, rot: 22 },
            ].map((s, idx) => (
              <g key={idx} transform={`translate(${s.x}, ${s.y}) rotate(${s.rot})`}>
                <ellipse cx="0" cy="0" rx="28" ry="18" fill="#172554" stroke={palette.primary} strokeWidth="2.4" />
                <ellipse cx="0" cy="2" rx="18" ry="11" fill={`url(#${gradId})`} fillOpacity="0.88" />
                <circle cx="4" cy="0" r="4" fill="#FFF8E7" />
              </g>
            ))}
            <circle cx="160" cy="128" r="7" fill="#FFB800" stroke="#FFF" strokeWidth="1.5" />
          </g>
        )}

        {(kind === 'tiki_citrus' || kind === 'tiki_blue' || kind === 'tiki_berry') && (
          <g className="transition-transform duration-300 origin-center group-hover:rotate-3">
            {/* Neon martini/tiki glass */}
            <path d="M114 58 L206 58 L160 118 Z" fill={`url(#${gradId})`} fillOpacity="0.88" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
            <line x1="160" y1="118" x2="160" y2="156" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="160" cy="158" rx="28" ry="6" fill="none" stroke={palette.primary} strokeWidth="2.5" />
            {/* Citrus wheel */}
            <circle cx="204" cy="60" r="17" fill="#FFB800" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="204" cy="60" r="11" fill="none" stroke="#FFF7ED" strokeWidth="1.2" strokeDasharray="4 3" />
            {/* Neon straw */}
            <path d="M148 92 L134 38 L114 32" stroke="#FF2E93" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Effervescent bubbles */}
            <circle cx="154" cy="76" r="3.5" fill="#FFF" fillOpacity="0.85" />
            <circle cx="170" cy="82" r="2.5" fill="#FFF" fillOpacity="0.85" />
            <circle cx="162" cy="68" r="2" fill="#FFF" fillOpacity="0.85" />
          </g>
        )}
      </svg>
    </div>
  );
}
