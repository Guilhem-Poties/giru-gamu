import Peer, { type DataConnection } from 'peerjs';
import type { AvatarSpec } from '../games/types';
import { HEARTBEAT_MS, peerIdFor, peerOptions, type GuestMessage, type HostMessage, type RoomState } from './protocol';

export type GuestStatus =
  | 'connecting'
  | 'connected'
  | 'not-found'
  | 'full'
  | 'locked'
  | 'host-left'
  | 'kicked'
  | 'network'
  | 'timeout';

type Listener = () => void;
type GameListener = (data: unknown, from: string) => void;

const CONNECT_TIMEOUT_MS = 15000;

/** A player's side of a room: connects to the host by room code. */
export class RoomGuest {
  status: GuestStatus = 'connecting';
  room: RoomState | null = null;

  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private listeners = new Set<Listener>();
  private gameListeners = new Set<GameListener>();
  private heartbeat: number | undefined;
  private timeout: number | undefined;
  private closed = false;

  constructor(
    readonly code: string,
    private profile: { id: string; name: string; avatar: AvatarSpec },
  ) {}

  get me(): string {
    return this.profile.id;
  }

  async connect(): Promise<void> {
    this.closed = false;
    this.setStatus('connecting');
    this.timeout = window.setTimeout(() => this.fail('timeout'), CONNECT_TIMEOUT_MS);

    const options = await peerOptions();
    if (this.closed) return; // left while fetching relay credentials
    const peer = new Peer(options);
    this.peer = peer;

    peer.on('open', () => {
      const conn = peer.connect(peerIdFor(this.code), { reliable: true, serialization: 'json' });
      this.conn = conn;
      conn.on('open', () => this.send({ t: 'hello', ...this.profile }));
      conn.on('data', (raw) => this.onMessage(raw as HostMessage));
      conn.on('close', () => {
        if (this.status === 'connected') this.fail('host-left');
      });
      conn.on('error', () => this.fail('network'));
    });

    peer.on('error', (err) => {
      const type = (err as { type?: string }).type;
      if (type === 'peer-unavailable') this.fail('not-found');
      else if (type === 'disconnected' || type === 'network') {
        // Lost the signalling server only: the data channel may still be alive.
        if (this.status !== 'connected') this.fail('network');
      } else if (this.status !== 'connected') this.fail('network');
    });
  }

  private onMessage(msg: HostMessage): void {
    switch (msg.t) {
      case 'welcome':
        clearTimeout(this.timeout);
        this.room = msg.room;
        this.setStatus('connected');
        clearInterval(this.heartbeat);
        this.heartbeat = window.setInterval(() => this.send({ t: 'ping' }), HEARTBEAT_MS);
        break;
      case 'room':
        this.room = msg.room;
        this.emit();
        break;
      case 'reject':
        this.fail(msg.reason);
        break;
      case 'kicked':
        this.fail('kicked');
        break;
      case 'closed':
        this.fail('host-left');
        break;
      case 'game':
        this.gameListeners.forEach((fn) => fn(msg.data, msg.from));
        break;
      case 'pong':
        break;
    }
  }

  /** Leave on purpose: tell the host, then hang up. */
  leave(): void {
    if (this.conn?.open) this.send({ t: 'leave' });
    this.teardown();
  }

  sendGame(data: unknown): void {
    this.send({ t: 'game', data });
  }

  onGame(fn: GameListener): () => void {
    this.gameListeners.add(fn);
    return () => this.gameListeners.delete(fn);
  }

  subscribe = (fn: Listener): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  private send(msg: GuestMessage): void {
    if (this.conn?.open) this.conn.send(msg);
  }

  private fail(status: GuestStatus): void {
    if (this.closed) return;
    this.teardown();
    this.setStatus(status);
  }

  private teardown(): void {
    this.closed = true;
    clearTimeout(this.timeout);
    clearInterval(this.heartbeat);
    const peer = this.peer;
    setTimeout(() => peer?.destroy(), 200);
    this.peer = null;
    this.conn = null;
  }

  private setStatus(status: GuestStatus): void {
    this.status = status;
    this.emit();
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn());
  }
}
