/**
 * PLACEHOLDER GAME CATALOG
 * ------------------------
 * Every game in the vault is listed here, all marked "coming soon".
 * This is the only file to edit to rename, add or remove placeholder games.
 *
 * When a real game is built, give it its own folder (see src/games/README.md)
 * and register it in registry.ts — it then replaces the placeholder with the
 * same `id` automatically.
 */
import {
  Anchor,
  Brain,
  Dice5,
  Drama,
  Flame,
  Grid3x3,
  Hexagon,
  LayoutGrid,
  MessageCircleQuestion,
  Music,
  Shuffle,
  VenetianMask,
} from 'lucide-react';
import { palette } from '../lib/palette';
import type { ChoiceOption, GameDefinition } from './types';

/* Reusable option presets ------------------------------------------------- */

const difficulty = (def = 'medium'): ChoiceOption => ({
  type: 'choice',
  key: 'difficulty',
  label: { en: 'Difficulty', fr: 'Difficulté' },
  default: def,
  display: 'bubbles',
  choices: [
    { value: 'easy', label: { en: 'Easy', fr: 'Facile' }, color: palette.blue },
    { value: 'medium', label: { en: 'Medium', fr: 'Moyen' }, color: palette.yellow },
    { value: 'hard', label: { en: 'Hard', fr: 'Difficile' }, color: palette.purple },
  ],
});

const seconds = (key: string, label: GameDefinition['name'], values: number[], def: number): ChoiceOption => ({
  type: 'choice',
  key,
  label,
  default: String(def),
  choices: values.map((v) => ({ value: String(v), label: { en: `${v}s`, fr: `${v} s` } })),
});

/* The catalog ------------------------------------------------------------- */

