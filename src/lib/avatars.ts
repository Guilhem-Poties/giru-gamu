import {
  Bird, Cat, Cherry, Dog, Fish, Ghost, Pizza, Rabbit, Rocket, Snail, Squirrel, Turtle,
  type LucideIcon,
} from 'lucide-react';
import { palette } from './palette';
import type { AvatarSpec } from '../games/types';

export const AVATAR_ICONS: Record<string, LucideIcon> = {
  cat: Cat,
  dog: Dog,
  bird: Bird,
  fish: Fish,
  rabbit: Rabbit,
  squirrel: Squirrel,
  turtle: Turtle,
  snail: Snail,
  ghost: Ghost,
  rocket: Rocket,
  pizza: Pizza,
  cherry: Cherry,
};

export const AVATAR_COLORS = [
  palette.red,
  palette.orange,
  palette.yellow,
  palette.green,
  palette.blue,
  palette.periwinkle,
  palette.purple,
  palette.pink,
];

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

export function randomAvatar(): Required<AvatarSpec> {
  return { icon: pick(Object.keys(AVATAR_ICONS)), color: pick(AVATAR_COLORS) };
}

/** Local (one-phone) players get a color by seat, so neighbours never match. */
export function seatColor(index: number): string {
  return AVATAR_COLORS[(index * 3) % AVATAR_COLORS.length];
}
