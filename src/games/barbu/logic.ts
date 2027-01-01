/**
 * Le Barbu rules, as pure functions shared by the one-phone and room versions.
 *
 * A full game is six rounds, each with freshly dealt cards:
 *   1. tricks   -5 per trick taken
 *   2. hearts   -5 per heart taken
 *   3. queens   -10 per queen taken
 *   4. jacks    -20 per black jack taken
 *   5. king     -40 for the king of hearts
 *   6. reussite +80 for the first player out of cards, +40 for the second
 *
 * Rounds 1-5 are trick-taking without trumps: follow the suit led if you can,
 * the highest card of that suit takes the trick and its winner leads next. In
 * `hearts` and `king`, nobody may lead a heart during the first two tricks
 * (unless they hold nothing else); discarding hearts is always fine.
 *
 * Réussite: the starter announces a rank. Each suit opens with that rank, then
 * grows up and down one card at a time. Whoever can play must; whoever can't is
 * skipped. An ace gives another turn.
 *
 * 32 cards, 7 to ace. With three players the black sevens are removed.
 */
import { random, shuffle } from '../../lib/random';
import type { AvatarSpec, GamePlayer, OptionValues } from '../types';

export const SUITS = ['s', 'h', 'c', 'd'] as const;
export type Suit = (typeof SUITS)[number];
/** 11 jack, 12 queen, 13 king, 14 ace. */
export const RANKS = [7, 8, 9, 10, 11, 12, 13, 14] as const;
export type Rank = (typeof RANKS)[number];
/** Suit letter then rank, e.g. `h13` for the king of hearts. */
export type Card = `${Suit}${Rank}`;

export const CONTRACTS = ['tricks', 'hearts', 'queens', 'jacks', 'king', 'reussite'] as const;
export type Contract = (typeof CONTRACTS)[number];

const TRICK_POINTS = -5;
const REUSSITE_POINTS = [80, 40];
const NO_HEART_LEAD_TRICKS = 2;

export type Phase = 'intro' | 'announce' | 'play' | 'score' | 'over';

export interface Seat {
  id: string;
  name: string;
  avatar: AvatarSpec;
}

export interface Play {
  id: string;
  card: Card;
}

/** Lowest and highest card down in each suit (null: not open yet). */
export type Layout = Record<Suit, [number, number] | null>;

export interface GameState {
  seats: Seat[];
  /** How many times the six rounds are played. */
  cycles: number;
  /** 0-based, counting every round of every cycle. */
  round: number;
  /** Seat index of the very first starter; it moves one seat each round. */
  firstStarter: number;
  phase: Phase;
  hands: Record<string, Card[]>;
  turn: string;
  trick: Play[];
  lastTrick: { plays: Play[]; winner: string } | null;
  tricksPlayed: number;
  tricksWon: Record<string, number>;
  /** Every card each player has taken this round. */
  taken: Record<string, Card[]>;
  opening: Rank | null;
  layout: Layout;
  /** Réussite: who was skipped since the last card, because they couldn't play. */
  skipped: string[];
  /** Réussite: who is out of cards, in order. */
  finished: string[];
  /** Points per player for each completed round. */
  history: Record<string, number>[];
}

export type Action =
  | { k: 'begin' }
  | { k: 'announce'; by: string; rank: Rank }
  | { k: 'play'; by: string; card: Card }
  /** Plays any legal move for whoever's turn it is (their phone dropped). */
  | { k: 'auto' }
  | { k: 'next' };

/* ------------------------------------------------------------------------- */
/* Cards                                                                      */
/* ------------------------------------------------------------------------- */

export const suitOf = (card: Card): Suit => card[0] as Suit;
export const rankOf = (card: Card): Rank => Number(card.slice(1)) as Rank;

export function deckFor(players: number): Card[] {
  const all = SUITS.flatMap((s) => RANKS.map((r): Card => `${s}${r}`));
  return players === 3 ? all.filter((c) => c !== 's7' && c !== 'c7') : all;
}

function sortHand(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => SUITS.indexOf(suitOf(a)) - SUITS.indexOf(suitOf(b)) || rankOf(a) - rankOf(b));
}

/** Ranks that can open Réussite: only those present in all four suits. */
export function openingRanks(players: number): Rank[] {
  return RANKS.filter((r) => players !== 3 || r !== 7);
}

/* ------------------------------------------------------------------------- */
/* Setup                                                                      */
/* ------------------------------------------------------------------------- */

export function toSeats(players: GamePlayer[]): Seat[] {
  return players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar }));
}

