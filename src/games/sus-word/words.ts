import type { Localized } from '../types';

/**
 * Word pairs: everyone gets one side, the imposters get the other. Which side
 * the citizens get is picked at random each game. Each pair exists in English
 * and French, so in a room every phone shows the word in its own language.
 */
export type Theme = 'food' | 'animals' | 'places' | 'objects';
export const THEMES: Theme[] = ['food', 'animals', 'places', 'objects'];

type Pair = { en: [string, string]; fr: [string, string] };

const p = (en: [string, string], fr: [string, string] = en): Pair => ({ en, fr });

export const WORD_PAIRS: Record<Theme, Pair[]> = {
  food: [
    p(['Pizza', 'Burger']),
    p(['Coffee', 'Tea'], ['Café', 'Thé']),
    p(['Croissant', 'Brioche']),
    p(['Honey', 'Jam'], ['Miel', 'Confiture']),
    p(['Pancake', 'Waffle'], ['Crêpe', 'Gaufre']),
    p(['Ketchup', 'Mayonnaise']),
    p(['Lemon', 'Lime'], ['Citron', 'Citron vert']),
    p(['Ice cream', 'Sorbet'], ['Glace', 'Sorbet']),
    p(['Chocolate', 'Caramel'], ['Chocolat', 'Caramel']),
    p(['Wine', 'Beer'], ['Vin', 'Bière']),
    p(['Cucumber', 'Zucchini'], ['Concombre', 'Courgette']),
    p(['Strawberry', 'Raspberry'], ['Fraise', 'Framboise']),
    p(['Fries', 'Chips'], ['Frites', 'Chips']),
    p(['Rice', 'Pasta'], ['Riz', 'Pâtes']),
    p(['Orange', 'Clementine'], ['Orange', 'Clémentine']),
    p(['Cake', 'Pie'], ['Gâteau', 'Tarte']),
    p(['Sushi', 'Ramen']),
    p(['Butter', 'Cheese'], ['Beurre', 'Fromage']),
  ],
  animals: [
    p(['Cat', 'Dog'], ['Chat', 'Chien']),
    p(['Lion', 'Tiger'], ['Lion', 'Tigre']),
    p(['Dolphin', 'Shark'], ['Dauphin', 'Requin']),
    p(['Horse', 'Donkey'], ['Cheval', 'Âne']),
    p(['Bee', 'Wasp'], ['Abeille', 'Guêpe']),
    p(['Crocodile', 'Alligator']),
    p(['Rabbit', 'Hamster'], ['Lapin', 'Hamster']),
    p(['Owl', 'Eagle'], ['Hibou', 'Aigle']),
    p(['Frog', 'Toad'], ['Grenouille', 'Crapaud']),
    p(['Penguin', 'Seal'], ['Pingouin', 'Phoque']),
    p(['Butterfly', 'Ladybug'], ['Papillon', 'Coccinelle']),
    p(['Mouse', 'Rat'], ['Souris', 'Rat']),
    p(['Wolf', 'Fox'], ['Loup', 'Renard']),
    p(['Snail', 'Slug'], ['Escargot', 'Limace']),
    p(['Camel', 'Llama'], ['Chameau', 'Lama']),
    p(['Duck', 'Swan'], ['Canard', 'Cygne']),
    p(['Octopus', 'Squid'], ['Pieuvre', 'Calamar']),
    p(['Spider', 'Ant'], ['Araignée', 'Fourmi']),
  ],
  places: [
    p(['Beach', 'Pool'], ['Plage', 'Piscine']),
    p(['Hospital', 'Pharmacy'], ['Hôpital', 'Pharmacie']),
    p(['Cinema', 'Theater'], ['Cinéma', 'Théâtre']),
    p(['School', 'University'], ['École', 'Université']),
    p(['Airport', 'Train station'], ['Aéroport', 'Gare']),
    p(['Library', 'Bookshop'], ['Bibliothèque', 'Librairie']),
    p(['Mountain', 'Volcano'], ['Montagne', 'Volcan']),
    p(['Restaurant', 'Canteen'], ['Restaurant', 'Cantine']),
    p(['Zoo', 'Farm'], ['Zoo', 'Ferme']),
    p(['Museum', 'Castle'], ['Musée', 'Château']),
    p(['Supermarket', 'Market'], ['Supermarché', 'Marché']),
    p(['Gym', 'Stadium'], ['Salle de sport', 'Stade']),
    p(['Forest', 'Jungle'], ['Forêt', 'Jungle']),
    p(['Church', 'Temple'], ['Église', 'Temple']),
    p(['Bakery', 'Butcher shop'], ['Boulangerie', 'Boucherie']),
    p(['Prison', 'Police station'], ['Prison', 'Commissariat']),
    p(['Hotel', 'Campsite'], ['Hôtel', 'Camping']),
    p(['Bathroom', 'Kitchen'], ['Salle de bain', 'Cuisine']),
  ],
  objects: [
    p(['Pen', 'Pencil'], ['Stylo', 'Crayon']),
    p(['Fork', 'Spoon'], ['Fourchette', 'Cuillère']),
    p(['Phone', 'Tablet'], ['Téléphone', 'Tablette']),
    p(['Guitar', 'Violin'], ['Guitare', 'Violon']),
    p(['Umbrella', 'Raincoat'], ['Parapluie', 'Imperméable']),
    p(['Bike', 'Scooter'], ['Vélo', 'Trottinette']),
    p(['Sofa', 'Bed'], ['Canapé', 'Lit']),
    p(['Watch', 'Bracelet'], ['Montre', 'Bracelet']),
    p(['Candle', 'Lamp'], ['Bougie', 'Lampe']),
    p(['Sneakers', 'Boots'], ['Baskets', 'Bottes']),
    p(['Toothbrush', 'Comb'], ['Brosse à dents', 'Peigne']),
    p(['Pillow', 'Blanket'], ['Oreiller', 'Couverture']),
    p(['Key', 'Padlock'], ['Clé', 'Cadenas']),
    p(['Book', 'Magazine'], ['Livre', 'Magazine']),
    p(['Hat', 'Cap'], ['Chapeau', 'Casquette']),
    p(['Car', 'Taxi'], ['Voiture', 'Taxi']),
    p(['Scissors', 'Knife'], ['Ciseaux', 'Couteau']),
    p(['Mirror', 'Window'], ['Miroir', 'Fenêtre']),
  ],
};

export interface DrawnPair {
  key: string;
  civilian: Localized;
  imposter: Localized;
}

/** Picks a pair from the theme (or all themes for `mixed`), avoiding recently used keys. */
export function drawPair(theme: string, used: string[], random: () => number): DrawnPair {
  const themes = THEMES.includes(theme as Theme) ? [theme as Theme] : THEMES;
  const all = themes.flatMap((t) => WORD_PAIRS[t].map((pair, i) => ({ key: `${t}:${i}`, pair })));
  const fresh = all.filter((x) => !used.includes(x.key));
  const pool = fresh.length ? fresh : all;
  const { key, pair } = pool[Math.floor(random() * pool.length)];
  const flip = random() < 0.5;
  const side = (i: 0 | 1): Localized => ({ en: pair.en[i], fr: pair.fr[i] });
  return { key, civilian: side(flip ? 1 : 0), imposter: side(flip ? 0 : 1) };
}
