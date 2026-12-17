import type { Localized } from '../types';

/**
 * "Never have I ever..." statements, by spice level. Each one finishes the
 * sentence in both languages: "Never have I ever {en}" / "Je n'ai jamais {fr}".
 * French uses verbs that take "avoir", so they all fit "Je n'ai jamais...".
 */
export type Spice = 'mild' | 'spicy' | 'extra';
export const SPICES: Spice[] = ['mild', 'spicy', 'extra'];

type Line = [en: string, fr: string];

const MILD: Line[] = [
  ['lied about my age', 'menti sur mon âge'],
  ['fallen asleep in class or at work', 'dormi en cours ou au travail'],
  ['sung in the shower', 'chanté sous la douche'],
  ['broken a bone', 'eu une fracture'],
  ['eaten food that fell on the floor', 'mangé quelque chose tombé par terre'],
  ['pretended to be sick to skip school', "fait semblant d'être malade pour sécher l'école"],
  ['been on TV', 'fait une apparition à la télé'],
  ['cried at a cartoon', 'pleuré devant un dessin animé'],
  ["forgotten a friend's birthday", "oublié l'anniversaire d'un ami"],
  ['talked to myself out loud in public', 'parlé à voix haute sans personne à qui parler, en public'],
  ['walked into a glass door', 'foncé dans une porte vitrée'],
  ['sent a message to the wrong person', 'envoyé un message à la mauvaise personne'],
  ['lost my phone for a whole day', 'perdu mon téléphone toute une journée'],
  ["waved back at someone who wasn't waving at me", "répondu à un signe de la main qui ne m'était pas destiné"],
  ['been stuck in an elevator', "vécu une panne d'ascenseur de l'intérieur"],
  ['eaten a whole pizza by myself', 'mangé une pizza entière en solo'],
  ['laughed so hard I cried', 'ri aux larmes'],
  ['stayed up all night', 'passé une nuit blanche'],
  ['re-gifted a present', "offert un cadeau qu'on m'avait offert"],
  ["pretended to know a song's lyrics", "fait semblant de connaître les paroles d'une chanson"],
  ['watched a whole season in one day', 'regardé une saison entière en une journée'],
  ['tripped in front of a crowd', 'trébuché devant plein de monde'],
  ['cheated at a board game', 'triché à un jeu de société'],
  ['googled myself', 'tapé mon propre nom sur Google'],
  ['broken something and hidden it', 'cassé quelque chose et caché les morceaux'],
  ['gotten lost in my own city', 'perdu mon chemin dans ma propre ville'],
  ['dyed my hair a crazy color', 'teint mes cheveux dans une couleur folle'],
  ['eaten breakfast for dinner', 'mangé un petit-déj au dîner'],
  ['ridden a horse', 'fait du cheval'],
  ["read someone else's diary", "lu le journal intime de quelqu'un"],
  ["used someone else's toothbrush", "utilisé la brosse à dents de quelqu'un d'autre"],
  ['fallen off a bike', 'fait une chute à vélo'],
  ['pressed every button in an elevator', "appuyé sur tous les boutons d'un ascenseur"],
  ['watched a horror movie alone at night', "regardé un film d'horreur en solo, la nuit"],
  ['called a teacher "mom" or "dad"', 'appelé un prof « maman » ou « papa »'],
  ['pretended to be on the phone to avoid someone', "fait semblant d'être au téléphone pour éviter quelqu'un"],
];

