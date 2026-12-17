/** Small hand-made pieces of the Neo Brutalism look: app badge, line-art people and flat shapes. All original drawings. */

const INK = "#111111";

/** Cream rounded square with a bold "27" and a green sprout (the app mark). */
export function AppBadge({ size = 72, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" className={className} aria-hidden="true">
      <rect x="7" y="7" width="70" height="70" rx="18" fill={INK} />
      <rect x="3" y="3" width="70" height="70" rx="18" fill="#FFF8E7" stroke={INK} strokeWidth="3.5" />
      <text x="38" y="60" textAnchor="middle" fontFamily="var(--font-archivo), sans-serif" fontSize="34" fill={INK}>27</text>
      <path d="M50 30c0-6 1-9 1-12" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M51 20c-6-6-13-4-14-1 4 4 10 5 14 1z" fill="#7ED957" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M51 20c4-7 11-8 13-5-3 5-8 7-13 5z" fill="#7ED957" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/** Line-art student with curly hair and a hoodie, peeking over the edge below and holding it. */
export function PeekingStudent({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {/* hoodie body */}
      <path d="M38 120c2-22 18-36 42-36s40 14 42 36" fill="#FFF8E7" />
      <path d="M64 88l16 14 16-14" />
      <path d="M72 96v14M88 96v14" strokeWidth="2.5" />
      {/* neck + head */}
      <path d="M72 80v8M88 80v8" />
      <ellipse cx="80" cy="56" rx="24" ry="27" fill="#FFF8E7" />
      {/* curly hair */}
      <path d="M55 52c-4-10 0-24 12-28 3-7 16-9 22-4 9-3 19 4 18 14 6 4 5 13 1 17-3-6-9-9-12-15-6 5-16 6-23 2-5 5-11 9-18 14z" fill={INK} />
      {/* face */}
      <circle cx="70" cy="58" r="2.8" fill={INK} stroke="none" />
      <circle cx="90" cy="58" r="2.8" fill={INK} stroke="none" />
      <path d="M66 50l7-2M87 48l7 2" strokeWidth="2.5" />
      <path d="M70 68c5 7 15 7 20 0" fill="#FF8A80" />
      <path d="M56 60c-4 0-5 7 0 8M104 60c4 0 5 7 0 8" strokeWidth="2.5" />
      {/* hands holding the edge */}
      <path d="M26 120c0-9 4-14 10-14s9 5 9 14" fill="#FFF8E7" />
      <path d="M115 120c0-9 4-14 10-14s9 5 9 14" fill="#FFF8E7" />
      <path d="M31 112v8M36 110v10M120 112v8M125 110v10" strokeWidth="2" />
      {/* "hi" sparks */}
      <path d="M126 22l8-8M132 32l10-3M122 14l2-10" strokeWidth="3" />
    </svg>
  );
}

/** Round line-art avatar: a smiling face with a jasmine-flower braid. Used when there is no photo. */
export function AvatarFace({ size = 52, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="32" cy="32" r="30" fill="#FFF8E7" strokeWidth="3" />
      <path d="M14 58c3-9 10-13 18-13s15 4 18 13" fill="#FFC93C" />
      <path d="M27 40v5M37 40v5" />
      <ellipse cx="32" cy="29" rx="12" ry="13" fill="#FFF8E7" />
      <path d="M20 29c-1-10 5-17 12-17s13 6 12 16c-4-1-9-5-11-9-3 5-8 8-13 10z" fill={INK} />
      <path d="M43 22c5 3 6 12 3 20" stroke={INK} strokeWidth="4" />
      <circle cx="47" cy="30" r="2" fill="#fff" />
      <circle cx="47" cy="35" r="2" fill="#fff" />
      <circle cx="28" cy="30" r="1.3" fill={INK} stroke="none" />
      <circle cx="36" cy="30" r="1.3" fill={INK} stroke="none" />
      <path d="M28 35c2 2.5 6 2.5 8 0" />
      <circle cx="32" cy="23.5" r="1" fill="#FF5A4E" stroke="none" />
    </svg>
  );
}

/** Flat decoration shapes. Purely visual, keep them away from text. */
export function TomatoBar({ className = "" }: { className?: string }) {
  return <svg viewBox="0 0 60 24" className={className} aria-hidden="true"><rect x="5" y="5" width="50" height="16" rx="8" fill={INK} /><rect x="2" y="2" width="50" height="16" rx="8" fill="#FF5A4E" stroke={INK} strokeWidth="3" /></svg>;
}
export function DotGrid({ className = "", color = INK }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={5 + (i % 4) * 10} cy={5 + Math.floor(i / 4) * 10} r="2.6" fill={color} />)}
    </svg>
  );
}
export function SkyHalf({ className = "" }: { className?: string }) {
  return <svg viewBox="0 0 60 34" className={className} aria-hidden="true"><path d="M4 32a26 26 0 0 1 52 0z" fill="#8FD3FF" stroke={INK} strokeWidth="3" strokeLinejoin="round" /></svg>;
}
export function Triangle({ className = "", fill = "#8FD3FF" }: { className?: string; fill?: string }) {
  return <svg viewBox="0 0 40 36" className={className} aria-hidden="true"><path d="M20 3l17 30H3z" fill={fill} stroke={INK} strokeWidth="3" strokeLinejoin="round" /></svg>;
}
/** Three little "spark" strokes, like the marker lines in the designs. */
export function Sparks({ className = "" }: { className?: string }) {
  return <svg viewBox="0 0 30 30" className={className} aria-hidden="true" stroke={INK} strokeWidth="3.2" strokeLinecap="round"><path d="M6 24L14 14M12 27l12-5M4 14l3-11" /></svg>;
}
