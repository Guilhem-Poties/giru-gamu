import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang, Localized } from '../games/types';
import { storage } from './storage';

const en = {
  'brand.tagline': 'A vault of games for bored people',
  'intro.skip': 'Tap to skip',

  'home.party': 'Party Games',
  'home.board': 'Board Games',
  'home.solo': 'Solo Games',
  'home.join': 'Got a room code? Join',

  'common.back': 'Back',
  'common.home': 'Home',
  'common.cancel': 'Cancel',
  'common.retry': 'Try again',
  'common.copy': 'Copy link',
  'common.copied': 'Copied!',
  'common.share': 'Share',
  'common.soon': 'Soon',
  'common.comingSoon': 'Coming soon',
  'common.you': 'You',
  'common.host': 'Host',
  'common.players': 'players',
  'common.player': 'player',

  'mode.title': 'How are you playing?',
  'mode.room': 'Create a room',
  'mode.room.sub': 'Everyone plays on their own phone',
  'mode.local': 'One phone',
  'mode.local.sub': 'Pass it around the table',

  'profile.hostTitle': "You're the host!",
  'profile.hostSub': 'Your phone runs the room, so keep this page open.',
  'profile.joinTitle': 'Join a room',
  'profile.code': 'Room code',
  'profile.name': 'Your name',
  'profile.namePlaceholder': 'NAME',
  'profile.avatar': 'Pick your avatar',
  'profile.create': 'Open the room',
  'profile.join': 'Join',

  'room.code': 'Room code',
  'room.scan': 'Scan the code, or go to',
  'room.enterCode': 'and enter the code',
  'room.opening': 'Opening the room...',
  'room.keepOpen': 'Keep this page open: your device is the server.',
  'room.lock': 'Lock the room',
  'room.unlock': 'Unlock the room',
  'room.locked': 'Room locked',
  'room.join': 'Join',
  'room.leaveConfirm': 'Leave? Everyone in the room will be disconnected.',
  'room.kick': 'Remove {name} from the room?',
  'room.kickAction': 'Remove',
  'room.offline': 'Offline',
  'room.error': "Couldn't open a room. Check your connection.",

  'guest.connecting': 'Joining room {code}...',
  'guest.in': "You're in!",
  'guest.waitingGame': 'The host is picking a game...',
  'guest.waitingStart': 'Waiting for the host to start...',
  'guest.hostPick': "Host's pick",
  'guest.err.not-found': 'No room with that code. Double-check it?',
  'guest.err.full': 'This room is full.',
  'guest.err.locked': 'The host locked this room.',
  'guest.err.host-left': 'The host closed the room.',
  'guest.err.kicked': 'The host removed you from the room.',
  'guest.err.network': "Couldn't connect. Check your connection.",
  'guest.err.timeout': 'The room is not answering.',

  'lobby.players': 'Players',
  'lobby.switchParty': 'Switch to party games',
  'lobby.switchBoard': 'Switch to board games',
  'lobby.whosPlaying': "Who's playing?",
  'lobby.addHint': 'Type a name, hit enter for the next one.',
  'lobby.chooseGame': 'Choose a game',
  'lobby.options': 'Options',
  'lobby.soloTitle': 'Just you. Pick something.',
  'lobby.start': 'Start game',
  'lobby.pickGame': 'Pick a game',
  'lobby.needPlayers': 'Needs {range} players',
  'lobby.remove': 'Remove {name}',

  'stage.soonTitle': 'Still in the oven',
  'stage.soonBody': "This game isn't built yet. Here's what you set up:",
  'stage.backToLobby': 'Back to lobby',
  'stage.waitHost': 'The host will bring everyone back.',

  'option.on': 'On',
  'option.off': 'Off',
  'option.less': 'Less',
  'option.more': 'More',
} as const;

export type MessageKey = keyof typeof en;

