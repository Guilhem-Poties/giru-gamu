import { motion } from 'motion/react';
import { KeyRound } from 'lucide-react';
import { Brand } from '../components/Brand';
import { TiltCard } from '../components/TiltCard';
import { Screen, TopBar } from '../components/ui';
import { useI18n, type MessageKey } from '../lib/i18n';
import { CATEGORY_COLOR } from '../lib/palette';
import { navigate } from '../lib/router';
import type { Category } from '../games/types';

/** Tilts match the Figma home frame: Party leans right, Board left, Solo barely. */
const CARDS: { category: Category; label: MessageKey; tilt: number }[] = [
  { category: 'party', label: 'home.party', tilt: 3.5 },
  { category: 'board', label: 'home.board', tilt: -2 },
  { category: 'solo', label: 'home.solo', tilt: 1 },
];

export function Home({ fromIntro }: { fromIntro: boolean }) {
  const { t } = useI18n();
  return (
    <Screen className="home" instant={fromIntro}>
      <TopBar />
      <div className="home__brand">
        <Brand />
      </div>
      <nav className="home__cards">
        {CARDS.map((c, i) => (
          <TiltCard
            key={c.category}
            tilt={c.tilt}
            color={CATEGORY_COLOR[c.category]}
            index={fromIntro ? i + 3 : i}
            onClick={() => navigate(`/${c.category}`)}
          >
            <span className="tilt-card__label">{t(c.label)}</span>
          </TiltCard>
        ))}
      </nav>
      <motion.button
        type="button"
        className="home__join chip-btn"
        onClick={() => navigate('/join')}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: fromIntro ? 0.6 : 0.3 }}
      >
        <KeyRound size={18} strokeWidth={2.6} aria-hidden />
        {t('home.join')}
      </motion.button>
    </Screen>
  );
}
