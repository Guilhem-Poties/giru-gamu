import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Avatar } from '../components/Avatar';
import { CategorySwitch } from '../components/CategorySwitch';
import { GamePicker } from '../components/GamePicker';
import { StartBar } from '../components/StartBar';
import { Screen, TopBar } from '../components/ui';
import { gamesFor } from '../games/registry';
import type { Category, GamePlayer } from '../games/types';
import { useSelection } from '../hooks/useSelection';
import { AVATAR_COLORS } from '../lib/avatars';
import { useI18n } from '../lib/i18n';
import { CATEGORY_COLOR } from '../lib/palette';
import { navigate } from '../lib/router';
import { randomId, storage } from '../lib/storage';
import { GameStage } from './GameStage';

const MAX_LOCAL = 16;

interface LocalPlayer {
  id: string;
  name: string;
  color: string;
}

function nextColor(players: LocalPlayer[]): string {
  const used = new Set(players.map((p) => p.color));
  return AVATAR_COLORS.find((c) => !used.has(c)) ?? AVATAR_COLORS[players.length % AVATAR_COLORS.length];
}

/** Single-phone mode: "Who's playing?" names typed by hand, then the game picker. */
export function LocalLobby({ category }: { category: Exclude<Category, 'solo'> }) {
  const { t, lang } = useI18n();
  const accent = CATEGORY_COLOR[category];
  const games = useMemo(() => gamesFor(category, 'local'), [category]);
  const { game, options, select, setOption } = useSelection(`${category}.local`, games);
  const [players, setPlayersState] = useState<LocalPlayer[]>(() => storage.get<LocalPlayer[]>('localPlayers', []));
  const [playing, setPlaying] = useState(false);

  const setPlayers = (next: LocalPlayer[]) => {
    setPlayersState(next);
    storage.set('localPlayers', next);
  };
  const named = players.filter((p) => p.name.trim());

  if (playing && game) {
    const gamePlayers: GamePlayer[] = named.map((p) => ({ id: p.id, name: p.name.trim(), avatar: { color: p.color } }));
    return (
      <GameStage
        accent={accent}
        game={game}
        mode="local"
        lang={lang}
        players={gamePlayers}
        options={options}
        isHost
        onExit={() => setPlaying(false)}
      />
    );
  }

  return (
    <Screen accent={accent} className="lobby lobby--local">
      <TopBar onBack={() => navigate(`/${category}`)} />
      <div className="lobby__grid">
        <div className="lobby__side">
          <h1 className="shout">{t('lobby.whosPlaying')}</h1>
          <NameList players={players} onChange={setPlayers} />
        </div>
        <div className="lobby__main">
          <GamePicker
            titleEnd={<CategorySwitch value={category} onChange={(next) => navigate(`/${next}/local`, { replace: true })} />}
            games={games}
            selected={game}
            options={options}
            playerCount={named.length}
            onSelect={select}
            onOptionChange={setOption}
          />
        </div>
      </div>
      <StartBar className="start-bar--bottom start-bar--always" game={game} playerCount={named.length} onStart={() => setPlaying(true)} />
    </Screen>
  );
}

/** Stacked name inputs; typing in the last (empty) one adds a player. */
function NameList({ players, onChange }: { players: LocalPlayer[]; onChange: (p: LocalPlayer[]) => void }) {
  const { t } = useI18n();
  const listRef = useRef<HTMLOListElement>(null);
  const [draftId, setDraftId] = useState(() => randomId());
  const full = players.length >= MAX_LOCAL;

  const focusIndex = (i: number) => {
    requestAnimationFrame(() => listRef.current?.querySelectorAll('input')[i]?.focus());
  };

  const rename = (id: string, name: string) => onChange(players.map((p) => (p.id === id ? { ...p, name } : p)));
  const remove = (id: string) => onChange(players.filter((p) => p.id !== id));

  const typeDraft = (name: string) => {
    if (!name.trim()) return;
    // The draft becomes a real player; its input keeps focus because the key is the same id.
    onChange([...players, { id: draftId, name, color: nextColor(players) }]);
    setDraftId(randomId());
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      focusIndex(index + 1);
    }
    if (e.key === 'Backspace' && !e.currentTarget.value && index < players.length) {
      e.preventDefault();
      remove(players[index].id);
      focusIndex(Math.max(0, index - 1));
    }
  };

  // Drop rows that were emptied, once they lose focus.
  const onBlur = (p: LocalPlayer) => !p.name.trim() && remove(p.id);

  return (
    <ol className="name-list" ref={listRef}>
      <AnimatePresence initial={false}>
        {players.map((p, i) => (
          <motion.li
            key={p.id}
            className="name-row"
            layout
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: -40, transition: { duration: 0.15 } }}
          >
            <Avatar avatar={{ color: p.color }} name={p.name} size={40} />
            <input
              className="name-row__input"
              value={p.name}
              maxLength={16}
              onChange={(e) => rename(p.id, e.target.value)}
              onKeyDown={(e) => onKey(e, i)}
              onBlur={() => onBlur(p)}
              enterKeyHint="next"
              autoComplete="off"
              aria-label={`${t('profile.name')} ${i + 1}`}
            />
            <button type="button" className="name-row__remove" aria-label={t('lobby.remove', { name: p.name })} onClick={() => remove(p.id)}>
              <X size={20} strokeWidth={2.8} />
            </button>
          </motion.li>
        ))}
        {!full && (
          <motion.li key={draftId} className="name-row name-row--draft" layout>
            <span className="avatar avatar--empty avatar--small" style={{ ['--size' as string]: '40px' }} />
            <input
              className="name-row__input"
              value=""
              placeholder={t('profile.namePlaceholder')}
              maxLength={16}
              onChange={(e) => typeDraft(e.target.value)}
              enterKeyHint="done"
              autoComplete="off"
              aria-label={`${t('profile.name')} ${players.length + 1}`}
            />
          </motion.li>
        )}
      </AnimatePresence>
      <li className="name-list__hint muted">{t('lobby.addHint')}</li>
    </ol>
  );
}
