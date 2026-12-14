import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';

/**
 * The big dark, slightly-rotated card from the home frame. Three layers so the
 * motions don't fight: the wrapper flies in (with a stagger delay), the middle
 * layer wobbles back and forth forever (CSS), and the button reacts to hover
 * and tap instantly (no delay).
 */
export function TiltCard({
  tilt,
  color,
  onClick,
  children,
  index = 0,
  className = '',
}: {
  tilt: number;
  color: string;
  onClick: () => void;
  children: ReactNode;
  index?: number;
  className?: string;
}) {
  return (
    <motion.div
      className="tilt-card-wrap"
      initial={{ opacity: 0, y: 60, rotate: tilt * 3, scale: 0.85 }}
      animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.08 + index * 0.08 }}
    >
      <div
        className="tilt-wobble"
        // Each card starts at a different point of the swing, and the sign of
        // the tilt picks the direction, so they never move in lockstep.
        style={{ animationDelay: `${-index * 1.1}s`, animationDirection: tilt < 0 ? 'reverse' : 'normal' } as CSSProperties}
      >
        <motion.button
          type="button"
          className={`tilt-card ${className}`}
          style={{ '--card-color': color } as CSSProperties}
          onClick={onClick}
          initial={false}
          animate={{ rotate: tilt, scale: 1 }}
          whileHover={{ rotate: -tilt * 0.6, scale: 1.03 }}
          whileTap={{ rotate: 0, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 500, damping: 20 }}
        >
          {children}
        </motion.button>
      </div>
    </motion.div>
  );
}
