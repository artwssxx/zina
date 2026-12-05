/**
 * Keyframes used only by the public pages (landing / pricing / auth). Scoped with a `zs-` prefix so they never clash
 * with app styles. Render <SiteStyles/> once per page that uses them; React hoists and dedupes it by href.
 *
 * Every animated element also carries the class `zs-a`: with reduced motion we switch its animation off entirely, so
 * it shows its final state immediately (globals.css only shortens durations, but delays would still hide things).
 */
const CSS = `
@keyframes zs-from-card { from { background-color: var(--card); color: var(--fg); } }
@keyframes zs-from-sunk { from { background-color: var(--bg-sunk); } }
@keyframes zs-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes zs-climb {
  0% { left: 12.5%; bottom: 30%; opacity: 0; }
  6% { left: 12.5%; bottom: 30%; opacity: 1; }
  30% { left: 12.5%; bottom: 30%; animation-timing-function: cubic-bezier(.3,0,.6,1); }
  37% { left: 25%; bottom: 58%; animation-timing-function: cubic-bezier(.4,0,.7,1); }
  44% { left: 37.5%; bottom: 48%; }
  68% { left: 37.5%; bottom: 48%; animation-timing-function: cubic-bezier(.3,0,.6,1); }
  75% { left: 50%; bottom: 76%; animation-timing-function: cubic-bezier(.4,0,.7,1); }
  82%, 100% { left: 62.5%; bottom: 66%; opacity: 1; }
}
@keyframes zs-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes zs-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes zs-drain { from { transform: scaleX(1); } to { transform: scaleX(0); } }
@keyframes zs-land { 0% { transform: scale(0.2); opacity: 0; } 70% { transform: scale(1.25); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .zs-a, .zs-a * { animation: none !important; }
}
`;

export function SiteStyles() {
  return (
    <style href="zina-site-motion" precedence="default">
      {CSS}
    </style>
  );
}

/** Small three-step glyph, used as a separator / bullet on the public pages. */
export function StairGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 14" className={className} aria-hidden>
      <rect x="0" y="9" width="6" height="5" rx="1" fill="currentColor" />
      <rect x="6" y="5" width="6" height="9" rx="1" fill="currentColor" />
      <rect x="12" y="0" width="6" height="14" rx="1" fill="currentColor" />
    </svg>
  );
}
