import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';

/** The big dark, slightly-rotated card from the home frame. */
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
    <motion.button
      type="button"
      className={`tilt-card ${className}`}
      style={{ '--card-color': color } as CSSProperties}
      onClick={onClick}
      initial={{ opacity: 0, y: 60, rotate: tilt * 4, scale: 0.85 }}
      animate={{ opacity: 1, y: 0, rotate: tilt, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.08 + index * 0.08 }}
      whileHover={{ rotate: -tilt * 0.6, scale: 1.03 }}
      whileTap={{ rotate: 0, scale: 0.95 }}
    >
      {children}
    </motion.button>
  );
}
