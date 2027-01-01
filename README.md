# Giru Gamu · ギール ゲーム

A vault of games for bored people, built for phones: the intro, menus, lobbies
and game picker, plus the games themselves. The real games so far are
**Sus Word** and **Le Barbu** (see below); the others are still "coming soon"
placeholders.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 (also on your LAN IP, for phones)
npm run build      # static site in dist/
npm run preview    # serve dist/ locally
```

`dist/` is a plain static site with relative paths and hash routing
(`#/party/room`), so it works on GitHub Pages, Netlify, an S3 bucket or any
sub-folder, with no rewrite rules.

## Flow

1. **Intro**: ギール ゲーム drops in, then morphs into the home title. It plays
   once per visit, only on the home page; tap to skip.
2. **Home**: Party / Board / Solo cards, plus "Got a room code? Join".
3. **Mode** (Party and Board only): *Create a room* (one phone each) or *One phone*.
4. **Lobby**
   - **Room** (`#/party/room`): the host picks a name and avatar, then gets a
     room code and QR code. Guests appear as avatars (the host has a crown);
     empty seats show "Join". The host picks the game and options, can lock
     the room, and can tap a guest to remove them.
   - **One phone** (`#/party/local`): "Who's playing?" with stacked name inputs.
   - **Solo** (`#/solo`): straight to the game picker.
   - Below that: a row of game cards, then the selected game's options, then Start.
5. **Start** opens the game. Games that aren't built yet show the "coming soon"
   screen, with the players and options that were chosen.

## Sus Word (the imposter game)

Everyone gets a secret word, but the imposter's is slightly different, and they
don't know it. Code: `src/games/sus-word/` (rules in `logic.ts`, word pairs in
`words.ts`, EN/FR text in `strings.ts`).

