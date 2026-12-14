import { motion, useReducedMotion } from 'motion/react';
import { useEffect, type CSSProperties } from 'react';
import { Brand } from '../components/Brand';
import { Shape, type ShapeKind } from '../components/Shapes';
import { useI18n } from '../lib/i18n';
import { palette } from '../lib/palette';

type Spot = { left?: string; right?: string; top?: string; bottom?: string };

/**
 * Final resting spots are anchored inside the screen (edge offsets, with the
 * shape's own size capped at 28vw), so nothing pokes out past the sides. Each
 * shape flies out from the middle (`from`) to its spot.
 */
const SHAPES: { kind: ShapeKind; color: string; spot: Spot; size: number; from: [string, string]; spin: number; delay: number }[] = [
  { kind: 'flower', color: palette.red, spot: { left: '7%', top: '11%' }, size: 140, from: ['30vw', '25vh'], spin: 90, delay: 0 },
  { kind: 'pill', color: palette.periwinkle, spot: { right: '5%', top: '15%' }, size: 120, from: ['-30vw', '22vh'], spin: -40, delay: 0.16 },
  { kind: 'burst', color: palette.yellow, spot: { right: '7%', bottom: '16%' }, size: 150, from: ['-30vw', '-22vh'], spin: -120, delay: 0.08 },
  { kind: 'squiggle', color: palette.red, spot: { left: '5%', bottom: '20%' }, size: 110, from: ['30vw', '-25vh'], spin: 30, delay: 0.24 },
  { kind: 'dot', color: palette.periwinkle, spot: { left: '36%', bottom: '9%' }, size: 44, from: ['10vw', '-35vh'], spin: 0, delay: 0.3 },
  { kind: 'dot', color: palette.yellow, spot: { left: '52%', top: '6%' }, size: 32, from: ['-2vw', '38vh'], spin: 0, delay: 0.36 },
];

/** Animated opening: shapes pop, ギール ゲーム drops in, then it morphs into the home title. */
export function Intro({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const reduce = useReducedMotion();

  useEffect(() => {
    const id = setTimeout(onDone, reduce ? 900 : 2700);
    return () => clearTimeout(id);
  }, [onDone, reduce]);

  return (
    <motion.main
      className="intro"
      onClick={onDone}
      exit={{ opacity: 0 }}
      role="button"
      tabIndex={0}
      aria-label={t('intro.skip')}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') && onDone()}
    >
      {!reduce &&
        SHAPES.map((s, i) => (
          <motion.div
            key={i}
            className="intro__shape"
            style={{ ...s.spot, '--shape-size': `${s.size}px` } as CSSProperties}
            initial={{ x: s.from[0], y: s.from[1], scale: 0, rotate: 0 }}
            animate={{ x: '0vw', y: '0vh', scale: [0, 1.12, 1], rotate: s.spin }}
            // Position eases out without overshoot (so it never passes the edge);
            // only the scale pops.
            transition={{
              x: { duration: 0.8, delay: s.delay, ease: [0.16, 1, 0.3, 1] },
              y: { duration: 0.8, delay: s.delay, ease: [0.16, 1, 0.3, 1] },
              scale: { duration: 0.8, delay: s.delay, times: [0, 0.6, 1] },
              rotate: { duration: 0.9, delay: s.delay, ease: 'easeOut' },
            }}
          >
            <motion.div animate={{ rotate: [0, s.spin / 3, 0], scale: [1, 0.94, 1] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 1 }}>
              <Shape kind={s.kind} color={s.color} />
            </motion.div>
          </motion.div>
        ))}

      <Brand animated={!reduce} size="xl" />

      <motion.p
        className="intro__tagline"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: reduce ? 0 : 1.3 }}
      >
        {t('brand.tagline')}
      </motion.p>
      <motion.span className="intro__skip" initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} transition={{ delay: 1.6 }}>
        {t('intro.skip')}
      </motion.span>
    </motion.main>
  );
}
