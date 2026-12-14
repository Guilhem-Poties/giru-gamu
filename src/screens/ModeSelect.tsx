import { Smartphone, Users, Wifi } from 'lucide-react';
import { CategoryTitle } from '../components/CategoryTitle';
import { TiltCard } from '../components/TiltCard';
import { Screen, TopBar } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { CATEGORY_COLOR } from '../lib/palette';
import { navigate } from '../lib/router';
import type { Category } from '../games/types';

/** Party / Board: create a room (one phone each) or play on a single phone. */
export function ModeSelect({ category }: { category: Exclude<Category, 'solo'> }) {
  const { t } = useI18n();
  const color = CATEGORY_COLOR[category];
  return (
    <Screen accent={color} className="mode">
      <TopBar onBack={() => navigate('/')} />
      <div className="mode__head">
        <CategoryTitle text={t(category === 'party' ? 'home.party' : 'home.board')} />
        <p className="display-sub">{t('mode.title')}</p>
      </div>
      <nav className="mode__cards">
        <TiltCard tilt={-2.5} color={color} index={0} onClick={() => navigate(`/${category}/room`)} className="tilt-card--mode">
          <span className="mode-card__icons" aria-hidden>
            <Smartphone size={34} strokeWidth={2.2} />
            <Wifi size={26} strokeWidth={2.6} />
            <Smartphone size={34} strokeWidth={2.2} />
          </span>
          <span className="tilt-card__label">{t('mode.room')}</span>
          <span className="tilt-card__sub">{t('mode.room.sub')}</span>
        </TiltCard>
        <TiltCard tilt={2} color={color} index={1} onClick={() => navigate(`/${category}/local`)} className="tilt-card--mode">
          <span className="mode-card__icons" aria-hidden>
            <Users size={30} strokeWidth={2.2} />
            <Smartphone size={34} strokeWidth={2.2} />
          </span>
          <span className="tilt-card__label">{t('mode.local')}</span>
          <span className="tilt-card__sub">{t('mode.local.sub')}</span>
        </TiltCard>
      </nav>
    </Screen>
  );
}