- **Options**: imposters (0–3), Mister White (0–2: gets no word and knows it;
  if voted out, one guess at the citizens' word to win), word theme. Citizens
  must start as the majority, so the numbers are lowered for small groups.
- **Each round**: everyone says one word about theirs, in the order shown, then
  someone is voted out and their role is revealed.
- **Voting, one phone**: the group talks it over and taps who's out.
- **Voting, room**: every living player votes on their own phone. A tie means
  everyone votes again, for anyone still in the game, until one player has the
  most votes.
  The host can count early if someone's phone dropped.
- **Winning**: citizens win when every imposter and Mister White is out.
  Imposters and Mister White win if they last until one citizen is left, or
  when Mister White guesses the word.
- In a room each phone only receives what its player may see, and shows the
  words in its own language.

## Le Barbu (card game, 3–4 players)

Six rounds with 32 cards (three players: without the black sevens). Code:
`src/games/barbu/` (rules in `logic.ts`, EN/FR text in `strings.ts`).

| Round | Points |
| --- | --- |
| Tricks | −5 per trick |
| Hearts | −5 per heart |
| Queens | −10 per queen |
| Black Jacks | −20 per black jack |
| King of Hearts | −40 |
| Réussite | +80 for the first player out of cards, +40 for the second |

- **Rounds 1–5**: follow the suit led if you can; its highest card takes the
  trick, no trumps. In Hearts and King of Hearts, nobody may lead a heart in the
  first two tricks unless they hold nothing else. A round stops early once
  there's nothing left to avoid.
- **Réussite**: the starter announces a rank, which opens every suit; suits then
  grow up and down. If you can play you must, otherwise you're skipped. An ace
  plays again.
- **Option**: 6, 12, 18 or 24 rounds, always whole sets of six.
- **One phone**: hands are hidden behind a "pass the phone" screen.
- **Room**: each phone only receives its own hand. If a player drops, the host
  can play their turns for them until they're back.

## Multiplayer (PeerJS / WebRTC)

The host's device is the server; there is no backend.

- The host opens a PeerJS peer with id `giru-gamu-v1-<code>`. A guest only needs
  the 4-letter code (from the QR code, which opens `#/join/<code>`, or typed in).
- The host owns the room state and broadcasts it to every guest on each change.
  Guests send `hello`, a `ping` every 4 s, and `leave`.
- If a guest reloads, they get their seat back (their id is stored on the device).
  A guest that goes quiet for 13 s shows as offline.
- **The host must keep the page open**: the app asks before closing and keeps
  the screen awake where the browser allows it.
- Connection setup uses the free public PeerJS server (`0.peerjs.com`) and, unless
  Metered is configured (below), PeerJS's default STUN/TURN servers. To use your own server, copy `.env.example` to
  `.env.local` and set `VITE_PEER_*`; `npm run peer-server` starts one locally
  on port 9000.
- When testing on phones, open the app by your computer's LAN IP or a deployed
  URL, not `localhost`, because the QR code points to the address the host opened.

### Relay for mobile networks (Metered TURN)

Phones on 4G/5G often can't connect directly to each other. A TURN relay passes
the traffic through instead. The app uses [Metered](https://www.metered.ca/)'s free plan
(20 GB/month, no credit card); a party game uses only a few MB per evening.

1. Create a free account at metered.ca and create an app. Its name is the part
   before `.metered.live` in your dashboard URL.
2. In the dashboard's TURN server section, add a credential and copy its **API key**.
   This key only hands out short-lived relay passwords and is designed to be
   used in the browser.
3. In your Vercel project, open **Settings → Environment Variables** and add
   `VITE_METERED_APP` and `VITE_METERED_API_KEY`. Locally, put them in `.env.local`.
4. Redeploy: Vite reads these values at build time.

At start the app fetches the relay credentials (4 s timeout) and gives them to
PeerJS. With the variables unset, or if Metered doesn't answer, it uses
PeerJS's default servers as before. To check it: host on Wi-Fi, join from a
phone on mobile data.

## Adding a game

See [`src/games/README.md`](src/games/README.md). In short, placeholders live in
`src/games/catalog.ts`; a real game is a module with the same shape plus a
`component`, registered in `src/games/registry.ts`.

## Project map

```
src/
  games/       catalog.ts (placeholder data) · registry.ts · types.ts · ComingSoon.tsx
    sus-word/  index.tsx (module + room wiring) · Board.tsx (screens) · logic.ts · words.ts · strings.ts
    barbu/     index.tsx (module + room wiring) · Board.tsx (screens) · Cards.tsx · logic.ts · strings.ts
  net/         protocol.ts · host.ts (RoomHost) · guest.ts (RoomGuest)
  screens/     Intro · Home · ModeSelect · HostLobby · Join · LocalLobby · SoloLobby · GameStage
  components/  ui · TiltCard · Brand · Avatar · GamePicker · OptionsEditor · RoomCodeCard · ProfileForm · StartBar · Shapes
  lib/         i18n (EN/FR strings) · router (hash) · palette · avatars · random · storage · wakeLock
  styles/      global.css (design tokens + all styles)
```

## Figma export

`design/figma-export/` holds every screen and a component sheet as static HTML,
ready to import into Figma with the html.to.design plugin. See its README.
`npm run export:figma` regenerates it; the component sheet is at `#/design` in dev.

## Design notes

- Colors are sampled from the Figma home frame: background `#111111`, cards
  `#272727`, Party `#F83737`, Board `#F0D551`, Solo `#7586E7`. Each category's
  color is the accent for its screens (buttons, selection, "Join" seat).
- Fonts (SIL OFL): **Mochiy Pop One** for ギール ゲーム, **Grandstander** for
  the chunky labels, **M PLUS Rounded 1c** for body text. The title font is
  subset to its six kana (1 kB); after changing the title, regenerate it with:
  ```bash
  pyftsubset node_modules/@fontsource/mochiy-pop-one/files/mochiy-pop-one-119-400-normal.woff2 \
    --text='ギールゲム' --flavor=woff2 --output-file=src/assets/fonts/mochiy-pop-one-title.woff2
  ```
- Icons are Lucide (`lucide-react`).
- Phones get one column; at 960 px and wider the room lobby switches to the
  laptop/TV layout: code and QR on the left, games and players on the right.
