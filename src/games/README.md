# Games

Every game is a `GameDefinition` (see `types.ts`):

| field       | what it is                                                          |
| ----------- | ------------------------------------------------------------------- |
| `id`        | stable id, also sent between phones                                 |
| `category`  | `party` · `board` · `solo`                                          |
| `name`, `pitch` | `{ en, fr }`                                                    |
| `players`   | `{ min, max }`; Start stays disabled outside this range             |
| `modes`     | any of `room`, `local` (Party/Board) or `solo`                      |
| `icon`, `color` | a Lucide icon and the icon tile's color                         |
| `status`    | `coming-soon` shows the stickers; set `ready` when it's built       |
| `options`   | schema rendered by the lobby: `choice` (segmented or `bubbles`), `number` (stepper), `toggle` |
| `component` | the game itself; leave it out and `ComingSoon` is shown             |

## Placeholders

Edit `catalog.ts`. It's the only file holding the placeholder list.

## Plugging in a real game

1. Create `src/games/<id>/index.tsx`:

   ```tsx
   import { Drama } from 'lucide-react';
   import type { GameDefinition, GameProps } from '../types';
   import { placeholderGames } from '../catalog';

   function MimeTime({ players, options, mode, isHost, channel, onExit }: GameProps) {
     // mode === 'room': talk to other phones through `channel`
     //   host:  channel.send(data) broadcasts, channel.send(data, playerId) targets one
     //   guest: channel.send(data) goes to the host
     //   both:  channel.onMessage((data, fromPlayerId) => …) returns an unsubscribe fn
     return <div>…</div>;
   }

   const base = placeholderGames.find((g) => g.id === 'mime-time')!;
   const game: GameDefinition = { ...base, status: 'ready', component: MimeTime };
   export default game;
   ```

2. Register it in `registry.ts`:

   ```ts
   import mimeTime from './mime-time';
   const modules: GameDefinition[] = [mimeTime];
   ```

   A module with the same `id` as a placeholder replaces it in place.

3. Ending a game: `onExit()` sends everyone back to the lobby. In room mode only
   the host can call it.

`ComingSoon.tsx` gets exactly the same props, so it is a working reference.
