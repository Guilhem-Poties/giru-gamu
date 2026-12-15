/**
 * Sus Word rules, as pure functions shared by the one-phone and room versions.
 *
 * - Citizens all get the same word. Imposters get a similar word and are not
 *   told they're imposters. Mister White gets no word (and knows it).
 * - Each round everyone says one word about theirs, then someone is voted out
 *   and their role is revealed.
 * - An eliminated Mister White gets one guess at the citizens' word: right and
 *   Mister White wins on the spot.
 * - Citizens win once every imposter and Mister White is out. The infiltrators
 *   (imposters and Mister Whites) win if they last until one citizen is left.
 *   Imposters don't know what they are, so they can't team up: this is why
 *   it's "one citizen left" and not "as many citizens as infiltrators".
 *
 * Room voting: every living player votes. A tie means a new vote between the
 * tied players only, as many times as it takes.
 */
import type { AvatarSpec, GamePlayer, Localized, OptionValues } from '../types';
import { drawPair } from './words';

export type Role = 'civilian' | 'imposter' | 'mrwhite';
export type Phase = 'deal' | 'clues' | 'vote' | 'reveal' | 'over';
export type Winner = 'civilians' | 'infiltrators' | 'mrwhite';

export interface Seat {
  id: string;
  name: string;
  avatar: AvatarSpec;
}

export interface GameState {
  seats: Seat[];
  roles: Record<string, Role>;
  pairKey: string;
  words: { civilian: Localized; imposter: Localized };
  counts: { imposter: number; mrwhite: number };
  alive: string[];
  round: number;
  /** Who speaks first, second... this round (living players only). */
  order: string[];
  phase: Phase;
  /** One phone: whose turn it is to look at their word. */
  dealIndex: number;
  /** voter id -> target id, for the vote in progress. */
  votes: Record<string, string>;
  /** Who can be voted for: everyone alive, or only the tied players after a tie. */
  candidates: string[];
  /** 0 for the round's first vote, then 1, 2... after each tie. */
  revote: number;
  /** The last vote that was counted (shown after a tie and on the reveal). */
  lastVotes: Record<string, string> | null;
  /** Who was voted out this round. */
  out: string | null;
  guess: { text: string; correct: boolean } | null;
  winner: Winner | null;
}

export type Action =
  | { k: 'dealNext' }
  | { k: 'startVote' }
  | { k: 'vote'; voter: string; target: string }
  | { k: 'count' }
  | { k: 'eliminate'; target: string }
  | { k: 'guess'; text: string }
  | { k: 'skipGuess' }
  | { k: 'next' };

/* ------------------------------------------------------------------------- */
/* Randomness                                                                 */
/* ------------------------------------------------------------------------- */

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

/* ------------------------------------------------------------------------- */
/* Setup                                                                      */
/* ------------------------------------------------------------------------- */

/**
 * How many imposters and Mister Whites actually play. Citizens must start as
 * the majority, so the lobby's numbers are lowered when there are too few
 * players. Mister White keeps at least one seat if asked for and possible.
 */
export function roleCounts(players: number, options: OptionValues): { imposter: number; mrwhite: number } {
  const wantImp = Math.max(0, Number(options.imposters ?? 1));
  const wantMw = Math.max(0, Number(options.mrWhite ?? 0));
  const max = Math.max(1, Math.floor((players - 1) / 2));
  let imposter = Math.min(wantImp, max);
  let mrwhite = Math.min(wantMw, max - imposter);
  if (wantMw > 0 && mrwhite === 0 && imposter > 1) {
    imposter--;
    mrwhite = 1;
  }
  if (imposter + mrwhite === 0) imposter = 1;
  return { imposter, mrwhite };
}

/** Random speaking order. Mister White never speaks first if it can be helped. */
export function speakingOrder(alive: string[], roles: Record<string, Role>): string[] {
  const order = shuffle(alive);
  const firstOk = order.findIndex((id) => roles[id] !== 'mrwhite');
  return firstOk > 0 ? [...order.slice(firstOk), ...order.slice(0, firstOk)] : order;
}

export function toSeats(players: GamePlayer[]): Seat[] {
  return players.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar }));
}

