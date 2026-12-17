import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Eye, Hand, LogOut, RotateCcw, ShieldCheck, SkipForward, Trophy } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { CtaButton, Sheet, Spinner, Sticker, TopBar } from '../../components/ui';
import { palette } from '../../lib/palette';
import type { Lang } from '../types';
import type { Action, Seat, View } from './logic';
import type { Spice } from './statements';
import { joinNames, makeTr, type Tr } from './strings';

export const GAME_COLOR = palette.green;

export const SPICE_COLOR: Record<Spice, string> = {
  mild: palette.blue,
  spicy: palette.orange,
  extra: palette.red,
};

export interface BoardProps {
  view: View;
  lang: Lang;
  /** One phone for everyone: the group taps who has done it. */
  local: boolean;
  /** This device drives the game: the host in a room, always in one-phone mode. */
  canDrive: boolean;
  hostName: string;
  act: (action: Action) => void;
  onAgain: () => void;
  onExit: () => void;
}

type ScreenProps = BoardProps & { tr: Tr };

export function Board(props: BoardProps) {
  const { view, lang, canDrive, onExit } = props;
  const tr = makeTr(lang);
  const [confirmQuit, setConfirmQuit] = useState(false);

  return (
    <div className="nh" style={{ '--game-color': GAME_COLOR, '--spice-color': SPICE_COLOR[view.spice] } as CSSProperties}>
      <TopBar
        onBack={canDrive ? () => setConfirmQuit(true) : undefined}
        title={view.phase !== 'over' && <span className="nh-chip">{tr('card', { n: view.cardNumber, total: view.deckSize })}</span>}
      />
      <Sticker className="nh-spice" color={SPICE_COLOR[view.spice]} tilt={-4}>
        {tr(view.spice)}
      </Sticker>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${view.phase}-${view.cardNumber}`}
          className="nh-body"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2 }}
        >
          {view.phase === 'answer' && <AnswerScreen {...props} tr={tr} />}
          {view.phase === 'reveal' && <RevealScreen {...props} tr={tr} />}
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

/* --------------------------------------------------------------------- bits */

function seatOf(view: View, id: string): Seat | undefined {
  return view.seats.find((s) => s.id === id);
}

function names(view: View, ids: string[], lang: Lang): string {
  return joinNames(
    ids.map((id) => seatOf(view, id)?.name ?? '?'),
    lang,
  );
}

function Footer({ children }: { children: ReactNode }) {
  return <div className="sticky-cta nh-footer">{children}</div>;
}

function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className="nh-waiting">
      <Spinner /> {children}
    </p>
  );
}

/** One pip per starting finger; the filled ones are left. */
function Fingers({ left, max }: { left: number; max: number }) {
  return (
    <span className="nh-fingers" aria-label={`${left}/${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <i key={i} className={i < left ? 'is-on' : ''} />
      ))}
    </span>
  );
}

function StatementCard({ view, lang, tr, compact = false }: { view: View; lang: Lang; tr: Tr; compact?: boolean }) {
  return (
    <motion.div
      className={`nh-card ${compact ? 'nh-card--compact' : ''}`}
      initial={compact ? false : { rotate: -4, scale: 0.9 }}
      animate={{ rotate: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 16 }}
    >
      <span className="nh-card__lead">{tr('never')}</span>
      <span className="nh-card__text">{view.card[lang] ?? view.card.en}</span>
    </motion.div>
  );
}

