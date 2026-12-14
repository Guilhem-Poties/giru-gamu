/** Punchy decorative shapes (flower, burst, pill, squiggle) for backgrounds. */

function flowerPath(petals: number, r: number, depth: number): string {
  const pts: string[] = [];
  const steps = 240;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = r - depth + depth * Math.abs(Math.cos((a * petals) / 2));
    pts.push(`${(50 + rr * Math.cos(a)).toFixed(2)},${(50 + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

function burstPath(spikes: number, outer: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? inner : outer;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

const FLOWER = flowerPath(6, 48, 12);
const BURST = burstPath(12, 49, 36);

export type ShapeKind = 'flower' | 'burst' | 'pill' | 'squiggle' | 'dot';

/** Fills its parent box unless a pixel `size` is given. */
export function Shape({ kind, color, size }: { kind: ShapeKind; color: string; size?: number }) {
  const common = { width: size ?? '100%', height: size ?? '100%', viewBox: '0 0 100 100', 'aria-hidden': true } as const;
  switch (kind) {
    case 'flower':
      return <svg {...common}><path d={FLOWER} fill={color} /></svg>;
    case 'burst':
      return <svg {...common}><path d={BURST} fill={color} /></svg>;
    case 'pill':
      return <svg {...common}><rect x="4" y="30" width="92" height="40" rx="20" fill={color} /></svg>;
    case 'squiggle':
      return (
        <svg {...common}>
          <path d="M6 60 Q 18 30 30 55 T 54 55 T 78 55 T 96 45" fill="none" stroke={color} strokeWidth="11" strokeLinecap="round" />
        </svg>
      );
    case 'dot':
      return <svg {...common}><circle cx="50" cy="50" r="46" fill={color} /></svg>;
  }
}
