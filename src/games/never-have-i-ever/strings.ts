import type { Lang } from '../types';

const en = {
  never: 'Never have I ever...',
  card: 'Card {n}/{total}',
  mild: 'Mild',
  spicy: 'Spicy',
  extra: 'Extra 18+',
  you: 'You',
  cancel: 'Cancel',
  quit: 'End the game',
  quitConfirm: 'End the game and go back to the lobby?',

  iHave: 'I have',
  neverDid: 'Never',
  answered: '{n}/{total} answered',
  answerSent: 'Answer sent. You can still change it.',
  revealNow: 'Reveal now',
  skip: 'Skip this card',
  outOfFingers: "You're out of fingers. Enjoy the confessions!",
  waitHost: 'Waiting for {name}...',
  localTap: 'Tap everyone who has done it.',
  reveal: 'Reveal',
  revealNobody: 'Reveal: nobody has',

  have: 'Guilty!',
  haveSub: 'One finger down for each of them.',
  nobody: 'Nobody has!',
  nobodySub: 'A table of saints. Or liars.',
  knockedOut: 'Out of fingers: {names}',
  nextCard: 'Next card',
  seeResults: 'See who won',

  winner: '{name} wins!',
  winners: "It's a tie!",
  winnersSub: '{names} kept the most fingers.',
  winnerSub: 'The most innocent one at this table. Allegedly.',
  fingersLeft: '{n} left',
  playAgain: 'Play again',
  backToLobby: 'Back to lobby',
  waitGame: 'Getting the game from the host...',
};

export type StringKey = keyof typeof en;

const fr: Record<StringKey, string> = {
  never: "Je n'ai jamais...",
  card: 'Carte {n}/{total}',
  mild: 'Doux',
  spicy: 'Épicé',
  extra: 'Extra 18+',
  you: 'Toi',
  cancel: 'Annuler',
  quit: 'Arrêter la partie',
  quitConfirm: 'Arrêter la partie et revenir au salon ?',

  iHave: "Moi si",
  neverDid: 'Jamais',
  answered: '{n}/{total} ont répondu',
  answerSent: 'Réponse envoyée. Tu peux encore changer.',
  revealNow: 'Révéler maintenant',
  skip: 'Passer cette carte',
  outOfFingers: "Plus de doigts pour toi. Profite des aveux !",
  waitHost: 'On attend {name}...',
  localTap: "Touchez tous ceux qui l'ont déjà fait.",
  reveal: 'Révéler',
  revealNobody: 'Révéler : personne',

  have: 'Coupables !',
  haveSub: 'Un doigt en moins pour chacun.',
  nobody: 'Personne !',
  nobodySub: 'Une table de saints. Ou de menteurs.',
  knockedOut: 'Plus de doigts : {names}',
  nextCard: 'Carte suivante',
  seeResults: 'Voir qui a gagné',

  winner: '{name} gagne !',
  winners: 'Égalité !',
  winnersSub: '{names} ont gardé le plus de doigts.',
  winnerSub: 'La personne la plus innocente de la table. Paraît-il.',
  fingersLeft: '{n} restants',
  playAgain: 'Rejouer',
  backToLobby: 'Retour au salon',
  waitGame: "Récupération de la partie auprès de l'hôte...",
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

/** "Alice, Bob and Chloé" / "Alice, Bob et Chloé". */
export function joinNames(names: string[], lang: Lang): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} ${lang === 'fr' ? 'et' : 'and'} ${names[names.length - 1]}`;
}