/** Players with their fingers. Tappable in one-phone mode. */
function SeatGrid({
  view,
  ids,
  selected = [],
  marks = [],
  onPick,
  tr,
}: {
  view: View;
  ids: string[];
  selected?: string[];
  marks?: string[];
  onPick?: (id: string) => void;
  tr: Tr;
}) {
  return (
    <ul className="nh-seats">
      {ids.map((id) => {
        const seat = seatOf(view, id);
        if (!seat) return null;
        const left = view.fingers[id] ?? 0;
        return (
          <li key={id}>
            <motion.button
              type="button"
              className={`nh-seat ${selected.includes(id) ? 'is-selected' : ''} ${left === 0 ? 'is-out' : ''}`}
              disabled={!onPick}
              aria-pressed={onPick ? selected.includes(id) : undefined}
              onClick={() => onPick?.(id)}
              whileTap={onPick ? { scale: 0.92 } : undefined}
            >
              <span className="nh-seat__avatar">
                <Avatar avatar={seat.avatar} name={seat.name} size={56} />
                {selected.includes(id) && (
                  <span className="nh-seat__badge" aria-hidden>
                    <Hand size={14} strokeWidth={3} />
                  </span>
                )}
                {marks.includes(id) && (
                  <span className="nh-seat__badge nh-seat__badge--check" aria-hidden>
                    <Check size={14} strokeWidth={3.4} />
                  </span>
                )}
              </span>
              <span className="nh-seat__name">
                {seat.name}
                {id === view.me && <em>{tr('you')}</em>}
              </span>
              <Fingers left={left} max={view.startFingers} />
            </motion.button>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------- answer */

function AnswerScreen(props: ScreenProps) {
  return props.local ? <LocalAnswer {...props} /> : <RoomAnswer {...props} />;
}

function LocalAnswer({ view, lang, act, tr }: ScreenProps) {
  return (
    <>
      <StatementCard view={view} lang={lang} tr={tr} />
      <p className="nh-hint">{tr('localTap')}</p>
      <SeatGrid view={view} ids={view.playing} selected={view.tapped} onPick={(id) => act({ k: 'toggle', player: id })} tr={tr} />
      <Footer>
        <div className="nh-footer__stack">
          <CtaButton icon={view.tapped.length ? Eye : ShieldCheck} onClick={() => act({ k: 'reveal' })}>
            {view.tapped.length ? tr('reveal') : tr('revealNobody')}
          </CtaButton>
          <CtaButton variant="ghost" icon={SkipForward} onClick={() => act({ k: 'skip' })}>
            {tr('skip')}
          </CtaButton>
        </div>
      </Footer>
    </>
  );
}

function RoomAnswer({ view, lang, canDrive, act, tr }: ScreenProps) {
  const me = view.me;
  const playing = !!me && view.playing.includes(me);
  const missing = view.playing.length - view.answered.length;

  return (
    <>
      <StatementCard view={view} lang={lang} tr={tr} />

      {playing && me ? (
        <div className="nh-answer">
          <motion.button
            type="button"
            className={`nh-answer__btn nh-answer__btn--have ${view.myAnswer === true ? 'is-on' : ''}`}
            aria-pressed={view.myAnswer === true}
            onClick={() => act({ k: 'answer', player: me, have: true })}
            whileTap={{ scale: 0.95 }}
          >
            <Hand size={30} strokeWidth={2.4} aria-hidden />
            {tr('iHave')}
          </motion.button>
          <motion.button
            type="button"
            className={`nh-answer__btn ${view.myAnswer === false ? 'is-on' : ''}`}
            aria-pressed={view.myAnswer === false}
            onClick={() => act({ k: 'answer', player: me, have: false })}
            whileTap={{ scale: 0.95 }}
          >
            <ShieldCheck size={30} strokeWidth={2.4} aria-hidden />
            {tr('neverDid')}
          </motion.button>
        </div>
      ) : (
        <p className="nh-note">{tr('outOfFingers')}</p>
      )}

      <div className="nh-status">
        <p className="nh-progress">{tr('answered', { n: view.answered.length, total: view.playing.length })}</p>
        <ul className="nh-status__list">
          {view.playing.map((id) => {
            const seat = seatOf(view, id);
            return seat ? (
              <li key={id} className={view.answered.includes(id) ? 'is-done' : ''}>
                <Avatar avatar={seat.avatar} name={seat.name} size={30} />
              </li>
            ) : null;
          })}
        </ul>
        {playing && view.myAnswer !== null && <p className="muted">{tr('answerSent')}</p>}
      </div>

      {canDrive && (
        <Footer>
          <div className="nh-footer__stack">
            {view.answered.length > 0 && missing > 0 && (
              <CtaButton variant="ghost" icon={Eye} onClick={() => act({ k: 'reveal' })}>
                {tr('revealNow')}
              </CtaButton>
            )}
            <CtaButton variant="ghost" icon={SkipForward} onClick={() => act({ k: 'skip' })}>
              {tr('skip')}
            </CtaButton>
          </div>
        </Footer>
      )}
    </>
  );
}

/* ------------------------------------------------------------------- reveal */

function RevealScreen({ view, lang, canDrive, hostName, act, tr }: ScreenProps) {
  const guilty = view.lastHave;
  const out = guilty.filter((id) => (view.fingers[id] ?? 0) === 0);
  const ends = view.playing.length <= 1 || view.cardNumber >= view.deckSize;

  return (
    <>
      <StatementCard view={view} lang={lang} tr={tr} compact />

      <div className="nh-heading">
        <h1 className="display-title">{guilty.length ? tr('have') : tr('nobody')}</h1>
        <p className="muted">{guilty.length ? tr('haveSub') : tr('nobodySub')}</p>
      </div>

      {guilty.length > 0 && (
        <ul className="nh-guilty">
          {guilty.map((id, i) => {
            const seat = seatOf(view, id);
            if (!seat) return null;
            return (
              <motion.li
                key={id}
                initial={{ scale: 0.3, rotate: -20, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ delay: 0.1 + i * 0.08, type: 'spring', stiffness: 380, damping: 14 }}
              >
                <span className="nh-guilty__avatar">
                  <Avatar avatar={seat.avatar} name={seat.name} size={64} />
                  <motion.span
                    className="nh-guilty__minus"
                    initial={{ y: 0, opacity: 0 }}
                    animate={{ y: -10, opacity: 1 }}
                    transition={{ delay: 0.4 + i * 0.08 }}
                  >
                    -1
                  </motion.span>
                </span>
                <span className="nh-guilty__name">{seat.name}</span>
              </motion.li>
            );
          })}
        </ul>
      )}

      {out.length > 0 && <p className="nh-note">{tr('knockedOut', { names: names(view, out, lang) })}</p>}

      <SeatGrid view={view} ids={view.seats.map((s) => s.id)} tr={tr} />

      <Footer>
        {canDrive ? (
          <CtaButton icon={ends ? Trophy : ArrowRight} onClick={() => act({ k: 'next' })}>
            {ends ? tr('seeResults') : tr('nextCard')}
          </CtaButton>
        ) : (
          <Waiting>{tr('waitHost', { name: hostName })}</Waiting>
        )}
      </Footer>
    </>
  );
}

/* --------------------------------------------------------------------- over */

function OverScreen({ view, lang, canDrive, hostName, onAgain, onExit, tr }: ScreenProps) {
  const ranked = [...view.seats].sort((a, b) => (view.fingers[b.id] ?? 0) - (view.fingers[a.id] ?? 0));
  const solo = view.winners.length === 1;
  const title = solo ? tr('winner', { name: seatOf(view, view.winners[0])?.name ?? '?' }) : tr('winners');
  const sub = solo ? tr('winnerSub') : tr('winnersSub', { names: names(view, view.winners, lang) });

  return (
    <>
      <div className="nh-banner">
        <motion.span
          className="nh-banner__icon"
          initial={{ scale: 0, rotate: -40 }}
          animate={{ scale: 1, rotate: [0, -8, 8, 0] }}
          transition={{ scale: { type: 'spring', stiffness: 300, damping: 12 }, rotate: { duration: 0.9, delay: 0.3 } }}
        >
          <Trophy size={56} strokeWidth={2.2} aria-hidden />
        </motion.span>
        <h1 className="display-title">{title}</h1>
        <p className="muted">{sub}</p>
      </div>

      <ol className="nh-ranking">
        {ranked.map((s, i) => (
          <motion.li
            key={s.id}
            className={view.winners.includes(s.id) ? 'is-winner' : ''}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.05 }}
          >
            <Avatar avatar={s.avatar} name={s.name} size={40} />
            <span className="nh-ranking__name">
              {s.name}
              {s.id === view.me && <em>{tr('you')}</em>}
            </span>
            <Fingers left={view.fingers[s.id] ?? 0} max={view.startFingers} />
          </motion.li>
        ))}
      </ol>

      <Footer>
        {canDrive ? (
          <div className="nh-footer__stack">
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
