import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';

/* ------------------------------------------------------------------------- */
/* Shared vocabulary                                                          */
/* ------------------------------------------------------------------------- */

export type Lang = 'en' | 'fr';

/** Any text a game shows in the menus, in every supported language. */
export type Localized = Record<Lang, string>;

export type Category = 'party' | 'board' | 'solo';

/**
 * How a game is being played:
 * - `room`  each player on their own phone, connected to the host over WebRTC
 * - `local` everyone around a single phone
 * - `solo`  one player
 */
export type PlayMode = 'room' | 'local' | 'solo';

/* ------------------------------------------------------------------------- */
/* Options schema                                                             */
/* ------------------------------------------------------------------------- */

export interface ChoiceOption {
  type: 'choice';
  key: string;
  label: Localized;
  default: string;
  choices: { value: string; label: Localized; color?: string }[];
  /** `segmented` (default) is a pill switch; `bubbles` is the big round picker used for difficulty. */
  display?: 'segmented' | 'bubbles';
}

export interface NumberOption {
  type: 'number';
  key: string;
  label: Localized;
  default: number;
  min: number;
  max: number;
  step?: number;
}

export interface ToggleOption {
  type: 'toggle';
  key: string;
  label: Localized;
  default: boolean;
  hint?: Localized;
}

export type OptionSpec = ChoiceOption | NumberOption | ToggleOption;

export type OptionValue = string | number | boolean;
export type OptionValues = Record<string, OptionValue>;

/* ------------------------------------------------------------------------- */
/* Runtime contract between the vault and a game                              */
/* ------------------------------------------------------------------------- */

export interface AvatarSpec {
  /** Key into AVATAR_ICONS (room mode) — local players have no icon and show their initial. */
  icon?: string;
  color: string;
}

export interface GamePlayer {
  id: string;
  name: string;
  avatar: AvatarSpec;
  isHost?: boolean;
}

/**
 * Message pipe for room games. On the host, `send` broadcasts to every guest;
 * on a guest, `send` goes to the host. `from` is the sender's player id.
 */
export interface GameChannel {
  send(data: unknown, to?: string): void;
  onMessage(handler: (data: unknown, from: string) => void): () => void;
}

export interface GameProps {
  game: GameDefinition;
  mode: PlayMode;
  lang: Lang;
  players: GamePlayer[];
  options: OptionValues;
  /** True on the host's phone in room mode, and always true in local/solo mode. */
  isHost: boolean;
  /** The id of the player holding this device (room mode only). */
  me?: string;
  /** Only present in room mode. */
  channel?: GameChannel;
  /** Back to the lobby. Only the host (or the single phone) can call it. */
  onExit: () => void;
}

/* ------------------------------------------------------------------------- */
/* A game module                                                              */
/* ------------------------------------------------------------------------- */

export interface GameDefinition {
  /** Stable, URL-safe id. Also used on the wire between phones. */
  id: string;
  category: Category;
  name: Localized;
  pitch: Localized;
  players: { min: number; max: number };
  /** Which play modes the game supports. Solo games use `['solo']`. */
  modes: PlayMode[];
  icon: LucideIcon;
  /** Accent for the game's icon tile. */
  color: string;
  status: 'coming-soon' | 'ready';
  options: OptionSpec[];
  /** The game itself. Leave undefined while the game is a placeholder. */
  component?: ComponentType<GameProps>;
}