const SPICY: Line[] = [
  ['kissed someone on a first date', "embrassé quelqu'un au premier rendez-vous"],
  ['stalked an ex on social media', 'stalké un ex sur les réseaux'],
  ['sent a text I regretted the next morning', 'envoyé un message regretté le lendemain matin'],
  ['been dumped by text', 'reçu une rupture par SMS'],
  ['ghosted someone', "ghosté quelqu'un"],
  ['lied to get out of a date', 'menti pour annuler un rendez-vous'],
  ["had a crush on a friend's partner", "craqué pour le ou la partenaire d'un ami"],
  ['kissed someone in this room', "embrassé quelqu'un dans cette pièce"],
  ['used a dating app', 'utilisé une appli de rencontre'],
  ['texted an ex after one drink too many', 'écrit à un ex après un verre de trop'],
  ['woken up not knowing where I was', 'ouvert les yeux sans savoir où je dormais'],
  ['snuck out at night', 'fait le mur'],
  ['lied during this game', 'menti pendant cette partie'],
  ['had a crush on a teacher', 'eu un crush sur un prof'],
  ['pretended to be someone else online', "fait semblant d'être quelqu'un d'autre en ligne"],
  ["read my partner's messages", 'lu les messages de mon ou ma partenaire'],
  ['said "I love you" without meaning it', 'dit « je t’aime » sans le penser'],
  ['flirted to get something for free', 'dragué pour avoir quelque chose gratuitement'],
  ["gone through someone's phone", "fouillé le téléphone de quelqu'un"],
  ['kissed more than one person in the same night', 'embrassé plusieurs personnes la même nuit'],
  ['had a one-night stand', "eu un coup d'un soir"],
  ['been on a blind date', "eu un rendez-vous à l'aveugle"],
  ['thrown up at a party', 'vomi en soirée'],
  ["forgotten someone's name right after kissing them", "oublié le prénom de quelqu'un juste après l'avoir embrassé"],
  ['danced on a table', 'dansé sur une table'],
  ['been kicked out of a bar or club', "été viré d'un bar ou d'une boîte"],
  ["slid into someone's DMs", "dragué quelqu'un en DM"],
  ['dated two people at the same time', 'fréquenté deux personnes en même temps'],
  ['skipped work because of a hangover', "séché le travail à cause d'une gueule de bois"],
  ['lied about how many exes I have', "menti sur mon nombre d'ex"],
  ['gotten back together with an ex', 'remis le couvert avec un ex'],
  ['had a crush on someone here', "eu un crush sur quelqu'un ici"],
  ["done the walk of shame in last night's clothes", 'fait le walk of shame avec les habits de la veille'],
  ['sent a flirty message to the wrong person', 'envoyé un message de drague à la mauvaise personne'],
  ['made the first move', 'fait le premier pas'],
];

const EXTRA: Line[] = [
  ['gone skinny-dipping', 'nagé sans maillot'],
  ['sent a nude', 'envoyé un nude'],
  ['had a friend with benefits', 'eu un sex friend'],
  ['done it in a car', "fait l'amour dans une voiture"],
  ['done it outdoors', "fait l'amour en plein air"],
  ['been caught in the act', 'été surpris en pleine action'],
  ['had a threesome', 'fait un plan à trois'],
  ['role-played in the bedroom', 'fait un jeu de rôle au lit'],
  ['used handcuffs', 'utilisé des menottes'],
  ['faked it', 'simulé'],
  ['hooked up with a coworker', 'couché avec un ou une collègue'],
  ["hooked up with an ex's friend", "couché avec un ami d'un ex"],
  ['joined the mile-high club', "fait l'amour dans un avion"],
  ['slept with someone on the first date', 'couché le premier soir'],
  ['fooled around in a public restroom', 'fricoté dans des toilettes publiques'],
  ['bought a sex toy', 'acheté un sextoy'],
  ["had a crush on a friend's parent", "craqué pour le parent d'un ami"],
  ['said the wrong name in bed', 'dit le mauvais prénom au lit'],
  ['sexted at work', 'sexté au travail'],
  ['done a striptease', 'fait un strip-tease'],
  ['made out in a movie theater', 'fricoté au cinéma'],
  ["hooked up with someone whose name I didn't know", "couché avec quelqu'un sans connaître son prénom"],
  ['had a sexy dream about someone in this room', "fait un rêve érotique sur quelqu'un ici"],
  ['been tied up', 'été attaché au lit'],
  ['hooked up at a wedding', 'conclu à un mariage'],
  ['lied about my body count', 'menti sur mon nombre de partenaires'],
  ['kissed someone of the same sex', "embrassé quelqu'un du même sexe"],
  ['had a secret relationship', 'eu une relation secrète'],
  ['hooked up with someone in this room', "couché avec quelqu'un dans cette pièce"],
  ['filmed an intimate moment', 'filmé un moment intime'],
  ["done it at my parents' place", "fait l'amour chez mes parents"],
  ['walked in on someone', "surpris quelqu'un en pleine action"],
  ['flirted my way out of a ticket', 'dragué pour éviter une amende'],
  ['been to a strip club', 'mis les pieds dans un club de strip-tease'],
];

const toLocalized = (lines: Line[]): Localized[] => lines.map(([en, fr]) => ({ en, fr }));

export const STATEMENTS: Record<Spice, Localized[]> = {
  mild: toLocalized(MILD),
  spicy: toLocalized(SPICY),
  extra: toLocalized(EXTRA),
};

export function asSpice(value: unknown): Spice {
  return SPICES.includes(value as Spice) ? (value as Spice) : 'mild';
}