export const placeholderGames: GameDefinition[] = [
  /* ---------------------------------------------------------------- PARTY */
  {
    id: 'fib-factory',
    category: 'party',
    name: { en: 'Fib Factory', fr: "L'Usine à Bobards" },
    pitch: {
      en: 'Invent fake answers to weird trivia. Fool your friends, spot the truth.',
      fr: 'Invente de fausses réponses à des questions bizarres. Piège tes amis, trouve la vérité.',
    },
    players: { min: 3, max: 8 },
    modes: ['room'],
    icon: MessageCircleQuestion,
    color: palette.orange,
    status: 'coming-soon',
    options: [
      { type: 'number', key: 'rounds', label: { en: 'Rounds', fr: 'Manches' }, default: 5, min: 3, max: 10 },
      seconds('answerTime', { en: 'Time to answer', fr: 'Temps pour répondre' }, [30, 60, 90], 60),
      {
        type: 'toggle',
        key: 'familyFriendly',
        label: { en: 'Family friendly', fr: 'Tout public' },
        hint: { en: 'No naughty questions.', fr: 'Pas de questions coquines.' },
        default: true,
      },
    ],
  },
  {
    id: 'mime-time',
    category: 'party',
    name: { en: 'Mime Time', fr: "C'est du Mime" },
    pitch: {
      en: 'Act it out, no words allowed. Two teams, one timer, total chaos.',
      fr: 'Mime sans un mot. Deux équipes, un chrono, le chaos total.',
    },
    players: { min: 4, max: 16 },
    modes: ['local', 'room'],
    icon: Drama,
    color: palette.pink,
    status: 'coming-soon',
    options: [
      difficulty(),
      seconds('roundTime', { en: 'Round timer', fr: 'Chrono par manche' }, [30, 60, 90], 60),
      { type: 'number', key: 'teams', label: { en: 'Teams', fr: 'Équipes' }, default: 2, min: 2, max: 4 },
    ],
  },
  {
    id: 'sus-word',
    category: 'party',
    name: { en: 'Sus Word', fr: 'Le Mot Louche' },
    pitch: {
      en: 'Everyone gets the secret word... except the impostor. Talk, bluff, vote.',
      fr: "Tout le monde a le mot secret... sauf l'imposteur. Parlez, bluffez, votez.",
    },
    players: { min: 4, max: 12 },
    modes: ['local', 'room'],
    icon: VenetianMask,
    color: palette.purple,
    status: 'coming-soon',
    options: [
      { type: 'number', key: 'impostors', label: { en: 'Impostors', fr: 'Imposteurs' }, default: 1, min: 1, max: 3 },
      {
        type: 'choice',
        key: 'discussion',
        label: { en: 'Discussion', fr: 'Discussion' },
        default: '2',
        choices: [1, 2, 3].map((m) => ({ value: String(m), label: { en: `${m} min`, fr: `${m} min` } })),
      },
      {
        type: 'choice',
        key: 'theme',
        label: { en: 'Word theme', fr: 'Thème des mots' },
        default: 'mixed',
        choices: [
          { value: 'mixed', label: { en: 'Mixed', fr: 'Mélange' } },
          { value: 'food', label: { en: 'Food', fr: 'Bouffe' } },
          { value: 'movies', label: { en: 'Movies', fr: 'Films' } },
          { value: 'places', label: { en: 'Places', fr: 'Lieux' } },
        ],
      },
    ],
  },
  {
    id: 'hot-seat',
    category: 'party',
    name: { en: 'Hot Seat', fr: 'La Sellette' },
    pitch: {
      en: 'One player in the hot seat, everyone else asks. Answer honestly... or take the dare.',
      fr: 'Un joueur sur la sellette, les autres questionnent. Réponds franchement... ou relève le défi.',
    },
    players: { min: 3, max: 10 },
    modes: ['local'],
    icon: Flame,
    color: palette.red,
    status: 'coming-soon',
    options: [
      {
        type: 'choice',
        key: 'spice',
        label: { en: 'Spice level', fr: 'Niveau de piment' },
        default: 'spicy',
        display: 'bubbles',
        choices: [
          { value: 'mild', label: { en: 'Mild', fr: 'Doux' }, color: palette.blue },
          { value: 'spicy', label: { en: 'Spicy', fr: 'Épicé' }, color: palette.yellow },
          { value: 'extra', label: { en: 'Extra', fr: 'Extra' }, color: palette.purple },
        ],
      },
      { type: 'number', key: 'rounds', label: { en: 'Rounds', fr: 'Manches' }, default: 6, min: 3, max: 15 },
      { type: 'toggle', key: 'skips', label: { en: 'Allow skips', fr: 'Joker autorisé' }, default: true },
    ],
  },

  /* ---------------------------------------------------------------- BOARD */
  {
    id: 'tile-rush',
    category: 'board',
    name: { en: 'Tile Rush', fr: 'Rush de Tuiles' },
    pitch: {
      en: 'Race to claim the board, one tile at a time. Block, steal, connect.',
      fr: 'Conquiers le plateau tuile par tuile. Bloque, vole, relie.',
    },
    players: { min: 2, max: 4 },
    modes: ['local', 'room'],
    icon: LayoutGrid,
    color: palette.green,
    status: 'coming-soon',
    options: [
      {
        type: 'choice',
        key: 'board',
        label: { en: 'Board size', fr: 'Taille du plateau' },
        default: '8',
        choices: [6, 8, 10].map((n) => ({ value: String(n), label: { en: `${n}×${n}`, fr: `${n}×${n}` } })),
      },
      {
        type: 'choice',
        key: 'turnTimer',
        label: { en: 'Turn timer', fr: 'Chrono par tour' },
        default: 'off',
        choices: [
          { value: 'off', label: { en: 'Off', fr: 'Aucun' } },
          { value: '15', label: { en: '15s', fr: '15 s' } },
          { value: '30', label: { en: '30s', fr: '30 s' } },
        ],
      },
    ],
  },
  {
    id: 'dice-heist',
    category: 'board',
    name: { en: 'Dice Heist', fr: 'Le Casse aux Dés' },
    pitch: {
      en: 'Push your luck to crack the vault. Bank your loot before the alarm goes off.',
      fr: "Tente ta chance pour ouvrir le coffre. Mets ton butin à l'abri avant l'alarme.",
    },
    players: { min: 2, max: 6 },
    modes: ['local', 'room'],
    icon: Dice5,
    color: palette.yellow,
    status: 'coming-soon',
    options: [
      {
        type: 'choice',
        key: 'target',
        label: { en: 'Score to win', fr: 'Score à atteindre' },
        default: '100',
        choices: [50, 100, 150].map((n) => ({ value: String(n), label: { en: String(n), fr: String(n) } })),
      },
      { type: 'number', key: 'dice', label: { en: 'Dice', fr: 'Dés' }, default: 6, min: 4, max: 8 },
    ],
  },
  {
    id: 'hex-link',
    category: 'board',
    name: { en: 'Hex Link', fr: 'Hexa Lien' },
    pitch: {
      en: 'Draw an unbroken path across the hex board before your rival cuts you off.',
      fr: 'Trace un chemin continu sur le plateau hexagonal avant que ton rival ne te coupe.',
    },
    players: { min: 2, max: 2 },
    modes: ['local', 'room'],
    icon: Hexagon,
    color: palette.blue,
    status: 'coming-soon',
    options: [
      {
        type: 'choice',
        key: 'board',
        label: { en: 'Board size', fr: 'Taille du plateau' },
        default: '9',
        choices: [7, 9, 11].map((n) => ({ value: String(n), label: { en: `${n}×${n}`, fr: `${n}×${n}` } })),
      },
      {
        type: 'toggle',
        key: 'swap',
        label: { en: 'Swap rule', fr: 'Règle du vol' },
        hint: { en: 'Player two may steal the first move.', fr: 'Le second joueur peut voler le premier coup.' },
        default: true,
      },
    ],
  },
  {
    id: 'fog-fleet',
    category: 'board',
    name: { en: 'Fog Fleet', fr: 'Flotte Fantôme' },
    pitch: {
      en: "Hide your fleet in the fog, then hunt down your rival's ships.",
      fr: 'Cache ta flotte dans le brouillard, puis traque les navires adverses.',
    },
    players: { min: 2, max: 2 },
    modes: ['room'],
    icon: Anchor,
    color: palette.periwinkle,
    status: 'coming-soon',
    options: [
      {
        type: 'choice',
        key: 'grid',
        label: { en: 'Sea size', fr: 'Taille de la mer' },
        default: '10',
        choices: [8, 10].map((n) => ({ value: String(n), label: { en: `${n}×${n}`, fr: `${n}×${n}` } })),
      },
      {
        type: 'toggle',
        key: 'salvo',
        label: { en: 'Salvo mode', fr: 'Mode salve' },
        hint: { en: 'One shot per ship still afloat.', fr: 'Un tir par navire encore à flot.' },
        default: false,
      },
    ],
  },

  /* ----------------------------------------------------------------- SOLO */
  {
    id: 'tap-tempo',
    category: 'solo',
    name: { en: 'Tap Tempo', fr: 'Tap Tempo' },
    pitch: {
      en: 'Keep the beat. Tap in time while the rhythm speeds up.',
      fr: 'Garde le rythme. Tape en mesure pendant que ça accélère.',
    },
    players: { min: 1, max: 1 },
    modes: ['solo'],
    icon: Music,
    color: palette.pink,
    status: 'coming-soon',
    options: [
      difficulty(),
      {
        type: 'choice',
        key: 'length',
        label: { en: 'Length', fr: 'Durée' },
        default: '2',
        choices: [1, 2, 3].map((m) => ({ value: String(m), label: { en: `${m} min`, fr: `${m} min` } })),
      },
    ],
  },
  {
    id: 'slidey',
    category: 'solo',
    name: { en: 'Slidey', fr: 'Glissade' },
    pitch: {
      en: 'Slide the tiles back in order in as few moves as you can.',
      fr: 'Remets les tuiles dans l’ordre en un minimum de coups.',
    },
    players: { min: 1, max: 1 },
    modes: ['solo'],
    icon: Grid3x3,
    color: palette.green,
    status: 'coming-soon',
    options: [
      {
        type: 'choice',
        key: 'grid',
        label: { en: 'Grid', fr: 'Grille' },
        default: '4',
        choices: [3, 4, 5].map((n) => ({ value: String(n), label: { en: `${n}×${n}`, fr: `${n}×${n}` } })),
      },
      { type: 'toggle', key: 'timer', label: { en: 'Show timer', fr: 'Afficher le chrono' }, default: true },
    ],
  },
  {
    id: 'word-ladder',
    category: 'solo',
    name: { en: 'Word Ladder', fr: "L'Échelle de Mots" },
    pitch: {
      en: 'Turn one word into another, changing a single letter per step.',
      fr: 'Transforme un mot en un autre, une lettre à la fois.',
    },
    players: { min: 1, max: 1 },
    modes: ['solo'],
    icon: Shuffle,
    color: palette.orange,
    status: 'coming-soon',
    options: [
      {
        type: 'choice',
        key: 'letters',
        label: { en: 'Word length', fr: 'Longueur des mots' },
        default: '4',
        choices: [3, 4, 5].map((n) => ({ value: String(n), label: { en: `${n} letters`, fr: `${n} lettres` } })),
      },
      { type: 'toggle', key: 'hints', label: { en: 'Hints', fr: 'Indices' }, default: true },
    ],
  },
  {
    id: 'brain-snack',
    category: 'solo',
    name: { en: 'Brain Snack', fr: 'Grignote-Neurones' },
    pitch: {
      en: 'A fresh little logic puzzle every day. Five minutes, zero pressure.',
      fr: 'Un petit casse-tête logique chaque jour. Cinq minutes, zéro pression.',
    },
    players: { min: 1, max: 1 },
    modes: ['solo'],
    icon: Brain,
    color: palette.yellow,
    status: 'coming-soon',
    options: [difficulty('easy')],
  },
];
