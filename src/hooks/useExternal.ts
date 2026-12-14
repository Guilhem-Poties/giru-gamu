import { useEffect, useReducer } from 'react';

/** Re-render whenever a RoomHost / RoomGuest says something changed. */
export function useExternal(source: { subscribe: (fn: () => void) => () => void } | null): void {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => source?.subscribe(force), [source]);
}
