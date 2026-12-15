import { VenetianMask } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Spinner } from '../../components/ui';
import type { GameChannel, GameDefinition, GameProps } from '../types';
import { Board, GAME_COLOR } from './Board';
import { apply, deal, toSeats, viewFor, wordOf, type Action, type GameState, type View } from './logic';
import { makeTr } from './strings';
import './sus-word.css';

/* ------------------------------------------------------------------------- */
/* Wire format (room mode)                                                    */
/* ------------------------------------------------------------------------- */

/** Guest -> host. The host checks every message against the rules. */
type GuestMsg = { k: 'sync' } | { k: 'vote'; target: string } | { k: 'guess'; text: string };
/** Host -> one guest: only what that guest is allowed to see. */
type HostMsg = { k: 'view'; view: View };

function isGuestMsg(d: unknown): d is GuestMsg {
  if (!d || typeof d !== 'object') return false;
  const m = d as Record<string, unknown>;
  return m.k === 'sync' || (m.k === 'vote' && typeof m.target === 'string') || (m.k === 'guess' && typeof m.text === 'string');
}

function isHostMsg(d: unknown): d is HostMsg {
  return !!d && typeof d === 'object' && (d as HostMsg).k === 'view' && typeof (d as HostMsg).view === 'object';
}

/** Remembers the word pairs already played this session, so "play again" brings new words. */
function usePairHistory(state: GameState) {
  const used = useRef<string[]>([]);
  useEffect(() => {
    if (!used.current.includes(state.pairKey)) used.current = [...used.current.slice(-40), state.pairKey];
  }, [state.pairKey]);
  return used;
}

/* ------------------------------------------------------------------------- */
/* One phone                                                                  */
/* ------------------------------------------------------------------------- */

function LocalGame({ players, options, lang, onExit }: GameProps) {
  const [state, setState] = useState(() => deal(toSeats(players), options, true));
  const used = usePairHistory(state);
  const view = useMemo(() => viewFor(state, null), [state]);

  return (
    <Board
      view={view}
      lang={lang}
      local
      canDrive
      hostName=""
      act={(a) => setState((s) => apply(s, a))}
      onAgain={() => setState(deal(toSeats(players), options, true, used.current))}
      onExit={onExit}
      peek={(id) => wordOf(state, id)}
    />
  );
}

/* ------------------------------------------------------------------------- */
/* Room: the host's phone runs the game                                       */
/* ------------------------------------------------------------------------- */

function RoomHostGame({ players, options, lang, me, channel, onExit }: GameProps & { channel: GameChannel }) {
  // The roster is frozen when the game starts: someone who drops keeps their seat.
  const [state, setState] = useState(() => deal(toSeats(players), options, false));
  const used = usePairHistory(state);
  const stateRef = useRef(state);
  stateRef.current = state;

  const hostId = me ?? players.find((p) => p.isHost)?.id ?? '';
  const hostName = players.find((p) => p.id === hostId)?.name ?? '';

  // Every change goes to each guest, filtered for them. Also re-sent when
  // someone (re)connects, since `players` is the list of connected players.
  useEffect(() => {
    const ids = new Set([...state.seats.map((s) => s.id), ...players.map((p) => p.id)]);
    ids.delete(hostId);
    for (const id of ids) channel.send({ k: 'view', view: viewFor(state, id) } satisfies HostMsg, id);
  }, [state, players, channel, hostId]);

  useEffect(
    () =>
      channel.onMessage((data, from) => {
        if (!isGuestMsg(data)) return;
        if (data.k === 'sync') {
          channel.send({ k: 'view', view: viewFor(stateRef.current, from) } satisfies HostMsg, from);
        } else if (data.k === 'vote') {
          setState((s) => apply(s, { k: 'vote', voter: from, target: data.target }));
        } else if (data.k === 'guess') {
          // Only the eliminated Mister White may guess.
          setState((s) => (s.out === from ? apply(s, { k: 'guess', text: data.text }) : s));
        }
      }),
    [channel],
  );

  const view = useMemo(() => viewFor(state, hostId), [state, hostId]);

  return (
    <Board
      view={view}
      lang={lang}
      local={false}
      canDrive
      hostName={hostName}
      act={(a) => setState((s) => apply(s, a))}
      onAgain={() => setState(deal(toSeats(players), options, false, used.current))}
      onExit={onExit}
    />
  );
}