const fr: Record<MessageKey, string> = {
  'brand.tagline': 'Un coffre à jeux pour les gens qui s’ennuient',
  'intro.skip': 'Touchez pour passer',

  'home.party': 'Jeux de soirée',
  'home.board': 'Jeux de plateau',
  'home.solo': 'Jeux solo',
  'home.join': 'Un code de salle ? Rejoindre',

  'common.back': 'Retour',
  'common.home': 'Accueil',
  'common.cancel': 'Annuler',
  'common.retry': 'Réessayer',
  'common.copy': 'Copier le lien',
  'common.copied': 'Copié !',
  'common.share': 'Partager',
  'common.soon': 'Bientôt',
  'common.comingSoon': 'Bientôt dispo',
  'common.you': 'Toi',
  'common.host': 'Hôte',
  'common.players': 'joueurs',
  'common.player': 'joueur',

  'mode.title': 'Comment vous jouez ?',
  'mode.room': 'Créer une salle',
  'mode.room.sub': 'Chacun joue sur son téléphone',
  'mode.local': 'Un seul téléphone',
  'mode.local.sub': 'On se le passe autour de la table',

  'profile.hostTitle': 'C’est toi l’hôte !',
  'profile.hostSub': 'Ton téléphone fait tourner la salle : garde cette page ouverte.',
  'profile.joinTitle': 'Rejoindre une salle',
  'profile.code': 'Code de la salle',
  'profile.name': 'Ton prénom',
  'profile.namePlaceholder': 'PRÉNOM',
  'profile.avatar': 'Choisis ton avatar',
  'profile.create': 'Ouvrir la salle',
  'profile.join': 'Rejoindre',

  'room.code': 'Code de la salle',
  'room.scan': 'Scanne le code, ou va sur',
  'room.enterCode': 'et entre le code',
  'room.opening': 'Ouverture de la salle...',
  'room.keepOpen': 'Garde cette page ouverte : ton appareil sert de serveur.',
  'room.lock': 'Verrouiller la salle',
  'room.unlock': 'Déverrouiller la salle',
  'room.locked': 'Salle verrouillée',
  'room.join': 'Rejoindre',
  'room.leaveConfirm': 'Quitter ? Tout le monde sera déconnecté.',
  'room.kick': 'Retirer {name} de la salle ?',
  'room.kickAction': 'Retirer',
  'room.offline': 'Hors ligne',
  'room.error': 'Impossible d’ouvrir une salle. Vérifie ta connexion.',

  'guest.connecting': 'Connexion à la salle {code}...',
  'guest.in': 'Tu es dedans !',
  'guest.waitingGame': 'L’hôte choisit un jeu...',
  'guest.waitingStart': 'En attente du lancement par l’hôte...',
  'guest.hostPick': 'Le choix de l’hôte',
  'guest.err.not-found': 'Aucune salle avec ce code. Tu peux vérifier ?',
  'guest.err.full': 'Cette salle est pleine.',
  'guest.err.locked': 'L’hôte a verrouillé la salle.',
  'guest.err.host-left': 'L’hôte a fermé la salle.',
  'guest.err.kicked': 'L’hôte t’a retiré de la salle.',
  'guest.err.network': 'Connexion impossible. Vérifie ton réseau.',
  'guest.err.timeout': 'La salle ne répond pas.',

  'lobby.players': 'Joueurs',
  'lobby.switchParty': 'Passer aux jeux de soirée',
  'lobby.switchBoard': 'Passer aux jeux de plateau',
  'lobby.whosPlaying': 'Qui joue ?',
  'lobby.addHint': 'Tape un prénom, puis Entrée pour le suivant.',
  'lobby.chooseGame': 'Choisis un jeu',
  'lobby.options': 'Options',
  'lobby.soloTitle': 'Juste toi. Choisis un truc.',
  'lobby.start': 'Lancer la partie',
  'lobby.pickGame': 'Choisis un jeu',
  'lobby.needPlayers': 'Il faut {range} joueurs',
  'lobby.remove': 'Retirer {name}',

  'stage.soonTitle': 'Encore au four',
  'stage.soonBody': 'Ce jeu n’est pas encore prêt. Voici ce que vous avez choisi :',
  'stage.backToLobby': 'Retour au salon',
  'stage.waitHost': 'L’hôte ramènera tout le monde.',

  'option.on': 'Oui',
  'option.off': 'Non',
  'option.less': 'Moins',
  'option.more': 'Plus',
};

const dictionaries: Record<Lang, Record<MessageKey, string>> = { en, fr };

function detectLang(): Lang {
  const saved = storage.get<Lang | null>('lang', null);
  if (saved === 'en' || saved === 'fr') return saved;
  return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

interface I18n {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  /** Picks the current language out of a `{ en, fr }` object. */
  l: (text: Localized) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    storage.set('lang', next);
    setLangState(next);
  }, []);

  const value = useMemo<I18n>(
    () => ({
      lang,
      setLang,
      t: (key, vars) => {
        let s = dictionaries[lang][key] ?? en[key];
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
        return s;
      },
      l: (text) => text[lang] ?? text.en,
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
