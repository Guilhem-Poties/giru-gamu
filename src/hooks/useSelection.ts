import { useCallback, useState } from 'react';
import { defaultOptions, getGame } from '../games/registry';
import type { GameDefinition, OptionValue, OptionValues } from '../games/types';
import { storage } from '../lib/storage';

interface Saved {
  gameId: string | null;
  options: OptionValues;
}

function load(storageKey: string, games: GameDefinition[]): Saved & { key: string } {
  const saved = storage.get<Saved>(`selection.${storageKey}`, { gameId: null, options: {} });
  const game = games.find((g) => g.id === saved.gameId);
  return game
    ? { key: storageKey, gameId: game.id, options: { ...defaultOptions(game), ...saved.options } }
    : { key: storageKey, gameId: null, options: {} };
}

/** Selected game + options for one-phone and solo lobbies, remembered per lobby. */
export function useSelection(storageKey: string, games: GameDefinition[]) {
  const [stored, setState] = useState(() => load(storageKey, games));
  // A different lobby (e.g. party → board in the same screen): load its own selection.
  const state = stored.key === storageKey ? stored : load(storageKey, games);
  if (state !== stored) setState(state);

  const save = (next: Saved) => {
    storage.set(`selection.${storageKey}`, { gameId: next.gameId, options: next.options });
    return { ...next, key: storageKey };
  };

  const select = useCallback(
    (game: GameDefinition) => setState((s) => save(s.gameId === game.id ? s : { gameId: game.id, options: defaultOptions(game) })),
    [storageKey],
  );

  const setOption = useCallback(
    (key: string, value: OptionValue) => setState((s) => save({ ...s, options: { ...s.options, [key]: value } })),
    [storageKey],
  );

  return { game: getGame(state.gameId), options: state.options, select, setOption };
}