function dealRound(base: Pick<GameState, 'seats' | 'cycles' | 'firstStarter' | 'history'>, round: number): GameState {
  const { seats } = base;
  const deck = shuffle(deckFor(seats.length));
  const size = deck.length / seats.length;
  const perSeat = <T>(make: (i: number) => T) => Object.fromEntries(seats.map((s, i) => [s.id, make(i)]));
  return {
    ...base,
    round,
    phase: 'intro',
    hands: perSeat((i) => sortHand(deck.slice(i * size, (i + 1) * size))),
    turn: seats[(base.firstStarter + round) % seats.length].id,
    trick: [],
    lastTrick: null,
    tricksPlayed: 0,
    tricksWon: perSeat(() => 0),
    taken: perSeat(() => []),
    opening: null,
    layout: { s: null, h: null, c: null, d: null },
    skipped: [],
    finished: [],
  };
}

export function newGame(seats: Seat[], options: OptionValues): GameState {
  const cycles = Math.max(1, Math.floor(Number(options.cycles ?? 1)) || 1);
  return dealRound({ seats, cycles, firstStarter: Math.floor(random() * seats.length), history: [] }, 0);
}

/* ------------------------------------------------------------------------- */
/* Queries                                                                    */
/* ------------------------------------------------------------------------- */

export const contractOf = (round: number): Contract => CONTRACTS[round % CONTRACTS.length];

/** What taking this card costs in this round. */
export function cardPoints(contract: Contract, card: Card): number {
  if (contract === 'hearts') return suitOf(card) === 'h' ? -5 : 0;
  if (contract === 'queens') return rankOf(card) === 12 ? -10 : 0;
  if (contract === 'jacks') return card === 's11' || card === 'c11' ? -20 : 0;
  if (contract === 'king') return card === 'h13' ? -40 : 0;
  return 0;
}

function fitsLayout(state: GameState, card: Card): boolean {
  const span = state.layout[suitOf(card)];
  const rank = rankOf(card);
  return span ? rank === span[0] - 1 || rank === span[1] + 1 : rank === state.opening;
}

/** Is leading hearts forbidden right now? (Holding only hearts lifts it.) */
function heartsLocked(state: GameState): boolean {
  const contract = contractOf(state.round);
  return (contract === 'hearts' || contract === 'king') && state.tricksPlayed < NO_HEART_LEAD_TRICKS;
}

/** The cards this player may put down if it were their turn. */
export function legalCards(state: GameState, id: string): Card[] {
  const hand = state.hands[id] ?? [];
  if (state.phase !== 'play') return [];
  if (contractOf(state.round) === 'reussite') return hand.filter((c) => fitsLayout(state, c));
  const wanted = state.trick.length
    ? hand.filter((c) => suitOf(c) === suitOf(state.trick[0].card))
    : hand.filter((c) => !heartsLocked(state) || suitOf(c) !== 'h');
  return wanted.length ? wanted : hand;
}

/** Who is taking the trick with the cards down so far. */
export function trickLeader(plays: Play[]): string | null {
  if (!plays.length) return null;
  const led = suitOf(plays[0].card);
  return plays.filter((p) => suitOf(p.card) === led).reduce((a, b) => (rankOf(b.card) > rankOf(a.card) ? b : a)).id;
}

/** Points won or lost so far in the round being played. */
export function roundPoints(state: GameState): Record<string, number> {
  const contract = contractOf(state.round);
  return Object.fromEntries(
    state.seats.map(({ id }) => {
      if (contract === 'reussite') return [id, REUSSITE_POINTS[state.finished.indexOf(id)] ?? 0];
      if (contract === 'tricks') return [id, state.tricksWon[id] * TRICK_POINTS || 0];
      return [id, state.taken[id].reduce((sum, c) => sum + cardPoints(contract, c), 0)];
    }),
  );
}

export function totals(seats: Seat[], history: Record<string, number>[]): Record<string, number> {
  return Object.fromEntries(seats.map(({ id }) => [id, history.reduce((sum, r) => sum + r[id], 0)]));
}

/* ------------------------------------------------------------------------- */
/* Transitions                                                                */
/* ------------------------------------------------------------------------- */

function endRound(state: GameState): GameState {
  return { ...state, phase: 'score', history: [...state.history, roundPoints(state)] };
}

const seatIndex = (state: GameState, id: string) => state.seats.findIndex((s) => s.id === id);

/** Réussite: gives the turn to the first player from `from` on who can play. */
function passTurn(state: GameState, from: number): GameState {
  const skipped: string[] = [];
  for (let i = 0; i < state.seats.length; i++) {
    const { id } = state.seats[(from + i) % state.seats.length];
    if (!state.hands[id].length) continue;
    if (legalCards(state, id).length) return { ...state, turn: id, skipped };
    skipped.push(id);
  }
  // Can't happen: the next card of every suit is always in somebody's hand.
  return endRound(state);
}

