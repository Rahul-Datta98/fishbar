export function ChalkboardFrame() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Subtle stone chalkboard grain overlay */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.055]" xmlns="http://www.w3.org/2000/svg">
        <filter id="chalk-slate-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#chalk-slate-grain)" />
      </svg>

      {/* Reference-style rough brushed white chalk/plaster outer left & right margins (visible on xl+) */}
      <svg
        viewBox="0 0 100 1000"
        preserveAspectRatio="none"
        className="hidden xl:block absolute left-0 top-0 h-full w-16 2xl:w-24 opacity-[0.9]"
      >
        <defs>
          <filter id="torn-chalk-left" x="-30%" y="-5%" width="180%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035 0.015" numOctaves="4" seed="11" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="26" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <path
          d="M0 0 L42 0 C22 70, 5 110, 12 185 C18 250, 2 310, 20 390 C34 455, 8 530, 32 610 C48 665, 16 740, 26 820 C36 900, 58 955, 74 1000 L0 1000 Z"
          fill="#EAEAE6"
          filter="url(#torn-chalk-left)"
        />
      </svg>

      <svg
        viewBox="0 0 100 1000"
        preserveAspectRatio="none"
        className="hidden xl:block absolute right-0 top-0 h-full w-16 2xl:w-24 opacity-[0.9]"
      >
        <defs>
          <filter id="torn-chalk-right" x="-50%" y="-5%" width="180%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035 0.015" numOctaves="4" seed="27" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="26" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <path
          d="M100 0 L58 0 C74 65, 86 125, 72 205 C56 290, 92 365, 76 445 C62 520, 88 595, 70 675 C56 745, 84 820, 66 895 C54 945, 38 975, 28 1000 L100 1000 Z"
          fill="#EAEAE6"
          filter="url(#torn-chalk-right)"
        />
      </svg>

      {/* Delicate rustic coiled kitchen twine accents near lower left/right margins (like reference) */}
      <svg
        viewBox="0 0 140 160"
        className="hidden 2xl:block absolute left-3 top-[46%] w-24 opacity-65"
        fill="none"
      >
        <path
          d="M-8 32 C34 18, 66 44, 48 76 C30 108, -4 96, 14 70 C32 44, 78 62, 62 104 C48 140, 12 146, -6 132"
          stroke="#C5B49A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M-8 32 C34 18, 66 44, 48 76 C30 108, -4 96, 14 70 C32 44, 78 62, 62 104 C48 140, 12 146, -6 132"
          stroke="#7A6852"
          strokeWidth="1.2"
          strokeDasharray="4 5"
          strokeLinecap="round"
        />
      </svg>

      <svg
        viewBox="0 0 140 160"
        className="hidden 2xl:block absolute right-3 top-[42%] w-24 opacity-65"
        fill="none"
      >
        <path
          d="M148 28 C102 18, 72 48, 92 78 C112 108, 144 90, 124 66 C104 42, 62 66, 80 108 C96 142, 130 146, 148 130"
          stroke="#C5B49A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M148 28 C102 18, 72 48, 92 78 C112 108, 144 90, 124 66 C104 42, 62 66, 80 108 C96 142, 130 146, 148 130"
          stroke="#7A6852"
          strokeWidth="1.2"
          strokeDasharray="4 5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
