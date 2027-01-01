import type { Lang } from '../types';

const en = {
  round: 'Round {n}/{total}',
  tricks: 'Tricks',
  hearts: 'Hearts',
  queens: 'Queens',
  jacks: 'Black Jacks',
  king: 'King of Hearts',
  reussite: 'Réussite',
  tricksCost: '−5 per trick',
  heartsCost: '−5 per heart',
  queensCost: '−10 per queen',
  jacksCost: '−20 per black jack',
  kingCost: '−40 for the king',
  reussiteCost: '+80 for 1st, +40 for 2nd',
  tricksRule: 'Take as few tricks as you can.',
  heartsRule: "Don't take any hearts. Nobody may lead a heart in the first two tricks.",
  queensRule: "Don't take any of the four queens.",
  jacksRule: "Don't take the jack of spades or the jack of clubs.",
  kingRule: "Don't take the king of hearts. Nobody may lead a heart in the first two tricks.",
  reussiteRule: 'Time to win points back! Get rid of your cards by building each suit up and down. An ace plays again.',
  trickBasics: 'Follow the suit if you can. The highest card of that suit takes the trick.',
  starts: '{name} starts',
  youStart: 'You start',
  go: "Let's go",
  waitHost: 'Waiting for {name}...',

  passTo: 'Pass the phone to',
  imReady: "I'm {name}",
  yourTurn: 'Your turn',
  turnOf: "{name}'s turn",
  you: 'You',
  cards: '{n} cards',
  card1: '1 card',
  out1: '1st out!',
  out2: '2nd out!',
  lastTrick: '{name} took this trick',
  youTookTrick: 'You took this trick',
  leadAny: 'Lead the next trick',
  noHeartLead: "You can't lead a heart yet",
  pickCard: 'Pick a card',
  play: 'Play {card}',
  autoPlay: 'Play for {name} (offline)',
  skipped: "Couldn't play: {names}",
  chooseRank: 'Which card opens every suit?',
  choosingRank: '{name} is choosing the opening card...',
  opening: 'Opens with {card}',
  announce: 'Announce {card}',
  yourCards: 'Your cards',
  spectating: "You're watching this game.",

  roundOver: '{name}: done!',
  thisRound: 'Round',
  total: 'Total',
  nextRound: 'Next round',
  seeResults: 'See who won',
  wins: '{name} wins!',
  tie: "It's a tie!",
  playAgain: 'Play again',
  backToLobby: 'Back to the lobby',
  quitConfirm: 'Quit this game?',
  quit: 'Quit',
  cancel: 'Cancel',
  connecting: 'Getting the game from the host...',

  suit_s: 'spades',
  suit_h: 'hearts',
  suit_c: 'clubs',
  suit_d: 'diamonds',
  cardName: '{rank} of {suit}',
};

type StringKey = keyof typeof en;

const fr: Record<StringKey, string> = {
  round: 'Manche {n}/{total}',
  tricks: 'Les plis',
  hearts: 'Les cœurs',
  queens: 'Les dames',
  jacks: 'Les valets noirs',
  king: 'Le roi de cœur',
  reussite: 'La réussite',
  tricksCost: '−5 par pli',
  heartsCost: '−5 par cœur',
  queensCost: '−10 par dame',
  jacksCost: '−20 par valet noir',
  kingCost: '−40 pour le roi',
  reussiteCost: '+80 au 1er, +40 au 2e',
  tricksRule: 'Ramasse le moins de plis possible.',
  heartsRule: 'Ne ramasse aucun cœur. Interdit d’entamer à cœur pendant les deux premiers plis.',
  queensRule: 'Ne ramasse aucune des quatre dames.',
  jacksRule: 'Ne ramasse ni le valet de pique, ni le valet de trèfle.',
  kingRule: 'Ne ramasse pas le roi de cœur. Interdit d’entamer à cœur pendant les deux premiers plis.',
  reussiteRule:
    'C’est le moment de se refaire ! Débarrasse-toi de tes cartes en complétant chaque couleur vers le haut et vers le bas. Un as fait rejouer.',
  trickBasics: 'Fournis la couleur demandée si tu peux. La plus forte carte de cette couleur ramasse le pli.',
  starts: '{name} commence',
  youStart: 'Tu commences',
  go: "C'est parti",
  waitHost: 'On attend {name}...',

  passTo: 'Passe le téléphone à',
  imReady: 'Je suis {name}',
  yourTurn: 'À toi de jouer',
  turnOf: 'Au tour de {name}',
  you: 'Toi',
  cards: '{n} cartes',
  card1: '1 carte',
  out1: '1er sorti !',
  out2: '2e sorti !',
  lastTrick: '{name} a ramassé ce pli',
  youTookTrick: 'Tu as ramassé ce pli',
  leadAny: 'Entame le pli suivant',
  noHeartLead: 'Pas encore le droit d’entamer à cœur',
  pickCard: 'Choisis une carte',
  play: 'Jouer {card}',
  autoPlay: 'Jouer pour {name} (hors ligne)',
  skipped: 'Ne pouvait pas jouer : {names}',
  chooseRank: 'Quelle carte ouvre chaque couleur ?',
  choosingRank: '{name} choisit la carte de départ...',
  opening: 'Départ : {card}',
  announce: 'Annoncer {card}',
  yourCards: 'Tes cartes',
  spectating: 'Tu regardes cette partie.',

  roundOver: '{name} : terminé !',
  thisRound: 'Manche',
  total: 'Total',
  nextRound: 'Manche suivante',
  seeResults: 'Voir qui a gagné',
  wins: '{name} gagne !',
  tie: 'Égalité !',
  playAgain: 'Rejouer',
  backToLobby: 'Retour au salon',
  quitConfirm: 'Quitter la partie ?',
  quit: 'Quitter',
  cancel: 'Annuler',
  connecting: "Récupération de la partie auprès de l'hôte...",

  suit_s: 'pique',
  suit_h: 'cœur',
  suit_c: 'trèfle',
  suit_d: 'carreau',
  cardName: '{rank} de {suit}',
};

const dict: Record<Lang, Record<StringKey, string>> = { en, fr };

export type Tr = (key: StringKey, vars?: Record<string, string | number>) => string;

export function makeTr(lang: Lang): Tr {
  return (key, vars) => {
    let s = dict[lang][key] ?? en[key];
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}

/** What's printed in the card's corner: J Q K A, or V D R A on French cards. */
const SHORT: Record<Lang, Record<number, string>> = {
  en: { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' },
  fr: { 11: 'V', 12: 'D', 13: 'R', 14: 'A' },
};
const LONG: Record<Lang, Record<number, string>> = {
  en: { 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' },
  fr: { 11: 'Valet', 12: 'Dame', 13: 'Roi', 14: 'As' },
};

export const shortRank = (rank: number, lang: Lang): string => SHORT[lang][rank] ?? String(rank);
export const longRank = (rank: number, lang: Lang): string => LONG[lang][rank] ?? String(rank);
