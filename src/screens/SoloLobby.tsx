import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { GamePicker } from '../components/GamePicker';
import { StartBar } from '../components/StartBar';
import { Screen, TopBar } from '../components/ui';
import { gamesFor } from '../games/registry';
import { useSelection } from '../hooks/useSelection';
import { useI18n } from '../lib/i18n';
import { CATEGORY_COLOR } from '../lib/palette';
import { loadProfile } from '../components/ProfileForm';
import { navigate } from '../lib/router';
import { GameStage } from './GameStage';

/** Solo: no room, no players to add — straight to the game picker. */
export function SoloLobby() {
  const { t, lang } = useI18n();
  const accent = CATEGORY_COLOR.solo;
  const games = useMemo(() => gamesFor('solo', 'solo'), []);
  const { game, options, select, setOption } = useSelection('solo', games);
  const [playing, setPlaying] = useState(false);

  if (playing && game) {
    const me = loadProfile();
    return (
      <GameStage
        accent={accent}
        game={game}
        mode="solo"
        lang={lang}
        players={[{ id: me.id, name: me.name || 'You', avatar: me.avatar }]}
        options={options}
        isHost
        onExit={() => setPlaying(false)}
      />
    );
  }

  return (
    <Screen accent={accent} className="lobby lobby--solo">
      <TopBar onBack={() => navigate('/')} />
      <div className="lobby__head">
        <motion.h1
          className="category-title"
          initial={{ rotate: 8, scale: 0.8, opacity: 0 }}
          animate={{ rotate: 2, scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 14 }}
        >
          {t('home.solo')}
        </motion.h1>
        <p className="display-sub">{t('lobby.soloTitle')}</p>
      </div>
      <GamePicker games={games} selected={game} options={options} playerCount={1} showPlayers={false} onSelect={select} onOptionChange={setOption} />
      <StartBar className="start-bar--bottom start-bar--always" game={game} playerCount={1} checkPlayers={false} onStart={() => setPlaying(true)} />
    </Screen>
  );
}
