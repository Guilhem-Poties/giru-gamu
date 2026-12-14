import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Avatar } from '../components/Avatar';
import { CtaButton, Sticker, TopBar } from '../components/ui';
import { useI18n } from '../lib/i18n';
import type { GameProps, OptionSpec, OptionValue } from './types';

/**
 * Stand-in for every game that isn't built yet. It receives exactly the props
 * a real game gets, so it doubles as a reference for the GameProps contract.
 */
export function ComingSoon({ game, players, options, isHost, mode, onExit }: GameProps) {
  const { l, t } = useI18n();
  const Icon = game.icon;

  const describe = (spec: OptionSpec, value: OptionValue | undefined): string => {
    const v = value ?? spec.default;
    if (spec.type === 'toggle') return v ? t('option.on') : t('option.off');
    if (spec.type === 'choice') {
      const choice = spec.choices.find((c) => c.value === String(v));
      return choice ? l(choice.label) : String(v);
    }
    return String(v);
  };

  return (
    <div className="coming-soon" style={{ '--game-color': game.color } as CSSProperties}>
      <TopBar />
      <motion.div
        className="coming-soon__icon"
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: [0, -6, 6, -3, 0] }}
        transition={{ scale: { type: 'spring', stiffness: 300, damping: 12 }, rotate: { duration: 1.2, delay: 0.3 } }}
      >
        <Icon size={72} strokeWidth={2} aria-hidden />
        <Sticker className="coming-soon__sticker" tilt={10}>
          {t('common.comingSoon')}
        </Sticker>
      </motion.div>

      <h1 className="display-title">{l(game.name)}</h1>
      <p className="coming-soon__oven">{t('stage.soonTitle')}</p>
      <p className="muted">{t('stage.soonBody')}</p>

      <div className="coming-soon__summary">
        {mode !== 'solo' && (
          <ul className="coming-soon__players">
            {players.map((p) => (
              <li key={p.id}>
                <Avatar avatar={p.avatar} name={p.name} size={40} host={mode === 'room' && p.isHost} />
                <span>{p.name}</span>
              </li>
            ))}
          </ul>
        )}
        <dl className="coming-soon__options">
          {game.options.map((spec) => (
            <div key={spec.key}>
              <dt>{l(spec.label)}</dt>
              <dd>{describe(spec, options[spec.key])}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="sticky-cta">
        {isHost ? (
          <CtaButton icon={ArrowLeft} onClick={onExit}>
            {t('stage.backToLobby')}
          </CtaButton>
        ) : (
          <p className="muted center">{t('stage.waitHost')}</p>
        )}
      </div>
    </div>
  );
}
