import { Lock, LockOpen, Radio, RefreshCw, UserX } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Avatar, PlayerSlots, type SlotPlayer } from '../components/Avatar';
import { CategorySwitch, type RoomCategory } from '../components/CategorySwitch';
import { GamePicker } from '../components/GamePicker';
import { ProfileForm, type Profile } from '../components/ProfileForm';
import { RoomCodeCard } from '../components/RoomCodeCard';
import { StartBar } from '../components/StartBar';
import { CtaButton, IconButton, Screen, SectionLabel, Sheet, Spinner, TopBar } from '../components/ui';
import { defaultOptions, gamesFor, getGame } from '../games/registry';
import type { Category, GameChannel } from '../games/types';
import { useExternal } from '../hooks/useExternal';
import { useI18n } from '../lib/i18n';
import { CATEGORY_COLOR } from '../lib/palette';
import { navigate } from '../lib/router';
import { useWakeLock } from '../lib/wakeLock';
import { RoomHost } from '../net/host';
import { MAX_ROOM_PLAYERS, loadIceServers } from '../net/protocol';
import { GameStage } from './GameStage';

const DEFAULT_SLOTS = 8;

/** A few empty "join" seats after the players, never more than the game allows. */
export function visibleSlots(players: number, capacity: number, locked = false): number {
  if (locked) return players;
  return Math.max(players, Math.min(capacity, Math.max(4, players + 3)));
}

