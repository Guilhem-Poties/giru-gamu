import { AnimatePresence, motion } from 'motion/react';
import { Users } from 'lucide-react';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useI18n } from '../lib/i18n';
import { fitsPlayerCount, playerRange } from '../games/registry';
import type { GameDefinition, OptionValue, OptionValues } from '../games/types';
import { OptionsEditor } from './OptionsEditor';
import { SectionLabel, Sticker } from './ui';

/** "Choose a game": horizontal card row, then the selected game's options. */
export function GamePicker({
  games,
  selected,
  options,
  playerCount,
  onSelect,
  onOptionChange,
  readOnly,
  showPlayers = true,
  title,
  titleEnd,
}: {
  games: GameDefinition[];
  selected: GameDefinition | undefined;
  options: OptionValues;
  playerCount: number;
  onSelect: (game: GameDefinition) => void;
  onOptionChange: (key: string, value: OptionValue) => void;
  readOnly?: boolean;
  showPlayers?: boolean;
  title?: string;
  /** Shown at the end of the "Choose a game" line, e.g. the category switch. */
  titleEnd?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <section className="game-picker">
      <SectionLabel end={titleEnd}>{title ?? t('lobby.chooseGame')}</SectionLabel>
      {!readOnly && (
        <GameRow games={games} selectedId={selected?.id} playerCount={playerCount} showPlayers={showPlayers} onSelect={onSelect} />
      )}
      <AnimatePresence mode="wait">
        {selected && (
          <GamePanel
            key={selected.id}
            game={selected}
            options={options}
            onOptionChange={onOptionChange}
            readOnly={readOnly}
            showPlayers={showPlayers}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

function GameRow({
  games,
  selectedId,
  playerCount,
  showPlayers,
  onSelect,
}: {
  games: GameDefinition[];
  selectedId?: string;
  playerCount: number;
  showPlayers: boolean;
  onSelect: (g: GameDefinition) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Keep the chosen card in view (e.g. when restoring a selection).
    rowRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [selectedId]);

  return (
    <div className="game-row" ref={rowRef}>
      {games.map((g, i) => (
        <GameCard
          key={g.id}
          game={g}
          index={i}
          selected={g.id === selectedId}
          fits={!showPlayers || fitsPlayerCount(g, playerCount)}
          showPlayers={showPlayers}
          onClick={() => onSelect(g)}
        />
      ))}
    </div>
  );
}

function GameCard({
  game,
  selected,
  fits,
  showPlayers,
  index,
  onClick,
}: {
  game: GameDefinition;
  selected: boolean;
  fits: boolean;
  showPlayers: boolean;
  index: number;
  onClick: () => void;
}) {
  const { l, t } = useI18n();
  const Icon = game.icon;
  return (
    <motion.button
      type="button"
      className={`game-card ${selected ? 'is-selected' : ''}`}
      aria-pressed={selected}
      onClick={onClick}
      style={{ '--game-color': game.color } as CSSProperties}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: selected ? -6 : 0, rotate: selected ? (index % 2 ? 2 : -2) : 0 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 380, damping: 22, delay: index * 0.03 }}
    >
      {game.status === 'coming-soon' && (
        <Sticker className="game-card__soon" color="#fff" tilt={8}>
          {t('common.soon')}
        </Sticker>
      )}
      <span className="game-card__icon">
        <Icon size={34} strokeWidth={2.2} aria-hidden />
      </span>
      <span className="game-card__name">{l(game.name)}</span>
      {showPlayers && (
        <span className={`game-card__players ${fits ? '' : 'is-off'}`}>
          <Users size={16} strokeWidth={2.4} aria-hidden /> {playerRange(game)}
        </span>
      )}
    </motion.button>
  );
}

function GamePanel({
  game,
  options,
  onOptionChange,
  readOnly,
  showPlayers,
}: {
  game: GameDefinition;
  options: OptionValues;
  onOptionChange: (key: string, value: OptionValue) => void;
  readOnly?: boolean;
  showPlayers: boolean;
}) {
  const { l, t } = useI18n();
  const Icon = game.icon;
  return (
    <motion.div
      className="game-panel"
      style={{ '--game-color': game.color } as CSSProperties}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.2 }}
    >
      <div className="game-panel__head">
        <span className="game-panel__icon">
          <Icon size={30} strokeWidth={2.2} aria-hidden />
        </span>
        <div>
          <h3 className="game-panel__name">{l(game.name)}</h3>
          {showPlayers && (
            <span className="game-panel__players">
              <Users size={15} strokeWidth={2.4} aria-hidden /> {playerRange(game)} {t('common.players')}
            </span>
          )}
        </div>
        {game.status === 'coming-soon' && (
          <Sticker className="game-panel__soon" tilt={6}>
            {t('common.comingSoon')}
          </Sticker>
        )}
      </div>
      <p className="game-panel__pitch">{l(game.pitch)}</p>
      {game.options.length > 0 && (
        <OptionsEditor specs={game.options} values={options} onChange={onOptionChange} readOnly={readOnly} />
      )}
    </motion.div>
  );
}
