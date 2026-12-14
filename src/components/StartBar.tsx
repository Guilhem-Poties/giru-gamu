import { Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { fitsPlayerCount, playerRange } from '../games/registry';
import type { GameDefinition } from '../games/types';
import { useI18n } from '../lib/i18n';
import { CtaButton } from './ui';

/** The Start button plus, when it can't start yet, the reason why. */
export function StartBar({
  game,
  playerCount,
  checkPlayers = true,
  blocked,
  onStart,
  extra,
  className = '',
}: {
  game: GameDefinition | undefined;
  playerCount: number;
  checkPlayers?: boolean;
  /** Extra reason that blocks starting (e.g. room still opening). */
  blocked?: string;
  onStart: () => void;
  extra?: ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  const reason = !game
    ? t('lobby.pickGame')
    : blocked
      ? blocked
      : checkPlayers && !fitsPlayerCount(game, playerCount)
        ? t('lobby.needPlayers', { range: playerRange(game) })
        : null;

  return (
    <div className={`start-bar ${className}`}>
      <div className="start-bar__row">
        <CtaButton icon={Play} disabled={!!reason} onClick={onStart}>
          {game && !reason ? t('lobby.start') : (reason ?? t('lobby.start'))}
        </CtaButton>
        {extra}
      </div>
    </div>
  );
}
