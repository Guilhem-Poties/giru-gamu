import { motion } from 'motion/react';
import type { CSSProperties } from 'react';

/**
 * The big colored title of a screen ("Party Games", "You're in!"). Centered,
 * and it shrinks with the screen width and the text length so it always fits.
 */
export function CategoryTitle({ text, tilt = -3 }: { text: string; tilt?: number }) {
  return (
    <div className="category-title-wrap">
      <motion.h1
        className="category-title"
        style={{ '--chars': Math.max(text.length, 6) } as CSSProperties}
        initial={{ rotate: tilt * 2.5, scale: 0.8, opacity: 0 }}
        animate={{ rotate: tilt, scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 14 }}
      >
        {text}
      </motion.h1>
    </div>
  );
}
