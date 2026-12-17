import { Hand } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Spinner } from '../../components/ui';
import type { GameChannel, GameDefinition, GameProps } from '../types';
import { Board, GAME_COLOR, SPICE_COLOR } from './Board';
import { apply, newGame, toSeats, viewFor, type Action, type GameState, type View } from './logic';
import { makeTr } from './strings';
import './never.css';

/* ------------------------------------------------------------------------- */
/* Wire format (room mode)                                                    */
/* ------------------------------------------------------------------------- */

/** Guest -> host. The host checks every message against the rules. */
type GuestMsg = { k: 'sync' } | { k: 'answer'; have: boolean };
/** Host -> one guest. Nobody sees anyone's answer before the reveal. */
type HostMsg = { k: 'view'; view: View };

function isGuestMsg(d: unknown): d is GuestMsg {
  if (!d || typeof d !== 'object') return false;
  const m = d as Record<string, unknown>;
  return m.k === 'sync' || (m.k === 'answer' && typeof m.have === 'boolean');
}

function isHostMsg(d: unknown): d is HostMsg {
  return !!d && typeof d === 'object' && (d as HostMsg).k === 'view' && typeof (d as HostMsg).view === 'object';
}

/** Cards already played this session go to the bottom of the next deck. */
function useSeenCards(state: GameState) {
  const seen = useRef<{ spice: string; cards: number[] }>({ spice: state.spice, cards: [] });
  useEffect(() => {
    if (seen.current.spice !== state.spice) seen.current = { spice: state.spice, cards: [] };
    const id = state.deck[state.pos];
    if (!seen.current.cards.includes(id)) seen.current.cards = [...seen.current.cards, id];
  }, [state.spice, state.deck, state.pos]);
  return () => (seen.current.spice === state.spice ? seen.current.cards : []);
}

/* ------------------------------------------------------------------------- */
/* One phone                                                                  */
/* ------------------------------------------------------------------------- */

function LocalGame({ players, options, lang, onExit }: GameProps) {
  const [state, setState] = useState(() => newGame(toSeats(players), options));
  const seen = useSeenCards(state);
  const view = useMemo(() => viewFor(state, null), [state]);

  return (
    <Board
      view={view}
      lang={lang}
      local
      canDrive
      hostName=""
      act={(a) => setState((s) => apply(s, a))}
      onAgain={() => setState(newGame(toSeats(players), options, seen()))}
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
  const seen = useSeenCards(state);
  const stateRef = useRef(state);
  stateRef.current = state;

  const hostId = me ?? players.find((p) => p.isHost)?.id ?? '';
  const hostName = players.find((p) => p.id === hostId)?.name ?? '';

  // Every change goes to each guest; re-sent when someone (re)connects.
  useEffect(() => {
    const ids = new Set([...state.seats.map((s) => s.id), ...players.map((p) => p.id)]);
    ids.delete(hostId);
    for (const id of ids) channel.send({ k: 'view', view: viewFor(state, id) } satisfies HostMsg, id);
  }, [state, players, channel, hostId]);

  useEffect(
    () =>
      channel.onMessage((data, from) => {
        if (!isGuestMsg(data)) return;
        if (data.k === 'sync') channel.send({ k: 'view', view: viewFor(stateRef.current, from) } satisfies HostMsg, from);
        else setState((s) => apply(s, { k: 'answer', player: from, have: data.have }));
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
      onAgain={() => setState(newGame(toSeats(players), options, seen()))}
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
      <div className="nh nh--loading">
        <Spinner />
        <p className="muted">{makeTr(lang)('waitGame')}</p>
      </div>
    );
  }

  const act = (a: Action) => {
    if (a.k === 'answer') channel.send({ k: 'answer', have: a.have } satisfies GuestMsg);
  };

  return <Board view={view} lang={lang} local={false} canDrive={false} hostName={hostName} act={act} onAgain={() => {}} onExit={onExit} />;
}

/* ------------------------------------------------------------------------- */
/* Module                                                                     */
/* ------------------------------------------------------------------------- */

function NeverHaveIEver(props: GameProps) {
  const { mode, isHost, channel } = props;
  if (mode === 'room' && channel) {
    return isHost ? <RoomHostGame {...props} channel={channel} /> : <RoomGuestGame {...props} channel={channel} />;
  }
  return <LocalGame {...props} />;
}

const game: GameDefinition = {
  id: 'never-have-i-ever',
  category: 'party',
  name: { en: 'Never Have I Ever', fr: "Je n'ai jamais" },
  pitch: {
    en: "Done it? Lose a finger. Confess, laugh, and be the last one with fingers up. Pick how spicy it gets.",
    fr: "Tu l'as fait ? Baisse un doigt. Avoue, rigole, et sois la dernière personne avec des doigts levés. Choisis le piquant.",
  },
  players: { min: 2, max: 16 },
  modes: ['local', 'room'],
  icon: Hand,
  color: GAME_COLOR,
  status: 'ready',
  options: [
    {
      type: 'choice',
      key: 'spice',
      label: { en: 'Spice level', fr: 'Niveau de piment' },
      default: 'mild',
      display: 'bubbles',
      choices: [
        { value: 'mild', label: { en: 'Mild', fr: 'Doux' }, color: SPICE_COLOR.mild },
        { value: 'spicy', label: { en: 'Spicy', fr: 'Épicé' }, color: SPICE_COLOR.spicy },
        { value: 'extra', label: { en: 'Extra 18+', fr: 'Extra 18+' }, color: SPICE_COLOR.extra },
      ],
    },
    { type: 'number', key: 'fingers', label: { en: 'Fingers each', fr: 'Doigts par joueur' }, default: 5, min: 3, max: 10 },
  ],
  component: NeverHaveIEver,
};

export default game;
