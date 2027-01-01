import { Club, Diamond, Heart, Spade, type LucideIcon } from 'lucide-react';
import type { Lang } from '../types';
import { RANKS, SUITS, rankOf, suitOf, type Card, type Layout, type Suit } from './logic';
import { longRank, makeTr, shortRank } from './strings';

const SUIT_ICON: Record<Suit, LucideIcon> = { s: Spade, h: Heart, c: Club, d: Diamond };
const isRed = (suit: Suit) => suit === 'h' || suit === 'd';

/** "Queen of hearts" / "Dame de cœur". */
export function cardName(card: Card, lang: Lang): string {
  const tr = makeTr(lang);
  return tr('cardName', { rank: longRank(rankOf(card), lang), suit: tr(`suit_${suitOf(card)}`) });
}

export function SuitIcon({ suit, size }: { suit: Suit; size: number | string }) {
  const Icon = SUIT_ICON[suit];
  return <Icon className={isRed(suit) ? 'bb-red' : 'bb-black'} size={size} fill="currentColor" strokeWidth={1.5} aria-hidden />;
}

/** A card's face. It fills its container's width. */
export function CardFace({ card, lang, className = '' }: { card: Card; lang: Lang; className?: string }) {
  const suit = suitOf(card);
  return (
    <span className={`bb-card ${isRed(suit) ? 'is-red' : ''} ${className}`} role="img" aria-label={cardName(card, lang)}>
      <span className="bb-card__rank">{shortRank(rankOf(card), lang)}</span>
      <SuitIcon suit={suit} size="46%" />
    </span>
  );
}

/** Réussite: one row per suit, 7 to ace, filling up from the opening rank. */
export function SuitRows({ layout, opening, deck, lang }: { layout: Layout; opening: number | null; deck: Card[]; lang: Lang }) {
  return (
    <div className="bb-rows">
      {SUITS.map((suit) => {
        const span = layout[suit];
        return (
          <div key={suit} className={`bb-row ${isRed(suit) ? 'is-red' : ''}`}>
            {RANKS.map((rank) => {
              const down = !!span && rank >= span[0] && rank <= span[1];
              const next = span ? rank === span[0] - 1 || rank === span[1] + 1 : rank === opening;
              const missing = !deck.includes(`${suit}${rank}`);
              return (
                <span
                  key={rank}
                  className={`bb-cell ${down ? 'is-down' : next ? 'is-next' : ''} ${missing ? 'is-missing' : ''}`}
                  role={down ? 'img' : undefined}
                  aria-label={down ? cardName(`${suit}${rank}`, lang) : undefined}
                  aria-hidden={!down}
                >
                  {!missing && shortRank(rank, lang)}
                  {!missing && <SuitIcon suit={suit} size={13} />}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