/** Room mode, on the host's device: the device that runs the room. */
export function HostLobby({ category }: { category: Exclude<Category, 'solo'> }) {
  const { t } = useI18n();
  const accent = CATEGORY_COLOR[category];
  const [profile, setProfile] = useState<Profile | null>(null);
  const [host, setHost] = useState<RoomHost | null>(null);
  // The room is opened with the category from the URL; switching it later
  // (CategorySwitch) changes the room state and the URL, not the room itself.
  const [initialCategory] = useState(category);

  // Warm up the TURN credentials while the host types their name.
  useEffect(() => void loadIceServers(), []);

  useEffect(() => {
    if (!profile) return;
    const h = new RoomHost(initialCategory, profile);
    h.open();
    setHost(h);
    return () => {
      h.destroy();
      setHost(null);
    };
  }, [profile, initialCategory]);

  useExternal(host);
  useWakeLock(!!host);

  // Closing the tab kills the room: ask first.
  useEffect(() => {
    if (!host) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (host.room.players.length > 1) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [host]);

  if (!profile || !host) {
    return (
      <Screen accent={accent} className="profile">
        <TopBar onBack={() => navigate(`/${category}`)} />
        <ProfileForm
          title={t('profile.hostTitle')}
          subtitle={t('profile.hostSub')}
          submitLabel={t('profile.create')}
          submitIcon={Radio}
          onSubmit={(p) => setProfile(p)}
        />
      </Screen>
    );
  }

  return <HostRoom host={host} />;
}

function HostRoom({ host }: { host: RoomHost }) {
  const { t, lang } = useI18n();
  const { room, status } = host;
  const category = room.category as RoomCategory;
  const accent = CATEGORY_COLOR[category];
  const games = useMemo(() => gamesFor(category, 'room'), [category]);
  const game = getGame(room.gameId);
  const [kickTarget, setKickTarget] = useState<SlotPlayer | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const connected = room.players.filter((p) => p.connected);
  const capacity = Math.min(MAX_ROOM_PLAYERS, game?.players.max ?? DEFAULT_SLOTS);
  const slots = visibleSlots(room.players.length, capacity, room.locked);
  const leave = () => navigate(`/${category}`);
  const onBack = () => (room.players.length > 1 ? setConfirmLeave(true) : leave());

  const channel = useMemo<GameChannel>(
    () => ({ send: (data, to) => host.sendGame(data, to), onMessage: (fn) => host.onGame(fn) }),
    [host],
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
        isHost
        me={room.players.find((p) => p.isHost)?.id}
        channel={channel}
        onExit={() => host.update({ phase: 'lobby' })}
      />
    );
  }

  const blocked = status === 'open' || status === 'reconnecting' ? undefined : t('room.opening');
  const lockButton = (
    <IconButton
      icon={room.locked ? Lock : LockOpen}
      label={room.locked ? t('room.unlock') : t('room.lock')}
      active={room.locked}
      onClick={() => host.update({ locked: !room.locked })}
    />
  );
  const start = () => host.update({ phase: 'playing' });
  const switchCategory = (next: RoomCategory) => {
    host.update({ category: next, gameId: null, options: {} });
    navigate(`/${next}/room`, { replace: true });
  };

  return (
    <Screen accent={accent} className="lobby lobby--room">
      <TopBar onBack={onBack} title={<span className="topbar__category">{t(category === 'party' ? 'home.party' : 'home.board')}</span>} />

      <div className="lobby__grid">
        <aside className="lobby__side">
          {status === 'error' ? (
            <div className="notice notice--error">
              <p>{t('room.error')}</p>
              <CtaButton icon={RefreshCw} onClick={() => host.retry()}>
                {t('common.retry')}
              </CtaButton>
            </div>
          ) : (
            <div className={`room-code-wrap ${status === 'opening' ? 'is-opening' : ''}`}>
              <RoomCodeCard code={room.code} />
              {status === 'opening' && (
                <div className="room-code-wrap__overlay">
                  <Spinner /> {t('room.opening')}
                </div>
              )}
            </div>
          )}
          <p className="keep-open">{t('room.keepOpen')}</p>
          <StartBar className="start-bar--side" game={game} playerCount={connected.length} blocked={blocked} onStart={start} extra={lockButton} />
        </aside>

        <div className="lobby__main">
          <section className="lobby__players">
            <SectionLabel
              end={
                <>
                  {room.locked && <span className="tag">{t('room.locked')}</span>}
                  <span className="count">
                    <b>{room.players.length}</b>/{capacity}
                  </span>
                </>
              }
            >
              {t('lobby.players')}
            </SectionLabel>
            <PlayerSlots players={room.players} slots={slots} me={room.players.find((p) => p.isHost)?.id} onPlayerClick={setKickTarget} />
          </section>

          <GamePicker
            titleEnd={<CategorySwitch value={category} onChange={switchCategory} />}
            games={games}
            selected={game}
            options={room.options}
            playerCount={connected.length}
            onSelect={(g) => g.id !== room.gameId && host.selectGame(g.id, defaultOptions(g))}
            onOptionChange={(key, value) => host.update({ options: { ...room.options, [key]: value } })}
          />
        </div>
      </div>

      <StartBar className="start-bar--bottom" game={game} playerCount={connected.length} blocked={blocked} onStart={start} extra={lockButton} />

      <Sheet open={!!kickTarget} onClose={() => setKickTarget(null)}>
        {kickTarget && (
          <div className="confirm">
            <Avatar avatar={kickTarget.avatar} name={kickTarget.name} size={72} offline={kickTarget.connected === false} />
            <p className="confirm__text">{t('room.kick', { name: kickTarget.name })}</p>
            <CtaButton
              icon={UserX}
              onClick={() => {
                host.removePlayer(kickTarget.id, true);
                setKickTarget(null);
              }}
            >
              {t('room.kickAction')}
            </CtaButton>
            <CtaButton variant="ghost" onClick={() => setKickTarget(null)}>
              {t('common.cancel')}
            </CtaButton>
          </div>
        )}
      </Sheet>

      <Sheet open={confirmLeave} onClose={() => setConfirmLeave(false)}>
        <div className="confirm">
          <p className="confirm__text">{t('room.leaveConfirm')}</p>
          <CtaButton onClick={leave}>{t('common.back')}</CtaButton>
          <CtaButton variant="ghost" onClick={() => setConfirmLeave(false)}>
            {t('common.cancel')}
          </CtaButton>
        </div>
      </Sheet>
    </Screen>
  );
}
