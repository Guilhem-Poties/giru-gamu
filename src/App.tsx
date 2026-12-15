import { AnimatePresence, LayoutGroup } from 'motion/react';
import { lazy, Suspense, useCallback, useState } from 'react';
import { useRoute } from './lib/router';
import { Intro } from './screens/Intro';
import { Home } from './screens/Home';
import { ModeSelect } from './screens/ModeSelect';
import { LocalLobby } from './screens/LocalLobby';
import { SoloLobby } from './screens/SoloLobby';

// Room screens pull in PeerJS and the QR encoder: load them only when needed.
const HostLobby = lazy(() => import('./screens/HostLobby').then((m) => ({ default: m.HostLobby })));
const Join = lazy(() => import('./screens/Join').then((m) => ({ default: m.Join })));
// Component sheet for design work, dev server only (dropped from the build).
const Showcase = import.meta.env.DEV ? lazy(() => import('./design/Showcase').then((m) => ({ default: m.Showcase }))) : null;

export function App() {
  const { path, segments } = useRoute();
  // The intro plays once per visit, and only when landing on the home page
  // (someone scanning a QR code wants to join, not watch an animation).
  const [intro, setIntro] = useState(() => segments.length === 0);
  const [fromIntro, setFromIntro] = useState(false);
  const endIntro = useCallback(() => {
    setFromIntro(true);
    setIntro(false);
  }, []);

  const [first, second] = segments;
  let screen: React.ReactNode;
  if (first === 'party' || first === 'board') {
    if (second === 'room') screen = <HostLobby category={first} />;
    else if (second === 'local') screen = <LocalLobby category={first} />;
    else screen = <ModeSelect category={first} />;
  } else if (first === 'solo') {
    screen = <SoloLobby />;
  } else if (first === 'design' && Showcase) {
    screen = <Showcase />;
  } else if (first === 'join') {
    screen = <Join initialCode={second} />;
  } else {
    screen = <Home fromIntro={fromIntro} />;
  }

  // Keyed by section, so a lobby keeps its state (and its room) while its
  // internal URL changes, e.g. /join → /join/ABCD.
  // Same for the room and single-phone lobbies when they switch between party
  // and board games.
  const key = first === 'join' ? 'join' : second === 'room' || second === 'local' ? second : path;

  return (
    <LayoutGroup>
      {intro ? (
        <Intro onDone={endIntro} />
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <div key={key} className="route">
            <Suspense fallback={null}>{screen}</Suspense>
          </div>
        </AnimatePresence>
      )}
    </LayoutGroup>
  );
}
