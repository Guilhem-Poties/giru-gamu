import { Spade } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Spinner } from '../../components/ui';
import type { GameChannel, GameDefinition, GameProps } from '../types';
import { Board, GAME_COLOR } from './Board';
import { apply, newGame, toSeats, viewFor, type Action, type Card, type Rank, type View } from './logic';
import { makeTr } from './strings';
import './barbu.css';

/* ------------------------------------------------------------------------- */
/* Wire format (room mode)                                                    */
/* ------------------------------------------------------------------------- */

/** Guest -> host. The host checks every message against the rules. */
type GuestMsg = { k: 'sync' } | { k: 'play'; card: Card } | { k: 'announce'; rank: Rank };
/** Host -> one guest: only what that guest is allowed to see. */
type HostMsg = { k: 'view'; view: View };

function isGuestMsg(d: unknown): d is GuestMsg {
  if (!d || typeof d !== 'object') return false;
  const m = d as Record<string, unknown>;
  return m.k === 'sync' || (m.k === 'play' && typeof m.card === 'string') || (m.k === 'announce' && typeof m.rank === 'number');
}

function isHostMsg(d: unknown): d is HostMsg {
  return !!d && typeof d === 'object' && (d as HostMsg).k === 'view' && typeof (d as HostMsg).view === 'object';
}

/* ------------------------------------------------------------------------- */
/* One phone                                                                  */
/* ------------------------------------------------------------------------- */

function LocalGame({ players, options, lang, onExit }: GameProps) {
  const [state, setState] = useState(() => newGame(toSeats(players), options));
  // Who has said they're holding the phone. Hands stay hidden for anyone else.
  const [holder, setHolder] = useState<string | null>(null);
  const passing = holder !== state.turn;
  const playing = state.phase === 'announce' || state.phase === 'play';
  const view = useMemo(() => viewFor(state, playing && !passing ? state.turn : null), [state, playing, passing]);

  const act = (a: Action) => {
    // The phone is on the table between rounds.
    if (a.k === 'begin') setHolder(null);
    setState((s) => apply(s, a));
  };

  return (
    <Board
      view={view}
      lang={lang}
      canDrive
      hostName=""
      passing={passing}
      onReady={() => setHolder(state.turn)}
      act={act}
      onAgain={() => setState(newGame(toSeats(players), options))}
      onExit={onExit}
    />
  );
}

/* ------------------------------------------------------------------------- */
/* Room: the host's phone runs the game                                       */
/* ------------------------------------------------------------------------- */

function RoomHostGame({ players, options, lang, me, channel, onExit }: GameProps & { channel: GameChannel }) {
  // The roster is frozen when the game starts: someone who drops keeps their seat.
  const [state, setState] = useState(() => newGame(toSeats(players), options));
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
        } else if (data.k === 'play') {
          setState((s) => apply(s, { k: 'play', by: from, card: data.card }));
        } else {
          setState((s) => apply(s, { k: 'announce', by: from, rank: data.rank }));
        }
      }),
    [channel],
  );

  const view = useMemo(() => viewFor(state, hostId), [state, hostId]);

  return (
    <Board
      view={view}
      lang={lang}
      canDrive
      hostName={hostName}
      turnOffline={!players.some((p) => p.id === state.turn)}
      act={(a) => setState((s) => apply(s, a))}
      onAgain={() => setState(newGame(state.seats, options))}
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
      <div className="bb bb--loading">
        <Spinner />
        <p className="muted">{makeTr(lang)('connecting')}</p>
      </div>
    );
  }

  const act = (a: Action) => {
    if (a.k === 'play') channel.send({ k: 'play', card: a.card } satisfies GuestMsg);
    else if (a.k === 'announce') channel.send({ k: 'announce', rank: a.rank } satisfies GuestMsg);
  };

  return <Board view={view} lang={lang} canDrive={false} hostName={hostName} act={act} onAgain={() => {}} onExit={onExit} />;
}

/* ------------------------------------------------------------------------- */
/* Module                                                                     */
/* ------------------------------------------------------------------------- */

function Barbu(props: GameProps) {
  const { mode, isHost, channel } = props;
  if (mode === 'room' && channel) {
    return isHost ? <RoomHostGame {...props} channel={channel} /> : <RoomGuestGame {...props} channel={channel} />;
  }
  return <LocalGame {...props} />;
}

const game: GameDefinition = {
  id: 'barbu',
  category: 'board',
  name: { en: 'Le Barbu', fr: 'Le Barbu' },
  pitch: {
    en: 'Five rounds of cards to dodge: tricks, hearts, queens, black jacks, the king of hearts. Then one Réussite to win it all back.',
    fr: 'Cinq manches à esquiver : plis, cœurs, dames, valets noirs, roi de cœur. Puis une réussite pour se refaire.',
  },
  players: { min: 3, max: 4 },
  modes: ['local', 'room'],
  icon: Spade,
  color: GAME_COLOR,
  status: 'ready',
  options: [
    {
      type: 'choice',
      key: 'cycles',
      label: { en: 'Number of rounds', fr: 'Nombre de manches' },
      default: '1',
      // Always whole sets of six, so the game ends on a Réussite.
      choices: [1, 2, 3, 4].map((n) => ({ value: String(n), label: { en: String(n * 6), fr: String(n * 6) } })),
    },
  ],
  component: Barbu,
};

export default game;
