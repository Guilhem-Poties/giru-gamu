import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, type LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useI18n } from '../lib/i18n';

/* ------------------------------------------------------------------ Screen */

/** Every page: sets the accent color and slides in/out. */
export function Screen({
  accent = '#ffffff',
  className = '',
  instant = false,
  children,
}: {
  accent?: string;
  className?: string;
  /** Skip the slide-in (e.g. right after the intro, where the title morphs instead). */
  instant?: boolean;
  children: ReactNode;
}) {
  return (
    <motion.main
      className={`screen ${className}`}
      style={{ '--accent': accent } as CSSProperties}
      initial={instant ? false : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.main>
  );
}

/* ------------------------------------------------------------------ Top bar */

export function TopBar({ onBack, title }: { onBack?: () => void; title?: ReactNode }) {
  const { t } = useI18n();
  return (
    <header className="topbar">
      <div className="topbar__side">
        {onBack && <IconButton icon={ArrowLeft} label={t('common.back')} onClick={onBack} />}
      </div>
      <div className="topbar__title">{title}</div>
      <div className="topbar__side topbar__side--end">
        <LangToggle />
      </div>
    </header>
  );
}

export function LangToggle() {
  const { lang, setLang } = useI18n();
  return (
    <div className="lang-toggle" role="group" aria-label="Language">
      {(['en', 'fr'] as const).map((l) => (
        <button
          key={l}
          type="button"
          className="lang-toggle__btn"
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
        >
          {lang === l && (
            <motion.span layoutId="lang-pill" className="lang-toggle__pill" transition={{ type: 'spring', bounce: 0.25, duration: 0.35 }} />
          )}
          <span className="lang-toggle__label">{l.toUpperCase()}</span>
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Buttons */

export function IconButton({
  icon: Icon,
  label,
  onClick,
  active,
  className = '',
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      className={`icon-btn ${active ? 'is-active' : ''} ${className}`}
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      whileTap={{ scale: 0.9 }}
    >
      <Icon size={22} strokeWidth={2.4} aria-hidden />
    </motion.button>
  );
}

/** The big primary call to action. */
export function CtaButton({
  children,
  icon: Icon,
  onClick,
  disabled,
  variant = 'primary',
  type = 'button',
}: {
  children: ReactNode;
  icon?: LucideIcon;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'ghost';
  type?: 'button' | 'submit';
}) {
  return (
    <motion.button
      type={type}
      className={`cta cta--${variant}`}
      onClick={onClick}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.97 }}
    >
      {Icon && <Icon size={22} strokeWidth={2.6} aria-hidden />}
      <span>{children}</span>
    </motion.button>
  );
}

/* ------------------------------------------------------------------ Bits */

/** A small tilted tag, like a sticker slapped on a card. */
export function Sticker({
  children,
  color = 'var(--accent)',
  tilt = -6,
  className = '',
}: {
  children: ReactNode;
  color?: string;
  tilt?: number;
  className?: string;
}) {
  return (
    <span className={`sticker ${className}`} style={{ background: color, rotate: `${tilt}deg` }}>
      {children}
    </span>
  );
}

export function SectionLabel({ children, end }: { children: ReactNode; end?: ReactNode }) {
  return (
    <div className="section-label">
      <h2>{children}</h2>
      {end && <span className="section-label__end">{end}</span>}
    </div>
  );
}

export function Spinner() {
  return (
    <span className="spinner" aria-hidden>
      <i />
      <i />
      <i />
    </span>
  );
}

/* ------------------------------------------------------------------ Sheet */

/** A bottom sheet for confirmations. */
export function Sheet({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="sheet-backdrop"
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="sheet"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
