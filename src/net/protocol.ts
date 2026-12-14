import type { PeerOptions } from 'peerjs';
import type { AvatarSpec, Category, OptionValues } from '../games/types';

/** Every room peer id is `PEER_PREFIX + code`, so a code is all a guest needs. */
export const PEER_PREFIX = 'giru-gamu-v1-';

/** No I/O/0/1 so codes read well off a TV and type well on a phone. */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const CODE_LENGTH = 4;
export const MAX_ROOM_PLAYERS = 16;

export const HEARTBEAT_MS = 4000;
export const STALE_AFTER_MS = 13000;

export function makeRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
}

export function normalizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, CODE_LENGTH);
}

export function peerIdFor(code: string): string {
  return PEER_PREFIX + code.toLowerCase();
}

/** Optional self-hosted PeerJS server, configured at build time (see .env.example). */
export function peerOptions(): PeerOptions {
  const env = import.meta.env;
  const opts: PeerOptions = { debug: env.DEV ? 1 : 0 };
  if (env.VITE_PEER_HOST) {
    opts.host = env.VITE_PEER_HOST;
    if (env.VITE_PEER_PORT) opts.port = Number(env.VITE_PEER_PORT);
    if (env.VITE_PEER_PATH) opts.path = env.VITE_PEER_PATH;
    opts.secure = env.VITE_PEER_SECURE ? env.VITE_PEER_SECURE === 'true' : location.protocol === 'https:';
  }
  return opts;
}

/* ------------------------------------------------------------------------- */
/* Shared room state (the host owns it, guests get a copy)                    */
/* ------------------------------------------------------------------------- */

export interface RoomPlayer {
  id: string;
  name: string;
  avatar: AvatarSpec;
  isHost: boolean;
  connected: boolean;
}

export interface RoomState {
  code: string;
  category: Category;
  players: RoomPlayer[];
  gameId: string | null;
  options: OptionValues;
  phase: 'lobby' | 'playing';
  locked: boolean;
}

export type RejectReason = 'full' | 'locked';

/* ------------------------------------------------------------------------- */
/* Messages                                                                   */
/* ------------------------------------------------------------------------- */

export type GuestMessage =
  | { t: 'hello'; id: string; name: string; avatar: AvatarSpec }
  | { t: 'ping' }
  | { t: 'leave' }
  | { t: 'game'; data: unknown };

export type HostMessage =
  | { t: 'welcome'; you: string; room: RoomState }
  | { t: 'room'; room: RoomState }
  | { t: 'reject'; reason: RejectReason }
  | { t: 'kicked' }
  | { t: 'closed' }
  | { t: 'pong' }
  | { t: 'game'; data: unknown; from: string };
