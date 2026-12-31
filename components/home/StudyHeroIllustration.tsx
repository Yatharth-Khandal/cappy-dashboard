export function StudyHeroIllustration() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[330px] lg:mx-0">
      <div className="absolute inset-5 rounded-[2.5rem] bg-gradient-to-br from-indigo-300/50 via-cyan-200/45 to-rose-200/55 blur-2xl" />
      <svg viewBox="0 0 360 250" className="relative w-full drop-shadow-[0_24px_35px_rgba(79,70,229,0.16)]">
        <defs>
          <linearGradient id="hero-window" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#eef2ff" /><stop offset="1" stopColor="#cffafe" /></linearGradient>
          <linearGradient id="hero-book" x1="0" x2="1"><stop stopColor="#4f46e5" /><stop offset="1" stopColor="#7c3aed" /></linearGradient>
          <linearGradient id="hero-cappy" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#efb77d" /><stop offset="1" stopColor="#ae683f" /></linearGradient>
        </defs>
        <circle cx="180" cy="124" r="104" fill="url(#hero-window)" />
        <circle cx="283" cy="48" r="18" fill="#fbbf24" opacity=".9" />
        <path d="M82 154c17-50 50-76 98-76s82 26 98 76v28H82z" fill="#fff" opacity=".82" />
        <path d="M116 153h123v62H116z" rx="12" fill="#c7d2fe" />
        <rect x="124" y="90" width="100" height="72" rx="9" fill="#fff" stroke="#c7d2fe" strokeWidth="3" />
        <path d="M136 106h50M136 117h74M136 128h42" stroke="#a5b4fc" strokeWidth="5" strokeLinecap="round" />
        <circle cx="220" cy="153" r="39" fill="url(#hero-cappy)" />
        <ellipse cx="249" cy="142" rx="23" ry="21" fill="#d9955f" />
        <ellipse cx="238" cy="119" rx="6" ry="10" fill="#bd794d" /><ellipse cx="260" cy="118" rx="6" ry="10" fill="#bd794d" />
        <ellipse cx="270" cy="144" rx="9" ry="7" fill="#754a37" />
        <circle cx="243" cy="139" r="2.2" fill="#332721" /><circle cx="258" cy="139" r="2.2" fill="#332721" />
        <path d="M166 167c21 22 53 30 83 23" fill="none" stroke="#4338ca" strokeWidth="9" strokeLinecap="round" />
        <path d="M164 167c22 23 52 29 83 23" fill="none" stroke="#818cf8" strokeWidth="3" strokeLinecap="round" />
        <path d="m91 77 5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#f59e0b" />
        <path d="m292 111 3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#06b6d4" />
        <rect x="251" y="202" width="64" height="25" rx="12.5" fill="#fff" stroke="#e0e7ff" />
        <circle cx="267" cy="214.5" r="5" fill="#8b5cf6" /><path d="M278 214h25" stroke="#c4b5fd" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <span className="absolute left-0 top-7 inline-flex -rotate-6 items-center gap-1.5 rounded-2xl border border-white/80 bg-white/90 px-3 py-2 text-xs font-bold text-indigo-700 shadow-lg shadow-indigo-950/10"><span className="h-2 w-2 rounded-full bg-cyan-500" />Focus mode</span>
    </div>
  );
}