/* ------------------------------------------------------------------------- */
/* Room: a guest's phone shows what the host sends                            */
/* ------------------------------------------------------------------------- */

function RoomGuestGame({ players, lang, channel, onExit }: GameProps & { channel: GameChannel }) {
  const [view, setView] = useState<View | null>(null);
  const hostName = players.find((p) => p.isHost)?.name ?? '';

  useEffect(() => {
    const off = channel.onMessage((data) => isHostMsg(data) && setView(data.view));
    channel.send({ k: 'sync' } satisfies GuestMsg);
    return off;
  }, [channel]);

  // Keep asking until the host's game has answered (it may still be mounting).
  useEffect(() => {
    if (view) return;
    const timer = window.setInterval(() => channel.send({ k: 'sync' } satisfies GuestMsg), 1500);
    return () => clearInterval(timer);
  }, [view, channel]);

  if (!view) {
    return (
      <div className="sw sw--loading">
        <Spinner />
        <p className="muted">{makeTr(lang)('connecting')}</p>
      </div>
    );
  }

  const act = (a: Action) => {
    if (a.k === 'vote') channel.send({ k: 'vote', target: a.target } satisfies GuestMsg);
    else if (a.k === 'guess') channel.send({ k: 'guess', text: a.text } satisfies GuestMsg);
  };

  return (
    <Board view={view} lang={lang} local={false} canDrive={false} hostName={hostName} act={act} onAgain={() => {}} onExit={onExit} />
  );
}

/* ------------------------------------------------------------------------- */
/* Module                                                                     */
/* ------------------------------------------------------------------------- */

function SusWord(props: GameProps) {
  const { mode, isHost, channel } = props;
  if (mode === 'room' && channel) {
    return isHost ? <RoomHostGame {...props} channel={channel} /> : <RoomGuestGame {...props} channel={channel} />;
  }
  return <LocalGame {...props} />;
}

const game: GameDefinition = {
  id: 'sus-word',
  category: 'party',
  name: { en: 'Sus Word', fr: 'Le Mot Louche' },
  pitch: {
    en: "Everyone gets a secret word, but the imposter's is slightly different, and they don't know it. Talk, bluff, vote.",
    fr: "Chacun reçoit un mot secret, mais celui de l'imposteur est un peu différent, et il ne le sait pas. Parlez, bluffez, votez.",
  },
  players: { min: 3, max: 16 },
  modes: ['local', 'room'],
  icon: VenetianMask,
  color: GAME_COLOR,
  status: 'ready',
  options: [
    { type: 'number', key: 'imposters', label: { en: 'Imposters', fr: 'Imposteurs' }, default: 1, min: 0, max: 3 },
    {
      type: 'number',
      key: 'mrWhite',
      label: { en: 'Mister White (no word)', fr: 'Mister White (sans mot)' },
      default: 0,
      min: 0,
      max: 2,
    },
    {
      type: 'choice',
      key: 'theme',
      // Four choices fit a phone; the "objects" pairs are part of Mixed.
      label: { en: 'Word theme', fr: 'Thème des mots' },
      default: 'mixed',
      choices: [
        { value: 'mixed', label: { en: 'Mixed', fr: 'Mélange' } },
        { value: 'food', label: { en: 'Food', fr: 'Bouffe' } },
        { value: 'animals', label: { en: 'Animals', fr: 'Animaux' } },
        { value: 'places', label: { en: 'Places', fr: 'Lieux' } },
      ],
    },
  ],
  component: SusWord,
};

export default game;
