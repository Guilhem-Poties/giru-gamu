import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, LogOut, Megaphone, Play as PlayIcon, RotateCcw, Trophy } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { CtaButton, Sheet, Spinner, Sticker, TopBar } from '../../components/ui';
import { palette } from '../../lib/palette';
import type { Lang } from '../types';
import { CardFace, SuitRows, cardName } from './Cards';
import { CONTRACTS, contractOf, deckFor, openingRanks, totals, trickLeader, type Action, type Card, type Rank, type View } from './logic';
import { longRank, makeTr, shortRank, type Tr } from './strings';

export const GAME_COLOR = palette.orange;

export interface BoardProps {
  view: View;
  lang: Lang;
  /** This device drives the game: the host in a room, always in one-phone mode. */
  canDrive: boolean;
  hostName: string;
  /** One phone: the next player hasn't said they're holding it yet. */
  passing?: boolean;
  onReady?: () => void;
  /** Host only: the player whose turn it is has lost their connection. */
  turnOffline?: boolean;
  act: (action: Action) => void;
  onAgain: () => void;
  onExit: () => void;
}

type ScreenProps = BoardProps & { tr: Tr };

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const nameOf = (view: View, id: string) => view.seats.find((s) => s.id === id)?.name ?? '';

/** Every screen of the game, for one phone or for any phone in a room. */
export function Board(props: BoardProps) {
  const { view, lang, canDrive, passing, onExit } = props;
  const tr = makeTr(lang);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const contract = contractOf(view.round);
  const playing = view.phase === 'announce' || view.phase === 'play';

  return (
    <div className="bb" style={{ '--game-color': GAME_COLOR } as CSSProperties}>
      <TopBar
        onBack={canDrive ? () => setConfirmQuit(true) : undefined}
        title={
          view.phase !== 'over' && (
            <span className="bb-round">{tr('round', { n: view.round + 1, total: view.cycles * CONTRACTS.length })}</span>
          )
        }
      />
      {playing && (
        <p className="bb-contract">
          <b>{tr(contract)}</b> {tr(`${contract}Cost`)}
        </p>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${view.round}-${playing ? (passing ? `pass-${view.turn}` : 'table') : view.phase}`}
          className="bb-body"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.18 }}
        >
          {view.phase === 'intro' && <IntroScreen {...props} tr={tr} />}
          {playing && (passing ? <PassScreen {...props} tr={tr} /> : <TableScreen {...props} tr={tr} />)}
          {view.phase === 'score' && <ScoreScreen {...props} tr={tr} />}
          {view.phase === 'over' && <OverScreen {...props} tr={tr} />}
        </motion.div>
      </AnimatePresence>

      <Sheet open={confirmQuit} onClose={() => setConfirmQuit(false)}>
        <div className="confirm">
          <p className="confirm__text">{tr('quitConfirm')}</p>
          <CtaButton icon={LogOut} onClick={onExit}>
            {tr('quit')}
          </CtaButton>
          <CtaButton variant="ghost" onClick={() => setConfirmQuit(false)}>
            {tr('cancel')}
          </CtaButton>
        </div>
      </Sheet>
    </div>
  );
}

/* ------------------------------------------------------------------------- */
/* Bits                                                                       */
/* ------------------------------------------------------------------------- */

function Footer({ children }: { children: ReactNode }) {
  return <div className="sticky-cta bb-footer">{children}</div>;
}

function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className="bb-waiting">
      <Spinner /> {children}
    </p>
  );
}

/** Everyone in turn order, with their cards left and points this round. */
function Players({ view, tr }: { view: View; tr: Tr }) {
  return (
    <ul className="bb-players">
      {view.seats.map((s) => {
        const place = view.finished.indexOf(s.id);
        const n = view.cardsLeft[s.id];
        const pts = view.points[s.id];
        return (
          <li key={s.id} className={s.id === view.turn ? 'is-turn' : ''} aria-current={s.id === view.turn}>
            <Avatar avatar={s.avatar} name={s.name} size={40} />
            <span className="bb-players__name">{s.id === view.me ? tr('you') : s.name}</span>
            <span className="bb-players__cards">
              {place === 0 ? tr('out1') : place === 1 ? tr('out2') : n === 1 ? tr('card1') : tr('cards', { n })}
            </span>
            {pts !== 0 && <b className={pts < 0 ? 'is-bad' : 'is-good'}>{signed(pts)}</b>}
          </li>
        );
      })}
    </ul>
  );
}

/** The trick in progress or, before the next lead, the one just taken. */
function Trick({ view, lang, tr }: { view: View; lang: Lang; tr: Tr }) {
  const showLast = !view.trick.length && view.lastTrick;
  const plays = showLast ? showLast.plays : view.trick;
  const leader = trickLeader(plays);
  const first = plays.length ? view.seats.findIndex((s) => s.id === plays[0].id) : view.seats.findIndex((s) => s.id === view.turn);
  const order = view.seats.map((_, i) => view.seats[(first + i) % view.seats.length]);
  return (
    <div className="bb-trick">
      <ul>
        {order.map((s) => {
          const play = plays.find((p) => p.id === s.id);
          return (
            <li key={s.id} className={play && s.id === leader ? 'is-leading' : ''}>
              {play ? (
                <motion.span
                  key={play.card}
                  className="bb-trick__card"
                  initial={{ opacity: 0, y: 30, rotate: -8 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                >
                  <CardFace card={play.card} lang={lang} />
                </motion.span>
              ) : (
                <span className={`bb-trick__card bb-trick__empty ${s.id === view.turn ? 'is-turn' : ''}`} />
              )}
              <span className="bb-trick__name">{s.id === view.me ? tr('you') : s.name}</span>
            </li>
          );
        })}
      </ul>
      {showLast && (
        <p className="bb-note">
          {showLast.winner === view.me ? tr('youTookTrick') : tr('lastTrick', { name: nameOf(view, showLast.winner) })}
        </p>
      )}
    </div>
  );
}

/** Players and cards on the table: everything anyone may see. */
function Table({ view, lang, tr }: { view: View; lang: Lang; tr: Tr }) {
  const reussite = contractOf(view.round) === 'reussite';
  return (
    <>
      <Players view={view} tr={tr} />
      {reussite ? (
        view.opening && (
          <div className="bb-trick">
            <SuitRows layout={view.layout} opening={view.opening} deck={deckFor(view.seats.length)} lang={lang} />
            <p className="bb-note">
              {view.skipped.length
                ? tr('skipped', { names: view.skipped.map((id) => (id === view.me ? tr('you') : nameOf(view, id))).join(', ') })
                : tr('opening', { card: longRank(view.opening, lang) })}
            </p>
          </div>
        )
      ) : (
        <Trick view={view} lang={lang} tr={tr} />
      )}
    </>
  );
}

/* ------------------------------------------------------------------------- */
/* Before the round                                                           */
/* ------------------------------------------------------------------------- */

function IntroScreen({ view, lang, canDrive, hostName, act, tr }: ScreenProps) {
  const contract = contractOf(view.round);
  return (
    <>
      <div className="bb-intro">
        <Sticker color={contract === 'reussite' ? palette.green : palette.red} tilt={-4}>
          {tr(`${contract}Cost`)}
        </Sticker>
        <h1 className="display-title">{tr(contract)}</h1>
        <p className="bb-intro__rule">{tr(`${contract}Rule`)}</p>
        {contract !== 'reussite' && <p className="muted">{tr('trickBasics')}</p>}
        <p className="bb-note">{view.turn === view.me ? tr('youStart') : tr('starts', { name: nameOf(view, view.turn) })}</p>
      </div>
      {view.hand && <Hand cards={view.hand} lang={lang} tr={tr} />}
      <Footer>
        {canDrive ? (
          <CtaButton icon={PlayIcon} onClick={() => act({ k: 'begin' })}>
            {tr('go')}
          </CtaButton>
        ) : (
          <Waiting>{tr('waitHost', { name: hostName })}</Waiting>
        )}
      </Footer>
    </>
  );
}

function PassScreen({ view, lang, onReady, tr }: ScreenProps) {
  const seat = view.seats.find((s) => s.id === view.turn)!;
  return (
    <>
      <Table view={view} lang={lang} tr={tr} />
      <div className="bb-pass">
        <p className="display-sub">{tr('passTo')}</p>
        <Avatar avatar={seat.avatar} name={seat.name} size={84} />
        <h1 className="display-title">{seat.name}</h1>
      </div>
      <Footer>
        <CtaButton icon={ArrowRight} onClick={onReady}>
          {tr('imReady', { name: seat.name })}
        </CtaButton>
      </Footer>
    </>
  );
}

/* ------------------------------------------------------------------------- */
/* Playing                                                                    */
/* ------------------------------------------------------------------------- */

function Hand({
  cards,
  lang,
  tr,
  legal,
  selected,
  onPick,
}: {
  cards: Card[];
  lang: Lang;
  tr: Tr;
  /** Set on my turn: the other cards are dimmed. */
  legal?: Card[];
  selected?: Card | null;
  onPick?: (card: Card) => void;
}) {
  return (
    <ul className="bb-hand" aria-label={tr('yourCards')}>
      {cards.map((card) => {
        const off = !legal?.includes(card);
        return (
          <li key={card}>
            <button
              type="button"
              className={`bb-hand__card ${selected === card ? 'is-selected' : ''} ${legal && off ? 'is-off' : ''}`}
              disabled={off}
              aria-pressed={selected === card}
              onClick={() => onPick?.(card)}
            >
              <CardFace card={card} lang={lang} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function TableScreen({ view, lang, canDrive, turnOffline, act, tr }: ScreenProps) {
  const [picked, setPicked] = useState<Card | null>(null);
  const [rank, setRank] = useState<Rank | null>(null);
  const mine = view.me === view.turn;
  const announcing = view.phase === 'announce';
  // A selection only counts while that card can still be played.
  const selected = mine && picked && view.legal.includes(picked) ? picked : null;
  const turnName = nameOf(view, view.turn);

  let status: string;
  if (announcing) status = mine ? tr('chooseRank') : tr('choosingRank', { name: turnName });
  else if (!mine) status = tr('turnOf', { name: turnName });
  else if (view.heartsLocked) status = tr('noHeartLead');
  else if (!view.trick.length && view.lastTrick) status = tr('leadAny');
  else status = tr('yourTurn');

  return (
    <>
      <Table view={view} lang={lang} tr={tr} />
      <p className={`bb-status ${mine ? 'is-mine' : ''}`} aria-live="polite">
        {status}
      </p>

      {announcing && mine && (
        <div className="bb-ranks">
          {openingRanks(view.seats.length).map((r) => (
            <button key={r} type="button" aria-pressed={rank === r} aria-label={longRank(r, lang)} onClick={() => setRank(r)}>
              {shortRank(r, lang)}
            </button>
          ))}
        </div>
      )}

      {view.hand ? (
        <Hand
          cards={view.hand}
          lang={lang}
          tr={tr}
          legal={mine && !announcing ? view.legal : undefined}
          selected={selected}
          onPick={(c) => setPicked((p) => (p === c ? null : c))}
        />
      ) : (
        <p className="bb-note">{tr('spectating')}</p>
      )}

      <Footer>
        {mine && announcing && (
          <CtaButton icon={Megaphone} disabled={!rank} onClick={() => rank && act({ k: 'announce', by: view.turn, rank })}>
            {rank ? tr('announce', { card: longRank(rank, lang) }) : tr('pickCard')}
          </CtaButton>
        )}
        {mine && !announcing && (
          <CtaButton icon={Check} disabled={!selected} onClick={() => selected && act({ k: 'play', by: view.turn, card: selected })}>
            {selected ? tr('play', { card: cardName(selected, lang) }) : tr('pickCard')}
          </CtaButton>
        )}
        {!mine && canDrive && turnOffline && (
          <CtaButton variant="ghost" icon={PlayIcon} onClick={() => act({ k: 'auto' })}>
            {tr('autoPlay', { name: turnName })}
          </CtaButton>
        )}
      </Footer>
    </>
  );
}

/* ------------------------------------------------------------------------- */
/* Scores                                                                     */
/* ------------------------------------------------------------------------- */

function Scores({ view, tr, showRound }: { view: View; tr: Tr; showRound: boolean }) {
  const total = totals(view.seats, view.history);
  const last = view.history.at(-1)!;
  const sorted = [...view.seats].sort((a, b) => total[b.id] - total[a.id]);
  return (
    <ol className="bb-scores">
      <li className="bb-scores__head" aria-hidden>
        <span />
        {showRound && <span>{tr('thisRound')}</span>}
        <span>{tr('total')}</span>
      </li>
      {sorted.map((s) => (
        <motion.li key={s.id} layout>
          <span className="bb-scores__who">
            <Avatar avatar={s.avatar} name={s.name} size={40} />
            <span>{s.id === view.me ? tr('you') : s.name}</span>
          </span>
          {showRound && <span className={last[s.id] < 0 ? 'is-bad' : last[s.id] > 0 ? 'is-good' : 'muted'}>{signed(last[s.id])}</span>}
          <b>{signed(total[s.id]).replace('+', '')}</b>
        </motion.li>
      ))}
    </ol>
  );
}

function ScoreScreen({ view, lang, canDrive, hostName, act, tr }: ScreenProps) {
  const contract = contractOf(view.round);
  const last = view.round + 1 >= view.cycles * CONTRACTS.length;
  return (
    <>
      <h1 className="display-title center">{tr('roundOver', { name: tr(contract) })}</h1>
      {contract !== 'reussite' && <Trick view={view} lang={lang} tr={tr} />}
      <Scores view={view} tr={tr} showRound />
      <Footer>
        {canDrive ? (
          <CtaButton icon={last ? Trophy : ArrowRight} onClick={() => act({ k: 'next' })}>
            {last ? tr('seeResults') : tr('nextRound')}
          </CtaButton>
        ) : (
          <Waiting>{tr('waitHost', { name: hostName })}</Waiting>
        )}
      </Footer>
    </>
  );
}

function OverScreen({ view, canDrive, hostName, onAgain, onExit, tr }: ScreenProps) {
  const total = totals(view.seats, view.history);
  const best = Math.max(...Object.values(total));
  const winners = view.seats.filter((s) => total[s.id] === best);
  return (
    <>
      <div className="bb-intro">
        <Trophy size={52} strokeWidth={2.2} color={GAME_COLOR} aria-hidden />
        <div className="bb-winners">
          {winners.map((s) => (
            <motion.span key={s.id} initial={{ scale: 0.3, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
              <Avatar avatar={s.avatar} name={s.name} size={96} />
            </motion.span>
          ))}
        </div>
        <h1 className="display-title">{winners.length > 1 ? tr('tie') : tr('wins', { name: winners[0].name })}</h1>
        {winners.length > 1 && <p className="bb-note">{winners.map((s) => s.name).join(' · ')}</p>}
      </div>
      <Scores view={view} tr={tr} showRound={false} />
      <Footer>
        {canDrive ? (
          <div className="bb-footer__stack">
            <CtaButton icon={RotateCcw} onClick={onAgain}>
              {tr('playAgain')}
            </CtaButton>
            <CtaButton variant="ghost" icon={ArrowLeft} onClick={onExit}>
              {tr('backToLobby')}
            </CtaButton>
          </div>
        ) : (
          <Waiting>{tr('waitHost', { name: hostName })}</Waiting>
        )}
      </Footer>
    </>
  );
}
