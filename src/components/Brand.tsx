import { motion } from 'motion/react';

const WORDS = [
  { jp: 'ギール', romaji: 'Giru' },
  { jp: 'ゲーム', romaji: 'Gamu' },
];

/** ギール ゲーム with Giru / Gamu underneath. `animated` drops each character in. */
export function Brand({ animated = false, size = 'md' }: { animated?: boolean; size?: 'md' | 'xl' }) {
  let charIndex = 0;
  const tilts = [-24, 18, -12, 22, -18, 14];
  return (
    <motion.div layoutId="brand" className={`brand brand--${size}`} transition={{ type: 'spring', stiffness: 200, damping: 26 }}>
      <h1 className="sr-only">Giru Gamu</h1>
      {WORDS.map((w, wi) => (
        <div className="brand__word" key={w.jp} aria-hidden>
          <span className="brand__jp">
            {animated
              ? [...w.jp].map((ch) => {
                  const i = charIndex++;
                  return (
                    <motion.span
                      key={i}
                      className="brand__char"
                      initial={{ y: -140, opacity: 0, rotate: tilts[i], scale: 0.4 }}
                      animate={{ y: 0, opacity: 1, rotate: 0, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 17, delay: 0.35 + i * 0.085 }}
                    >
                      {ch}
                    </motion.span>
                  );
                })
              : w.jp}
          </span>
          <motion.span
            className="brand__romaji"
            initial={animated ? { y: 14, opacity: 0 } : false}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: animated ? 0.95 + wi * 0.12 : 0, type: 'spring', stiffness: 300, damping: 20 }}
          >
            {w.romaji}
          </motion.span>
        </div>
      ))}
    </motion.div>
  );
}
