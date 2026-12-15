import Peer, { type DataConnection } from 'peerjs';
import type { AvatarSpec, Category, OptionValues } from '../games/types';
import {
  HEARTBEAT_MS,
  MAX_ROOM_PLAYERS,
  STALE_AFTER_MS,
  makeRoomCode,
  peerIdFor,
  peerOptions,
  type GuestMessage,
  type HostMessage,
  type RoomState,
} from './protocol';

export type HostStatus = 'opening' | 'open' | 'reconnecting' | 'error';

type Listener = () => void;
type GameListener = (data: unknown, from: string) => void;

/**
 * The host's phone is the server. It owns the RoomState, accepts guests over
 * PeerJS data channels and broadcasts every change to everyone.
 */
export class RoomHost {
  status: HostStatus = 'opening';
  room: RoomState;

  private peer: Peer | null = null;
  private conns = new Map<string, DataConnection>();
  private lastSeen = new Map<string, number>();
  private listeners = new Set<Listener>();
  private gameListeners = new Set<GameListener>();
  private heartbeat: number | undefined;
  private attempts = 0;
  private destroyed = false;

  constructor(
    category: Category,
    private hostProfile: { id: string; name: string; avatar: AvatarSpec },
  ) {
    this.room = {
      code: makeRoomCode(),
      category,
      players: [{ ...hostProfile, isHost: true, connected: true }],
      gameId: null,
      options: {},
      phase: 'lobby',
      locked: false,
    };
  }

  /* ---------------------------------------------------------- lifecycle */

  async open(): Promise<void> {
    this.destroyed = false;
    this.setStatus('opening');
    const options = await peerOptions();
    if (this.destroyed) return;
    const peer = new Peer(peerIdFor(this.room.code), options);
    this.peer = peer;

    const stale = () => this.destroyed || this.peer !== peer;

    peer.on('open', () => {
      if (stale()) return;
      this.attempts = 0;
      this.setStatus('open');
    });
    peer.on('connection', (conn) => this.accept(conn));
    peer.on('disconnected', () => {
      // Lost the signalling server; existing data channels keep working.
      if (stale()) return;
      this.setStatus('reconnecting');
      setTimeout(() => !stale() && !peer.destroyed && peer.reconnect(), 1500);
    });
    peer.on('error', (err) => {
      if (stale()) return;
      const type = (err as { type?: string }).type;
      if (type === 'unavailable-id' && this.attempts++ < 6) {
        // Someone already has this code: roll a new one.
        this.peer = null;
        peer.destroy();
        this.room = { ...this.room, code: makeRoomCode() };
        this.open();
        return;
      }
      if (type === 'peer-unavailable' || type === 'webrtc') return; // one guest failed, not us
      if (this.status === 'reconnecting' || this.status === 'open') return;
      console.warn('[giru] host error', type, err);
      this.setStatus('error');
    });

    clearInterval(this.heartbeat);
    this.heartbeat = window.setInterval(() => this.checkStale(), HEARTBEAT_MS);
  }

  retry(): void {
    const old = this.peer;
    this.peer = null;
    old?.destroy();
    this.open();
  }

  destroy(): void {
    this.destroyed = true;
    clearInterval(this.heartbeat);
    this.broadcast({ t: 'closed' });
    // Give the goodbye a moment to leave before tearing down.
    const peer = this.peer;
    setTimeout(() => peer?.destroy(), 150);
    this.peer = null;
    this.conns.clear();
    this.listeners.clear();
    this.gameListeners.clear();
  }

  /* ---------------------------------------------------------- guests */

  private accept(conn: DataConnection): void {
    let playerId: string | null = null;

    conn.on('data', (raw) => {
      const msg = raw as GuestMessage;
      if (msg.t === 'hello') {
        playerId = this.onHello(conn, msg);
        return;
      }
      if (!playerId) return;
      this.lastSeen.set(playerId, Date.now());
      if (msg.t === 'ping') conn.send({ t: 'pong' } satisfies HostMessage);
      else if (msg.t === 'leave') this.removePlayer(playerId);
      else if (msg.t === 'game') this.gameListeners.forEach((fn) => fn(msg.data, playerId!));
    });

    conn.on('close', () => {
      if (playerId && this.conns.get(playerId) === conn) {
        this.conns.delete(playerId);
        this.markConnected(playerId, false);
      }
    });
  }

  private onHello(conn: DataConnection, msg: Extract<GuestMessage, { t: 'hello' }>): string | null {
    const existing = this.room.players.find((p) => p.id === msg.id && !p.isHost);
    if (!existing) {
      const reason = this.room.locked ? 'locked' : this.room.players.length >= MAX_ROOM_PLAYERS ? 'full' : null;
      if (reason) {
        conn.send({ t: 'reject', reason } satisfies HostMessage);
        setTimeout(() => conn.close(), 300);
        return null;
      }
    }

    // A reconnecting guest takes their seat back on the new connection.
    const old = this.conns.get(msg.id);
    if (old && old !== conn) old.close();
    this.conns.set(msg.id, conn);
    this.lastSeen.set(msg.id, Date.now());

    const player = {
      id: msg.id,
      name: msg.name.slice(0, 16) || '???',
      avatar: msg.avatar,
      isHost: false,
      connected: true,
    };
    const players = existing
      ? this.room.players.map((p) => (p.id === msg.id ? player : p))
      : [...this.room.players, player];

    this.room = { ...this.room, players };
    conn.send({ t: 'welcome', you: msg.id, room: this.room } satisfies HostMessage);
    this.publish();
    return msg.id;
  }

  private checkStale(): void {
    const now = Date.now();
    for (const p of this.room.players) {
      if (p.isHost || !p.connected) continue;
      if (now - (this.lastSeen.get(p.id) ?? 0) > STALE_AFTER_MS) this.markConnected(p.id, false);
    }
  }

  private markConnected(id: string, connected: boolean): void {
    if (!this.room.players.some((p) => p.id === id && p.connected !== connected)) return;
    this.update({ players: this.room.players.map((p) => (p.id === id ? { ...p, connected } : p)) });
  }

  removePlayer(id: string, kicked = false): void {
    const conn = this.conns.get(id);
    if (conn) {
      if (kicked) conn.send({ t: 'kicked' } satisfies HostMessage);
      setTimeout(() => conn.close(), 300);
      this.conns.delete(id);
    }
    this.update({ players: this.room.players.filter((p) => p.id !== id || p.isHost) });
  }

  /* ---------------------------------------------------------- room state */

  update(patch: Partial<RoomState>): void {
    this.room = { ...this.room, ...patch };
    this.publish();
  }

  selectGame(gameId: string | null, options: OptionValues): void {
    this.update({ gameId, options });
  }

  /* ---------------------------------------------------------- game channel */

  /** Sends game data to one guest, or to every guest. */
  sendGame(data: unknown, to?: string): void {
    const msg: HostMessage = { t: 'game', data, from: this.hostProfile.id };
    if (to) this.conns.get(to)?.send(msg);
    else this.broadcast(msg);
  }

  onGame(fn: GameListener): () => void {
    this.gameListeners.add(fn);
    return () => this.gameListeners.delete(fn);
  }

  /* ---------------------------------------------------------- plumbing */

  subscribe = (fn: Listener): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  private broadcast(msg: HostMessage): void {
    for (const conn of this.conns.values()) if (conn.open) conn.send(msg);
  }

  private publish(): void {
    this.broadcast({ t: 'room', room: this.room });
    this.emit();
  }

  private setStatus(status: HostStatus): void {
    this.status = status;
    this.emit();
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn());
  }
}