function playReussite(state: GameState, by: string, card: Card): GameState {
  const suit = suitOf(card);
  const rank = rankOf(card);
  const span = state.layout[suit];
  const next: GameState = {
    ...state,
    layout: { ...state.layout, [suit]: span ? [Math.min(span[0], rank), Math.max(span[1], rank)] : [rank, rank] },
    skipped: [],
  };
  if (!next.hands[by].length) {
    next.finished = [...next.finished, by];
    if (next.finished.length === REUSSITE_POINTS.length) return endRound(next);
  }
  if (rank === 14 && legalCards(next, by).length) return next;
  return passTurn(next, seatIndex(next, by) + 1);
}

function playTrick(state: GameState, by: string, card: Card): GameState {
  const trick = [...state.trick, { id: by, card }];
  if (trick.length < state.seats.length) {
    return { ...state, trick, turn: state.seats[(seatIndex(state, by) + 1) % state.seats.length].id };
  }
  const winner = trickLeader(trick)!;
  const next: GameState = {
    ...state,
    trick: [],
    lastTrick: { plays: trick, winner },
    tricksPlayed: state.tricksPlayed + 1,
    tricksWon: { ...state.tricksWon, [winner]: state.tricksWon[winner] + 1 },
    taken: { ...state.taken, [winner]: [...state.taken[winner], ...trick.map((p) => p.card)] },
    turn: winner,
  };
  // Stop once there are no cards left, or nothing left to avoid.
  const contract = contractOf(next.round);
  const left = Object.values(next.hands).flat();
  const over = !left.length || (contract !== 'tricks' && !left.some((c) => cardPoints(contract, c)));
  return over ? endRound(next) : next;
}

/** Applies an action, or returns the same state if it isn't allowed right now. */
export function apply(state: GameState, action: Action): GameState {
  switch (action.k) {
    case 'begin':
      if (state.phase !== 'intro') return state;
      return { ...state, phase: contractOf(state.round) === 'reussite' ? 'announce' : 'play' };

    case 'announce':
      if (state.phase !== 'announce' || action.by !== state.turn) return state;
      if (!openingRanks(state.seats.length).includes(action.rank)) return state;
      return passTurn({ ...state, phase: 'play', opening: action.rank }, seatIndex(state, action.by));

    case 'play': {
      const { by, card } = action;
      if (state.phase !== 'play' || by !== state.turn || !legalCards(state, by).includes(card)) return state;
      const next = { ...state, hands: { ...state.hands, [by]: state.hands[by].filter((c) => c !== card) } };
      return contractOf(state.round) === 'reussite' ? playReussite(next, by, card) : playTrick(next, by, card);
    }

    case 'auto': {
      const by = state.turn;
      const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)];
      if (state.phase === 'announce') return apply(state, { k: 'announce', by, rank: pick(openingRanks(state.seats.length)) });
      if (state.phase === 'play') return apply(state, { k: 'play', by, card: pick(legalCards(state, by)) });
      return state;
    }

    case 'next':
      if (state.phase !== 'score') return state;
      if (state.round + 1 >= state.cycles * CONTRACTS.length) return { ...state, phase: 'over' };
      return dealRound(state, state.round + 1);
  }
}

/* ------------------------------------------------------------------------- */
/* What one phone is allowed to see                                           */
/* ------------------------------------------------------------------------- */

export interface View
  extends Pick<
    GameState,
    'seats' | 'cycles' | 'round' | 'phase' | 'turn' | 'trick' | 'lastTrick' | 'opening' | 'layout' | 'skipped' | 'finished' | 'history'
  > {
  me: string | null;
  /** My cards, or null when nobody in particular is looking (or I'm a spectator). */
  hand: Card[] | null;
  /** What I can put down right now: empty unless it's my turn. */
  legal: Card[];
  /** I may not lead a heart yet: shown as a reminder. */
  heartsLocked: boolean;
  cardsLeft: Record<string, number>;
  points: Record<string, number>;
}

/** Strips the other players' cards. `me = null` is the shared one-phone view. */
export function viewFor(state: GameState, me: string | null): View {
  const hand = me ? (state.hands[me] ?? null) : null;
  const legal = me && me === state.turn ? legalCards(state, me) : [];
  return {
    seats: state.seats,
    cycles: state.cycles,
    round: state.round,
    phase: state.phase,
    turn: state.turn,
    trick: state.trick,
    lastTrick: state.lastTrick,
    opening: state.opening,
    layout: state.layout,
    skipped: state.skipped,
    finished: state.finished,
    history: state.history,
    me,
    hand,
    legal,
    heartsLocked: !!hand && !state.trick.length && legal.length < hand.length && heartsLocked(state),
    cardsLeft: Object.fromEntries(state.seats.map((s) => [s.id, state.hands[s.id].length])),
    points: roundPoints(state),
  };
}