/** A fresh game. `local` starts with the pass-the-phone reveal. */
export function deal(seats: Seat[], options: OptionValues, local: boolean, usedPairs: string[] = []): GameState {
  const counts = roleCounts(seats.length, options);
  const deck: Role[] = [
    ...Array<Role>(counts.imposter).fill('imposter'),
    ...Array<Role>(counts.mrwhite).fill('mrwhite'),
  ];
  while (deck.length < seats.length) deck.push('civilian');
  const shuffled = shuffle(deck);
  const roles = Object.fromEntries(seats.map((s, i) => [s.id, shuffled[i]]));
  const pair = drawPair(String(options.theme ?? 'mixed'), usedPairs, random);
  const alive = seats.map((s) => s.id);

  return {
    seats,
    roles,
    pairKey: pair.key,
    words: { civilian: pair.civilian, imposter: pair.imposter },
    counts,
    alive,
    round: 1,
    order: speakingOrder(alive, roles),
    phase: local ? 'deal' : 'clues',
    dealIndex: 0,
    votes: {},
    candidates: alive,
    revote: 0,
    lastVotes: null,
    out: null,
    guess: null,
    winner: null,
  };
}

/* ------------------------------------------------------------------------- */
/* Queries                                                                    */
/* ------------------------------------------------------------------------- */

/** A player's word, or null for Mister White. */
export function wordOf(state: GameState, id: string): Localized | null {
  const role = state.roles[id];
  if (role === 'mrwhite') return null;
  return role === 'imposter' ? state.words.imposter : state.words.civilian;
}

/** Who has won if the game stopped now (null: keep playing). */
export function winnerNow(state: GameState): Winner | null {
  if (state.guess?.correct) return 'mrwhite';
  const civ = state.alive.filter((id) => state.roles[id] === 'civilian').length;
  const inf = state.alive.length - civ;
  if (inf === 0) return 'civilians';
  if (civ <= 1) return 'infiltrators';
  return null;
}

export function tally(votes: Record<string, string>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const target of Object.values(votes)) counts.set(target, (counts.get(target) ?? 0) + 1);
  return counts;
}

/** Ignores accents, case, spaces, punctuation and a trailing plural s/x. */
export function normalizeWord(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/[sx]$/, '');
}

/** Mister White's guess counts if it matches the citizens' word in any language. */
export function guessMatches(guess: string, word: Localized): boolean {
  const g = normalizeWord(guess);
  return !!g && Object.values(word).some((w) => normalizeWord(w) === g);
}

/* ------------------------------------------------------------------------- */
/* Transitions                                                                */
/* ------------------------------------------------------------------------- */

function eliminate(state: GameState, target: string, counted: Record<string, string> | null): GameState {
  return {
    ...state,
    phase: 'reveal',
    alive: state.alive.filter((id) => id !== target),
    out: target,
    lastVotes: counted,
    votes: {},
    guess: null,
  };
}

/** Counts the votes cast so far: one leader is out, a tie starts a new vote between the tied players. */
function countVotes(state: GameState): GameState {
  const counts = tally(state.votes);
  if (counts.size === 0) return state;
  const top = Math.max(...counts.values());
  const leaders = [...counts.keys()].filter((id) => counts.get(id) === top);
  if (leaders.length === 1) return eliminate(state, leaders[0], state.votes);
  return {
    ...state,
    candidates: state.candidates.filter((id) => leaders.includes(id)),
    revote: state.revote + 1,
    lastVotes: state.votes,
    votes: {},
  };
}

/** Everyone alive who still has someone to vote for. */
export function voters(state: GameState): string[] {
  return state.alive.filter((id) => state.candidates.some((c) => c !== id));
}

function newRound(state: GameState): GameState {
  return {
    ...state,
    phase: 'clues',
    round: state.round + 1,
    order: speakingOrder(state.alive, state.roles),
    votes: {},
    candidates: state.alive,
    revote: 0,
    lastVotes: null,
    out: null,
    guess: null,
  };
}

