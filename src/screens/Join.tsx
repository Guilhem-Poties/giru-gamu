import { motion } from 'motion/react';
import { Home as HomeIcon, LogIn, RefreshCw, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PlayerSlots } from '../components/Avatar';
import { CategoryTitle } from '../components/CategoryTitle';
import { GamePicker } from '../components/GamePicker';
import { ProfileForm, type Profile } from '../components/ProfileForm';
import { CtaButton, Screen, SectionLabel, Spinner, TopBar } from '../components/ui';
import { getGame } from '../games/registry';
import type { GameChannel } from '../games/types';
import { useExternal } from '../hooks/useExternal';
import { useI18n, type MessageKey } from '../lib/i18n';
import { CATEGORY_COLOR } from '../lib/palette';
import { navigate } from '../lib/router';
import { RoomGuest } from '../net/guest';
import { loadIceServers } from '../net/protocol';
import { GameStage } from './GameStage';

/** `#/join` or `#/join/ABCD` (from the QR code): pick a name, then wait in the room. */
export function Join({ initialCode }: { initialCode?: string }) {
  const { t } = useI18n();
  const [session, setSession] = useState<{ profile: Profile; code: string; attempt: number } | null>(null);
  const [guest, setGuest] = useState<RoomGuest | null>(null);

  // Warm up the TURN credentials while the guest types their name.
  useEffect(() => void loadIceServers(), []);

  useEffect(() => {
    if (!session) return;
    const g = new RoomGuest(session.code, session.profile);
    g.connect();
    setGuest(g);
    return () => {
      g.leave();
      setGuest(null);
    };
  }, [session]);

  useExternal(guest);

  if (!session || !guest) {
    return (
      <Screen className="profile">
        <TopBar onBack={() => navigate('/')} />
        <ProfileForm
          title={t('profile.joinTitle')}
          submitLabel={t('profile.join')}
          submitIcon={LogIn}
          askCode
          initialCode={initialCode}
          onSubmit={(profile, code) => {
            navigate(`/join/${code}`, { replace: true });
            setSession({ profile, code, attempt: 0 });
          }}
        />
      </Screen>
    );
  }

  const retry = () => setSession((s) => s && { ...s, attempt: s.attempt + 1 });
  const editProfile = () => setSession(null);

  if (guest.status === 'connecting') {
    return (
      <Screen className="center-screen">
        <TopBar onBack={editProfile} />
        <div className="center-screen__body">
          <Spinner />
          <p className="display-sub">{t('guest.connecting', { code: guest.code })}</p>
        </div>
      </Screen>
    );
  }

  if (guest.status !== 'connected' || !guest.room) {
    const canRetry = guest.status !== 'kicked';
    return (
      <Screen className="center-screen">
        <TopBar onBack={() => navigate('/')} />
        <div className="center-screen__body">
          <motion.span className="big-emoji" initial={{ rotate: -20, scale: 0.5 }} animate={{ rotate: 0, scale: 1 }} aria-hidden>
            <Users size={56} strokeWidth={2} />
          </motion.span>
          <p className="display-sub">{t(`guest.err.${guest.status}` as MessageKey)}</p>
          {canRetry && (
            <CtaButton icon={RefreshCw} onClick={guest.status === 'not-found' ? editProfile : retry}>
              {t('common.retry')}
            </CtaButton>
          )}
          <CtaButton variant="ghost" icon={HomeIcon} onClick={() => navigate('/')}>
            {t('common.home')}
          </CtaButton>
        </div>
      </Screen>
    );
  }

  return <GuestRoom guest={guest} onLeave={() => navigate('/')} />;
}

function GuestRoom({ guest, onLeave }: { guest: RoomGuest; onLeave: () => void }) {
  const { t, lang } = useI18n();
  const room = guest.room!;
  const accent = CATEGORY_COLOR[room.category];
  const game = getGame(room.gameId);
  const connected = room.players.filter((p) => p.connected);
  const capacity = game?.players.max ?? 8;
  const slots = Math.max(room.players.length, Math.min(capacity, Math.max(4, room.players.length + 2)));

  const channel = useMemo<GameChannel>(
    () => ({ send: (data) => guest.sendGame(data), onMessage: (fn) => guest.onGame(fn) }),
    [guest],
  );

  if (room.phase === 'playing' && game) {
    return (
      <GameStage
        accent={accent}
        game={game}
        mode="room"
        lang={lang}
        players={connected}
        options={room.options}
        isHost={false}
        me={guest.me}
        channel={channel}
        onExit={() => {}}
      />
    );
  }

  return (
    <Screen accent={accent} className="lobby lobby--guest">
      <TopBar onBack={onLeave} title={<span className="code-chip">{room.code}</span>} />
      <div className="lobby__grid">
        <div className="lobby__main">
          <div className="guest-heading">
            <CategoryTitle text={t('guest.in')} />
            <p className="guest-heading__category">{t(room.category === 'board' ? 'home.board' : 'home.party')}</p>
          </div>

          <section className="lobby__players">
            <SectionLabel
              end={
                <span className="count">
                  <b>{room.players.length}</b>/{capacity}
                </span>
              }
            >
              {t('lobby.players')}
            </SectionLabel>
            <PlayerSlots players={room.players} slots={slots} me={guest.me} />
          </section>

          {game ? (
            <GamePicker
              title={t('guest.hostPick')}
              games={[]}
              selected={game}
              options={room.options}
              playerCount={connected.length}
              onSelect={() => {}}
              onOptionChange={() => {}}
              readOnly
            />
          ) : (
            <div className="waiting-card">
              <Spinner />
              <p>{t('guest.waitingGame')}</p>
            </div>
          )}
        </div>
      </div>
      {game && (
        <div className="sticky-cta sticky-cta--status">
          <Spinner /> {t('guest.waitingStart')}
        </div>
      )}
    </Screen>
  );
}
