/**
 * Never Have I Ever, as pure functions shared by the one-phone and room versions.
 *
 * - Everyone starts with the same number of fingers.
 * - A card reads "Never have I ever...". Everyone who HAS done it loses a finger.
 * - At zero fingers you're out (you can still watch).
 * - The game ends when one player (or nobody) has fingers left, or the deck runs
 *   out. Whoever has the most fingers left wins; ties share the win.
 *
 * One phone: the group taps everyone who has done it, then reveals.
 * Room: every player still in answers on their own phone ("I have" / "Never");
 * the answers show once everyone has answered (or the host reveals early).
 */
import type { AvatarSpec, GamePlayer, Localized, OptionValues } from '../types';
import { STATEMENTS, asSpice, type Spice } from './statements';

export interface Seat {
  id: string;
  name: string;
  avatar: AvatarSpec;
}

export type Phase = 'answer' | 'reveal' | 'over';

export interface GameState {
  seats: Seat[];
  spice: Spice;
  startFingers: number;
  fingers: Record<string, number>;
  /** Shuffled card indices into STATEMENTS[spice]. */
  deck: number[];
  /** Position of the current card in the deck. */
  pos: number;
  phase: Phase;
  /** player id -> true ("I have") / false ("never"). One phone: only the "I have" taps. */
  answers: Record<string, boolean>;
  /** Who had done it, on the last reveal. */
  lastHave: string[];
  winners: string[];
}

export type Action =
  | { k: 'answer'; player: string; have: boolean }
  | { k: 'toggle'; player: string }
  | { k: 'reveal' }
  | { k: 'skip' }
  | { k: 'next' };

export function random(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function toSeats(players: GamePlayer[]): Seat[] {
  return players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar }));
}

/** A fresh game. Cards seen in earlier games go to the bottom of the deck. */
export function newGame(seats: Seat[], options: OptionValues, seen: number[] = []): GameState {
  const spice = asSpice(options.spice);
  const startFingers = Math.min(10, Math.max(1, Number(options.fingers ?? 5) || 5));
  const all = STATEMENTS[spice].map((_, i) => i);
  const fresh = shuffle(all.filter((i) => !seen.includes(i)));
  const old = shuffle(all.filter((i) => seen.includes(i)));
  return {
    seats,
    spice,
    startFingers,
    fingers: Object.fromEntries(seats.map((s) => [s.id, startFingers])),
    deck: [...fresh, ...old],
    pos: 0,
    phase: 'answer',
    answers: {},
    lastHave: [],
    winners: [],
  };
}

/* ------------------------------------------------------------------ queries */

export function card(state: GameState): Localized {
  return STATEMENTS[state.spice][state.deck[state.pos]];
}

/** Players who still have fingers. */
export function inPlayers(state: GameState): string[] {
  return state.seats.filter((s) => (state.fingers[s.id] ?? 0) > 0).map((s) => s.id);
}

function finish(state: GameState): GameState {
  const top = Math.max(...state.seats.map((s) => state.fingers[s.id] ?? 0));
  // Everyone went out on the same card: those who were still in share the win.
  const winners = top > 0 ? state.seats.filter((s) => state.fingers[s.id] === top).map((s) => s.id) : state.lastHave;
  return { ...state, phase: 'over', winners };
}

/* -------------------------------------------------------------- transitions */

function reveal(state: GameState): GameState {
  const playing = inPlayers(state);
  const have = playing.filter((id) => state.answers[id] === true);
  const fingers = { ...state.fingers };
  for (const id of have) fingers[id] = Math.max(0, fingers[id] - 1);
  return { ...state, fingers, lastHave: have, phase: 'reveal' };
}

function nextCard(state: GameState): GameState {
  if (inPlayers(state).length <= 1 || state.pos + 1 >= state.deck.length) return finish(state);
  return { ...state, pos: state.pos + 1, phase: 'answer', answers: {}, lastHave: [] };
}

/** Applies an action, or returns the same state if it isn't allowed right now. */
export function apply(state: GameState, action: Action): GameState {
  switch (action.k) {
    case 'answer': {
      if (state.phase !== 'answer' || !inPlayers(state).includes(action.player)) return state;
      const next = { ...state, answers: { ...state.answers, [action.player]: action.have } };
      return inPlayers(next).every((id) => id in next.answers) ? reveal(next) : next;
    }
    case 'toggle': {
      if (state.phase !== 'answer' || !inPlayers(state).includes(action.player)) return state;
      const answers = { ...state.answers };
      if (answers[action.player]) delete answers[action.player];
      else answers[action.player] = true;
      return { ...state, answers };
    }
    case 'reveal':
      return state.phase === 'answer' ? reveal(state) : state;
    case 'skip':
      return state.phase === 'answer' ? nextCard({ ...state, answers: {} }) : state;
    case 'next':
      return state.phase === 'reveal' ? nextCard(state) : state;
  }
}

/* --------------------------------------------------- what one phone may see */

export interface View {
  seats: Seat[];
  spice: Spice;
  startFingers: number;
  fingers: Record<string, number>;
  card: Localized;
  cardNumber: number;
  deckSize: number;
  phase: Phase;
  playing: string[];
  /** Who has answered (not what), before the reveal. */
  answered: string[];
  /** One phone: the players tapped as "I have". */
  tapped: string[];
  myAnswer: boolean | null;
  lastHave: string[];
  winners: string[];
  me: string | null;
}

export function viewFor(state: GameState, me: string | null): View {
  return {
    seats: state.seats,
    spice: state.spice,
    startFingers: state.startFingers,
    fingers: state.fingers,
    card: card(state),
    cardNumber: state.pos + 1,
    deckSize: state.deck.length,
    phase: state.phase,
    playing: inPlayers(state),
    answered: Object.keys(state.answers),
    tapped: me ? [] : Object.keys(state.answers).filter((id) => state.answers[id]),
    myAnswer: me && me in state.answers ? state.answers[me] : null,
    lastHave: state.lastHave,
    winners: state.winners,
    me,
  };
}
