import { motion, AnimatePresence } from 'motion/react';
import { Crown, UserPlus, WifiOff } from 'lucide-react';
import type { CSSProperties } from 'react';
import { AVATAR_ICONS } from '../lib/avatars';
import { useI18n } from '../lib/i18n';
import type { AvatarSpec } from '../games/types';

export function Avatar({
  avatar,
  name,
  size = 64,
  host,
  offline,
}: {
  avatar: AvatarSpec;
  name: string;
  size?: number;
  host?: boolean;
  offline?: boolean;
}) {
  const Icon = avatar.icon ? AVATAR_ICONS[avatar.icon] : undefined;
  return (
    <span
      className={`avatar ${offline ? 'is-offline' : ''}`}
      style={{ '--avatar-color': avatar.color, '--size': `${size}px` } as CSSProperties}
    >
      {Icon ? (
        <Icon size={size * 0.52} strokeWidth={2.2} aria-hidden />
      ) : (
        <span className="avatar__initial">{(name.trim()[0] ?? '?').toUpperCase()}</span>
      )}
      {host && (
        <span className="avatar__badge avatar__badge--host" aria-hidden>
          <Crown size={size * 0.24} strokeWidth={2.6} />
        </span>
      )}
      {offline && (
        <span className="avatar__badge avatar__badge--offline" aria-hidden>
          <WifiOff size={size * 0.22} strokeWidth={2.6} />
        </span>
      )}
    </span>
  );
}

export interface SlotPlayer {
  id: string;
  name: string;
  avatar: AvatarSpec;
  isHost?: boolean;
  connected?: boolean;
}

/** Jhamela-style row: players, then a "Join" slot, then empty seats. */
export function PlayerSlots({
  players,
  slots,
  me,
  onPlayerClick,
}: {
  players: SlotPlayer[];
  slots: number;
  me?: string;
  onPlayerClick?: (p: SlotPlayer) => void;
}) {
  const { t } = useI18n();
  const empty = Math.max(0, slots - players.length);
  return (
    <ul className="player-slots">
      <AnimatePresence initial={false}>
        {players.map((p) => {
          const clickable = !!onPlayerClick && !p.isHost;
          return (
            <motion.li
              key={p.id}
              layout
              className="player-slot"
              initial={{ scale: 0.3, opacity: 0, rotate: -20 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.3, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            >
              <button
                type="button"
                className="player-slot__btn"
                disabled={!clickable}
                onClick={() => clickable && onPlayerClick?.(p)}
                aria-label={p.name}
              >
                <Avatar avatar={p.avatar} name={p.name} host={p.isHost} offline={p.connected === false} />
                <span className="player-slot__name">
                  {p.name}
                  {p.id === me && <em>{t('common.you')}</em>}
                </span>
              </button>
            </motion.li>
          );
        })}
        {Array.from({ length: empty }, (_, i) => (
          <motion.li key={`empty-${i}`} layout className="player-slot player-slot--empty">
            <span className={`avatar avatar--empty ${i === 0 ? 'is-next' : ''}`}>
              {i > 0 && <UserPlus size={26} strokeWidth={2} aria-hidden />}
            </span>
            <span className="player-slot__name">{i === 0 ? t('room.join') : ''}</span>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
