import { motion } from 'motion/react';
import { useId } from 'react';
import type { Category } from '../games/types';
import { useI18n } from '../lib/i18n';
import { CATEGORY_COLOR } from '../lib/palette';

export type RoomCategory = Exclude<Category, 'solo'>;
const CATEGORIES: RoomCategory[] = ['party', 'board'];

/** Party / Board toggle for a lobby. The pill takes the chosen category's color. */
export function CategorySwitch({ value, onChange }: { value: RoomCategory; onChange: (c: RoomCategory) => void }) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div className="category-switch segmented" role="radiogroup" aria-label={t('lobby.gameType')}>
      {CATEGORIES.map((c) => {
        const on = c === value;
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={on}
            className="segmented__btn"
            style={{ '--accent': CATEGORY_COLOR[c] } as React.CSSProperties}
            onClick={() => !on && onChange(c)}
          >
            {on && <motion.span layoutId={`${id}-pill`} className="segmented__pill" transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }} />}
            <span className="segmented__label">{t(c === 'party' ? 'home.party' : 'home.board')}</span>
          </button>
        );
      })}
    </div>
  );
}