/** Applies an action, or returns the same state if it isn't allowed right now. */
export function apply(state: GameState, action: Action): GameState {
  switch (action.k) {
    case 'dealNext': {
      if (state.phase !== 'deal') return state;
      const dealIndex = state.dealIndex + 1;
      return dealIndex >= state.seats.length ? { ...state, dealIndex, phase: 'clues' } : { ...state, dealIndex };
    }

    case 'startVote':
      if (state.phase !== 'clues') return state;
      return { ...state, phase: 'vote', votes: {}, candidates: state.alive, revote: 0, lastVotes: null };

    case 'vote': {
      const { voter, target } = action;
      if (state.phase !== 'vote' || voter === target) return state;
      if (!state.alive.includes(voter) || !state.candidates.includes(target)) return state;
      const next = { ...state, votes: { ...state.votes, [voter]: target } };
      return voters(next).every((id) => id in next.votes) ? countVotes(next) : next;
    }

    case 'count':
      return state.phase === 'vote' ? countVotes(state) : state;

    case 'eliminate':
      if (state.phase !== 'vote' || !state.alive.includes(action.target)) return state;
      return eliminate(state, action.target, null);

    case 'guess': {
      if (state.phase !== 'reveal' || !state.out || state.roles[state.out] !== 'mrwhite' || state.guess) return state;
      const text = action.text.trim().slice(0, 40);
      if (!text) return state;
      return { ...state, guess: { text, correct: guessMatches(text, state.words.civilian) } };
    }

    case 'skipGuess':
      if (state.phase !== 'reveal' || !state.out || state.roles[state.out] !== 'mrwhite' || state.guess) return state;
      return { ...state, guess: { text: '', correct: false } };

    case 'next': {
      if (state.phase !== 'reveal') return state;
      if (state.out && state.roles[state.out] === 'mrwhite' && !state.guess) return state;
      const winner = winnerNow(state);
      return winner ? { ...state, phase: 'over', winner } : newRound(state);
    }
  }
}

/* ------------------------------------------------------------------------- */
/* What one phone is allowed to see                                           */
/* ------------------------------------------------------------------------- */

export interface View {
  seats: Seat[];
  counts: GameState['counts'];
  alive: string[];
  round: number;
  order: string[];
  phase: Phase;
  dealIndex: number;
  candidates: string[];
  voters: string[];
  revote: number;
  /** Who has voted so far (not for whom). */
  voted: string[];
  myVote: string | null;
  lastVotes: Record<string, string> | null;
  out: string | null;
  guess: GameState['guess'];
  winner: Winner | null;
  /** Who would win if the game stopped after this reveal. */
  pendingWinner: Winner | null;
  /** Roles everyone may see: eliminated players, and everyone once it's over. */
  revealed: Record<string, Role>;
  /** Both words, once it's over. */
  words: GameState['words'] | null;
  me: string | null;
  /** `word` for citizens and imposters alike: nobody is told they're the imposter. */
  mine: { kind: 'word'; word: Localized } | { kind: 'mrwhite' } | { kind: 'spectator' } | null;
}

/** Strips everything `me` shouldn't know. `me = null` is the shared one-phone view. */
export function viewFor(state: GameState, me: string | null): View {
  const over = state.phase === 'over';
  const revealed: Record<string, Role> = {};
  for (const s of state.seats) if (over || !state.alive.includes(s.id)) revealed[s.id] = state.roles[s.id];

  let mine: View['mine'] = null;
  if (me) {
    if (!(me in state.roles)) mine = { kind: 'spectator' };
    else {
      const word = wordOf(state, me);
      mine = word ? { kind: 'word', word } : { kind: 'mrwhite' };
    }
  }

  return {
    seats: state.seats,
    counts: state.counts,
    alive: state.alive,
    round: state.round,
    order: state.order,
    phase: state.phase,
    dealIndex: state.dealIndex,
    candidates: state.candidates,
    voters: voters(state),
    revote: state.revote,
    voted: Object.keys(state.votes),
    myVote: me ? (state.votes[me] ?? null) : null,
    lastVotes: state.lastVotes,
    out: state.out,
    guess: state.guess,
    winner: state.winner,
    pendingWinner: state.phase === 'reveal' ? winnerNow(state) : null,
    revealed,
    words: over ? state.words : null,
    me,
    mine,
  };
}
