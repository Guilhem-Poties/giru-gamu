import { ArrowLeftRight } from 'lucide-react';
import type { Category } from '../games/types';
import { useI18n } from '../lib/i18n';
import { CATEGORY_COLOR } from '../lib/palette';

export type RoomCategory = Exclude<Category, 'solo'>;

/** A small text link in a lobby: "Switch to board games" (or party games). */
export function CategorySwitch({ value, onChange }: { value: RoomCategory; onChange: (c: RoomCategory) => void }) {
  const { t } = useI18n();
  const other: RoomCategory = value === 'party' ? 'board' : 'party';
  return (
    <button
      type="button"
      className="category-switch"
      style={{ '--target': CATEGORY_COLOR[other] } as React.CSSProperties}
      onClick={() => onChange(other)}
    >
      <ArrowLeftRight size={15} strokeWidth={2.6} aria-hidden />
      {t(other === 'party' ? 'lobby.switchParty' : 'lobby.switchBoard')}
    </button>
  );
}
