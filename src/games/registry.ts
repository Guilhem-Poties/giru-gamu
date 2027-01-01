import { placeholderGames } from './catalog';
import barbu from './barbu';
import susWord from './sus-word';
import type { Category, GameDefinition, OptionValues, PlayMode } from './types';

/**
 * Real game modules go here. A module with the same `id` as a placeholder
 * replaces it in place (same spot in the list); a new id goes before the
 * placeholders.
 *
 *   import mimeTime from './mime-time';
 *   const modules: GameDefinition[] = [mimeTime];
 */
const modules: GameDefinition[] = [susWord, barbu];

const isPlaceholder = (m: GameDefinition) => placeholderGames.some((g) => g.id === m.id);
const byId = new Map<string, GameDefinition>(
  [...modules.filter((m) => !isPlaceholder(m)), ...placeholderGames].map((g) => [g.id, g]),
);
for (const m of modules) byId.set(m.id, m);

export const GAMES: GameDefinition[] = [...byId.values()];

export function getGame(id: string | null | undefined): GameDefinition | undefined {
  return id ? byId.get(id) : undefined;
}

export function gamesFor(category: Category, mode: PlayMode): GameDefinition[] {
  return GAMES.filter((g) => g.category === category && g.modes.includes(mode));
}

export function defaultOptions(game: GameDefinition): OptionValues {
  return Object.fromEntries(game.options.map((o) => [o.key, o.default]));
}

/** Formats "3–8", "2" or "1". */
export function playerRange(game: GameDefinition): string {
  const { min, max } = game.players;
  return min === max ? String(min) : `${min}–${max}`;
}

export function fitsPlayerCount(game: GameDefinition, count: number): boolean {
  return count >= game.players.min && count <= game.players.max;
}
