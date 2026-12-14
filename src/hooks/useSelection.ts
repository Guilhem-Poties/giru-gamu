import { useCallback, useState } from 'react';
import { defaultOptions, getGame } from '../games/registry';
import type { GameDefinition, OptionValue, OptionValues } from '../games/types';
import { storage } from '../lib/storage';

interface Saved {
  gameId: string | null;
  options: OptionValues;
}

/** Selected game + options for one-phone and solo lobbies, remembered per lobby. */
export function useSelection(storageKey: string, games: GameDefinition[]) {
  const [state, setState] = useState<Saved>(() => {
    const saved = storage.get<Saved>(`selection.${storageKey}`, { gameId: null, options: {} });
    const game = games.find((g) => g.id === saved.gameId);
    return game ? { gameId: game.id, options: { ...defaultOptions(game), ...saved.options } } : { gameId: null, options: {} };
  });

  const save = (next: Saved) => {
    storage.set(`selection.${storageKey}`, next);
    return next;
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
