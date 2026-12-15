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

/* ------------------------------------------------------------------------- */
/* TURN relay (Metered, optional)                                             */
/* ------------------------------------------------------------------------- */

const STUN: RTCIceServer = { urls: 'stun:stun.l.google.com:19302' };
let iceServersPromise: Promise<RTCIceServer[] | null> | null = null;

/**
 * Fetches TURN relay credentials from Metered when VITE_METERED_APP and
 * VITE_METERED_API_KEY are set (see .env.example). Used only when two phones
 * can't connect directly (common on 4G/5G). Fetched once per visit; if it is
 * not configured or doesn't answer within 4 s, we return null and PeerJS keeps
 * its default servers, exactly like before.
 */
export function loadIceServers(): Promise<RTCIceServer[] | null> {
  if (iceServersPromise) return iceServersPromise;
  const app = import.meta.env.VITE_METERED_APP?.trim();
  const key = import.meta.env.VITE_METERED_API_KEY?.trim();
  if (!app || !key) return (iceServersPromise = Promise.resolve(null));

  const url = `https://${app}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(key)}`;
  iceServersPromise = fetch(url, { signal: AbortSignal.timeout(4000) })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
    .then((servers: unknown) => {
      if (!Array.isArray(servers) || servers.length === 0) throw new Error('empty response');
      return servers as RTCIceServer[];
    })
    .catch((err) => {
      console.warn('[giru] TURN relay unavailable, using default servers:', err);
      iceServersPromise = null; // try again next time a room opens
      return null;
    });
  return iceServersPromise;
}

/** PeerJS options: optional self-hosted signalling server + optional TURN relay. */
export async function peerOptions(): Promise<PeerOptions> {
  const env = import.meta.env;
  const opts: PeerOptions = { debug: env.DEV ? 1 : 0 };
  const ice = await loadIceServers();
  if (ice) opts.config = { iceServers: [STUN, ...ice] };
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
