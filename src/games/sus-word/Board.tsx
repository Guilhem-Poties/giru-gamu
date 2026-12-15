import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Ghost,
  LogOut,
  RotateCcw,
  Send,
  SkipForward,
  Trophy,
  UserX,
  VenetianMask,
  Vote,
} from 'lucide-react';
import { useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { CtaButton, Sheet, Spinner, Sticker, TopBar } from '../../components/ui';
import { palette } from '../../lib/palette';
import type { Lang, Localized } from '../types';
import { tally, type Action, type Role, type Seat, type View } from './logic';
import { makeTr, type Tr } from './strings';

export const GAME_COLOR = palette.purple;

const ROLE_COLOR: Record<Role, string> = {
  civilian: palette.green,
  imposter: GAME_COLOR,
  mrwhite: '#ffffff',
};

export interface BoardProps {
  view: View;
  lang: Lang;
  /** One phone for everyone (pass-around reveal, the group picks who's out). */
  local: boolean;
  /** This device drives the game: the host in a room, always in one-phone mode. */
  canDrive: boolean;
  hostName: string;
  act: (action: Action) => void;
  onAgain: () => void;
  onExit: () => void;
  /** One phone only: a player's word for the "forgot your word?" sheet. */
  peek?: (id: string) => Localized | null;
}

/** Every screen of the game, for one phone or for any phone in a room. */
export function Board(props: BoardProps) {
  const { view, lang, canDrive, onExit } = props;
  const tr = makeTr(lang);
  const [confirmQuit, setConfirmQuit] = useState(false);

  const counts = [
    view.counts.imposter > 0 && tr(view.counts.imposter > 1 ? 'impostersMany' : 'imposters', { n: view.counts.imposter }),
    view.counts.mrwhite > 0 && (view.counts.mrwhite > 1 ? tr('mrWhiteMany', { n: view.counts.mrwhite }) : tr('mrWhite')),
  ].filter(Boolean);

  return (
    <div className="sw" style={{ '--game-color': GAME_COLOR } as CSSProperties}>
      <TopBar
        onBack={canDrive ? () => setConfirmQuit(true) : undefined}
        title={view.phase !== 'deal' && view.phase !== 'over' && <span className="sw-round">{tr('round', { n: view.round })}</span>}
      />
      <div className="sw-counts">
        <VenetianMask size={18} strokeWidth={2.4} aria-hidden />
        {counts.join(' · ')}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${view.phase}-${view.round}-${view.revote}-${view.dealIndex}`}
          className="sw-body"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2 }}
        >
          {view.phase === 'deal' && <DealScreen {...props} tr={tr} />}
          {view.phase === 'clues' && <CluesScreen {...props} tr={tr} />}
          {view.phase === 'vote' && <VoteScreen {...props} tr={tr} />}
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

type ScreenProps = BoardProps & { tr: Tr };

/* ------------------------------------------------------------------------- */
/* Bits                                                                       */
/* ------------------------------------------------------------------------- */

function seatOf(view: View, id: string | null | undefined): Seat | undefined {
  return view.seats.find((s) => s.id === id);
}

function Heading({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="sw-heading">
      <h1 className="display-title">{title}</h1>
      {sub && <p className="muted">{sub}</p>}
    </div>
  );
}

function Footer({ children }: { children: ReactNode }) {
  return <div className="sticky-cta sw-footer">{children}</div>;
}

function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className="sw-waiting">
      <Spinner /> {children}
    </p>
  );
}

function RoleSticker({ role, tr, tilt = -6 }: { role: Role; tr: Tr; tilt?: number }) {
  return (
    <Sticker color={ROLE_COLOR[role]} tilt={tilt}>
      {tr(role)}
    </Sticker>
  );
}

/** The secret card: face down until tapped. */
export function WordCard({ word, lang, tr, startOpen = false }: { word: Localized | null; lang: Lang; tr: Tr; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <motion.button
      type="button"
      className={`sw-card ${open ? 'is-open' : ''} ${word ? '' : 'is-white'}`}
      onClick={() => setOpen((o) => !o)}
      whileTap={{ scale: 0.97 }}
      aria-pressed={open}
    >
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.span
            key="front"
            className="sw-card__face"
            initial={{ rotateY: -90 }}
            animate={{ rotateY: 0 }}
            exit={{ rotateY: 90 }}
            transition={{ duration: 0.16 }}
          >
            {word ? (
              <>
                <span className="sw-card__label">{tr('yourWord')}</span>
                <span className="sw-card__word">{word[lang] ?? word.en}</span>
                <span className="sw-card__hint">{tr('wordHint')}</span>
              </>
            ) : (
              <>
                <Ghost size={44} strokeWidth={2.2} aria-hidden />
                <span className="sw-card__word sw-card__word--small">{tr('youAreMrWhite')}</span>
                <span className="sw-card__hint">{tr('mrWhiteHint')}</span>
              </>
            )}
            <span className="sw-card__tap">{tr('tapToHide')}</span>
          </motion.span>
        ) : (
          <motion.span
            key="back"
            className="sw-card__face sw-card__face--back"
            initial={{ rotateY: 90 }}
            animate={{ rotateY: 0 }}
            exit={{ rotateY: -90 }}
            transition={{ duration: 0.16 }}
          >
            <VenetianMask size={52} strokeWidth={2} aria-hidden />
            <span className="sw-card__tap">{tr('tapToSee')}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/** A grid of players to pick from. */
function SeatGrid({
  view,
  ids,
  selected,
  onPick,
  disabled = [],
  marks = [],
  tr,
}: {
  view: View;
  ids: string[];
  selected?: string | null;
  onPick?: (id: string) => void;
  disabled?: string[];
  /** Players shown with a check badge (e.g. already voted). */
  marks?: string[];
  tr: Tr;
}) {
  return (
    <ul className="sw-seats">
      {ids.map((id) => {
        const seat = seatOf(view, id);
        if (!seat) return null;
        const off = !onPick || disabled.includes(id);
        return (
          <li key={id}>
            <motion.button
              type="button"
              className={`sw-seat ${selected === id ? 'is-selected' : ''}`}
              disabled={off}
              onClick={() => onPick?.(id)}
              whileTap={off ? undefined : { scale: 0.92 }}
            >
              <span className="sw-seat__avatar">
                <Avatar avatar={seat.avatar} name={seat.name} size={60} />
                {marks.includes(id) && (
                  <span className="sw-seat__mark" aria-hidden>
                    <Check size={14} strokeWidth={3.4} />
                  </span>
                )}
              </span>
              <span className="sw-seat__name">
                {seat.name}
                {id === view.me && <em>{tr('you')}</em>}
              </span>
            </motion.button>
          </li>
        );
      })}
    </ul>
  );
}

/** Who voted for whom in the last count. */
function Tally({ view, votes, tr }: { view: View; votes: Record<string, string>; tr: Tr }) {
  const counts = [...tally(votes).entries()].sort((a, b) => b[1] - a[1]);
  return (
    <ul className="sw-tally">
      {counts.map(([target, n]) => {
        const seat = seatOf(view, target);
        if (!seat) return null;
        const from = Object.keys(votes).filter((v) => votes[v] === target);
        return (
          <li key={target}>
            <Avatar avatar={seat.avatar} name={seat.name} size={36} />
            <span className="sw-tally__name">{seat.name}</span>
            <span className="sw-tally__from">
              {from.map((v) => {
                const s = seatOf(view, v);
                return s ? <Avatar key={v} avatar={s.avatar} name={s.name} size={22} /> : null;
              })}
            </span>
            <b className="sw-tally__count">{n === 1 ? tr('vote1') : tr('votes', { n })}</b>
          </li>
        );
      })}
    </ul>
  );
}

/** "You're out" / "You're watching" / the room player's own card. */
function MyCard({ view, lang, tr }: { view: View; lang: Lang; tr: Tr }) {
  if (!view.mine) return null;
  if (view.mine.kind === 'spectator') return <p className="sw-note">{tr('spectating')}</p>;
  const out = view.me != null && !view.alive.includes(view.me);
  return (
    <>
      {out && <p className="sw-note">{tr('youreOut')}</p>}
      <WordCard word={view.mine.kind === 'word' ? view.mine.word : null} lang={lang} tr={tr} />
    </>
  );
}

/* ------------------------------------------------------------------------- */
/* Pass the phone (one phone only)                                            */
/* ------------------------------------------------------------------------- */

function DealScreen({ view, lang, act, peek, tr }: ScreenProps) {
  const [showing, setShowing] = useState(false);
  const seat = view.seats[view.dealIndex];
  if (!seat || !peek) return null;
  const last = view.dealIndex === view.seats.length - 1;

  if (!showing) {
    return (
      <>
        <div className="sw-pass">
          <p className="display-sub">{tr('passTo')}</p>
          <motion.span initial={{ scale: 0.4, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 14 }}>
            <Avatar avatar={seat.avatar} name={seat.name} size={120} />
          </motion.span>
          <h1 className="display-title">{seat.name}</h1>
          <p className="sw-progress">
            {view.dealIndex + 1}/{view.seats.length}
          </p>
        </div>
        <Footer>
          <CtaButton icon={ArrowRight} onClick={() => setShowing(true)}>
            {tr('imReady', { name: seat.name })}
          </CtaButton>
        </Footer>
      </>
    );
  }

  return (
    <>
      <Heading title={seat.name} />
      <WordCard word={peek(seat.id)} lang={lang} tr={tr} />
      <Footer>
        <CtaButton icon={last ? Check : ArrowRight} onClick={() => act({ k: 'dealNext' })}>
          {last ? tr('lastOne') : tr('hidePass')}
        </CtaButton>
      </Footer>
    </>
  );
}

/* ------------------------------------------------------------------------- */
/* Clues                                                                      */
/* ------------------------------------------------------------------------- */

function CluesScreen({ view, lang, local, canDrive, hostName, act, peek, tr }: ScreenProps) {
  const [forgot, setForgot] = useState(false);
  const [peekId, setPeekId] = useState<string | null>(null);
  const closeForgot = () => {
    setForgot(false);
    setPeekId(null);
  };

  return (
    <>
      <Heading title={tr('cluesTitle')} sub={tr('cluesSub')} />
      <MyCard view={view} lang={lang} tr={tr} />

      <ol className="sw-order">
        {view.order.map((id, i) => {
          const seat = seatOf(view, id);
          if (!seat) return null;
          return (
            <motion.li key={id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
              <span className="sw-order__n">{i + 1}</span>
              <Avatar avatar={seat.avatar} name={seat.name} size={40} />
              <span className="sw-order__name">{seat.name}</span>
            </motion.li>
          );
        })}
      </ol>

      {local && peek && (
        <button type="button" className="chip-btn" onClick={() => setForgot(true)}>
          <CircleHelp size={18} strokeWidth={2.4} aria-hidden /> {tr('forgot')}
        </button>
      )}

      <Footer>
        {canDrive ? (
          <CtaButton icon={Vote} onClick={() => act({ k: 'startVote' })}>
            {tr('startVote')}
          </CtaButton>
        ) : (
          <Waiting>{tr('waitVote', { name: hostName })}</Waiting>
        )}
      </Footer>

      {peek && (
        <Sheet open={forgot} onClose={closeForgot}>
          <div className="confirm">
            {peekId ? (
              <>
                <p className="confirm__text">{seatOf(view, peekId)?.name}</p>
                <WordCard word={peek(peekId)} lang={lang} tr={tr} />
              </>
            ) : (
              <>
                <p className="confirm__text">{tr('whoAreYou')}</p>
                <SeatGrid view={view} ids={view.alive} onPick={setPeekId} tr={tr} />
              </>
            )}
            <CtaButton variant="ghost" onClick={closeForgot}>
              {tr('close')}
            </CtaButton>
          </div>
        </Sheet>
      )}
    </>
  );
}

/* ------------------------------------------------------------------------- */
/* Vote                                                                       */
/* ------------------------------------------------------------------------- */

function VoteScreen(props: ScreenProps) {
  return props.local ? <LocalVote {...props} /> : <RoomVote {...props} />;
}

function LocalVote({ view, act, tr }: ScreenProps) {
  const [target, setTarget] = useState<string | null>(null);
  const seat = seatOf(view, target);
  return (
    <>
      <Heading title={tr('localVoteTitle')} sub={tr('localVoteSub')} />
      <SeatGrid view={view} ids={view.alive} selected={target} onPick={setTarget} tr={tr} />
      <Sheet open={!!seat} onClose={() => setTarget(null)}>
        {seat && (
          <div className="confirm">
            <Avatar avatar={seat.avatar} name={seat.name} size={72} />
            <p className="confirm__text">{tr('eliminateConfirm', { name: seat.name })}</p>
            <CtaButton icon={UserX} onClick={() => act({ k: 'eliminate', target: seat.id })}>
              {tr('eliminate')}
            </CtaButton>
            <CtaButton variant="ghost" onClick={() => setTarget(null)}>
              {tr('cancel')}
            </CtaButton>
          </div>
        )}
      </Sheet>
    </>
  );
}

function RoomVote({ view, lang, canDrive, act, tr }: ScreenProps) {
  const me = view.me;
  const canVote = !!me && view.voters.includes(me);
  const tie = view.revote > 0;
  const missing = view.voters.length - view.voted.length;

  return (
    <>
      <Heading title={tie ? tr('tieTitle') : tr('voteTitle')} sub={tie ? tr('tieSub') : canVote ? tr('voteSub') : undefined} />
      {tie && view.lastVotes && <Tally view={view} votes={view.lastVotes} tr={tr} />}
      {!canVote && <MyCard view={view} lang={lang} tr={tr} />}

      <SeatGrid
        view={view}
        ids={view.candidates}
        selected={view.myVote}
        onPick={canVote && me ? (target) => act({ k: 'vote', voter: me, target }) : undefined}
        disabled={me ? [me] : []}
        marks={view.voted}
        tr={tr}
      />

      <div className="sw-voted">
        <p className="sw-progress">{tr('voted', { n: view.voted.length, total: view.voters.length })}</p>
        <ul className="sw-voted__list">
          {view.voters.map((id) => {
            const seat = seatOf(view, id);
            return seat ? (
              <li key={id} className={view.voted.includes(id) ? 'is-done' : ''}>
                <Avatar avatar={seat.avatar} name={seat.name} size={30} />
              </li>
            ) : null;
          })}
        </ul>
        {canVote && view.myVote && <p className="muted">{tr('youVoted')}</p>}
      </div>

      {canDrive && view.voted.length > 0 && missing > 0 && (
        <Footer>
          <CtaButton variant="ghost" icon={SkipForward} onClick={() => act({ k: 'count' })}>
            {tr('countNow')}
          </CtaButton>
        </Footer>
      )}
    </>
  );
}

/* ------------------------------------------------------------------------- */
/* Reveal                                                                     */
/* ------------------------------------------------------------------------- */

function RevealScreen({ view, local, canDrive, hostName, act, tr }: ScreenProps) {
  const seat = seatOf(view, view.out);
  const role = view.out ? view.revealed[view.out] : undefined;
  if (!seat || !role) return null;
  const isWhite = role === 'mrwhite';
  const waitingGuess = isWhite && !view.guess;
  const title = tr(role === 'civilian' ? 'wasCivilian' : role === 'imposter' ? 'wasImposter' : 'wasMrWhite', { name: seat.name });

  return (
    <>
      <div className="sw-reveal">
        <motion.span
          className="sw-reveal__avatar"
          initial={{ scale: 0.3, rotate: -25 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 13 }}
        >
          <Avatar avatar={seat.avatar} name={seat.name} size={120} />
          <motion.span
            className="sw-reveal__sticker"
            initial={{ scale: 0, rotate: 30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.35, type: 'spring', stiffness: 400, damping: 12 }}
          >
            <RoleSticker role={role} tr={tr} tilt={8} />
          </motion.span>
        </motion.span>
        <h1 className="display-title">{title}</h1>
      </div>

      {view.lastVotes && <Tally view={view} votes={view.lastVotes} tr={tr} />}

      {isWhite && (
        <GuessBlock view={view} local={local} canDrive={canDrive} name={seat.name} act={act} tr={tr} />
      )}

      <Footer>
        {canDrive ? (
          <CtaButton icon={view.pendingWinner && !waitingGuess ? Trophy : ArrowRight} disabled={waitingGuess} onClick={() => act({ k: 'next' })}>
            {view.pendingWinner || view.guess?.correct ? tr('seeResults') : tr('nextRound')}
          </CtaButton>
        ) : (
          !waitingGuess && <Waiting>{tr('waitNext', { name: hostName })}</Waiting>
        )}
      </Footer>
    </>
  );
}

function GuessBlock({
  view,
  local,
  canDrive,
  name,
  act,
  tr,
}: {
  view: View;
  local: boolean;
  canDrive: boolean;
  name: string;
  act: (a: Action) => void;
  tr: Tr;
}) {
  const [text, setText] = useState('');
  const guess = view.guess;

  if (guess) {
    return (
      <motion.p
        className={`sw-guess-result ${guess.correct ? 'is-right' : ''}`}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 14 }}
      >
        {!guess.text ? tr('guessSkipped') : guess.correct ? tr('guessRight', { word: guess.text }) : tr('guessWrong', { word: guess.text })}
      </motion.p>
    );
  }

  const mine = local || view.me === view.out;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) act({ k: 'guess', text });
  };

  return (
    <div className="sw-guess">
      <h2 className="sw-guess__title">{tr('guessTitle')}</h2>
      {mine ? (
        <form className="sw-guess__form" onSubmit={submit}>
          <p className="muted">{local ? tr('guessLocal', { name }) : tr('guessSub')}</p>
          <input
            className="sw-guess__input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={tr('guessPlaceholder')}
            maxLength={40}
            autoComplete="off"
            autoCapitalize="off"
            enterKeyHint="send"
            autoFocus={!local}
          />
          <CtaButton type="submit" icon={Send} disabled={!text.trim()}>
            {tr('guessSend')}
          </CtaButton>
        </form>
      ) : (
        <Waiting>{tr('guessWaiting', { name })}</Waiting>
      )}
      {canDrive && !local && (
        <CtaButton variant="ghost" icon={SkipForward} onClick={() => act({ k: 'skipGuess' })}>
          {tr('skipGuess')}
        </CtaButton>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------- */
/* Game over                                                                  */
/* ------------------------------------------------------------------------- */

function OverScreen({ view, lang, canDrive, onAgain, onExit, tr }: ScreenProps) {
  const winner = view.winner ?? 'civilians';
  const title = { civilians: tr('winCivilians'), infiltrators: tr('winInfiltrators'), mrwhite: tr('winMrWhite') }[winner];
  const sub = { civilians: tr('winCiviliansSub'), infiltrators: tr('winInfiltratorsSub'), mrwhite: tr('winMrWhiteSub') }[winner];
  const word = (w: Localized | undefined) => (w ? (w[lang] ?? w.en) : '');
  const winners = (role: Role) => (winner === 'civilians' ? role === 'civilian' : winner === 'mrwhite' ? role === 'mrwhite' : role !== 'civilian');

  return (
    <>
      <div className={`sw-banner sw-banner--${winner}`}>
        <motion.span
          className="sw-banner__icon"
          initial={{ scale: 0, rotate: -40 }}
          animate={{ scale: 1, rotate: [0, -8, 8, 0] }}
          transition={{ scale: { type: 'spring', stiffness: 300, damping: 12 }, rotate: { duration: 0.9, delay: 0.3 } }}
        >
          <Trophy size={56} strokeWidth={2.2} aria-hidden />
        </motion.span>
        <h1 className="display-title">{title}</h1>
        <p className="muted">{sub}</p>
      </div>

      {view.words && (
        <dl className="sw-words">
          <div>
            <dt>{tr('civilianWord')}</dt>
            <dd>{word(view.words.civilian)}</dd>
          </div>
          <div>
            <dt>{tr('imposterWord')}</dt>
            <dd>{word(view.words.imposter)}</dd>
          </div>
        </dl>
      )}

      <ul className={`sw-roles sw-roles--${winner}`}>
        {view.seats.map((s, i) => {
          const role = view.revealed[s.id];
          if (!role) return null;
          return (
            <motion.li
              key={s.id}
              className={winners(role) ? 'is-winner' : ''}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.05 }}
            >
              <span className={view.alive.includes(s.id) ? '' : 'sw-dim'}>
                <Avatar avatar={s.avatar} name={s.name} size={40} />
              </span>
              <span className="sw-roles__name">{s.name}</span>
              <span className="sw-roles__word">
                {role === 'mrwhite' ? '—' : word(role === 'imposter' ? view.words?.imposter : view.words?.civilian)}
              </span>
              <RoleSticker role={role} tr={tr} tilt={0} />
            </motion.li>
          );
        })}
      </ul>

      <Footer>
        {canDrive ? (
          <div className="sw-footer__stack">
            <CtaButton icon={RotateCcw} onClick={onAgain}>
              {tr('playAgain')}
            </CtaButton>
            <CtaButton variant="ghost" icon={ArrowLeft} onClick={onExit}>
              {tr('backToLobby')}
            </CtaButton>
          </div>
        ) : (
          <Waiting>{tr('waitHost')}</Waiting>
        )}
      </Footer>
    </>
  );
}
