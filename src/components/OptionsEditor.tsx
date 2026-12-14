import { motion } from 'motion/react';
import { Minus, Plus } from 'lucide-react';
import { useId, type CSSProperties } from 'react';
import { useI18n } from '../lib/i18n';
import type { ChoiceOption, NumberOption, OptionSpec, OptionValue, OptionValues, ToggleOption } from '../games/types';

/** Renders any game's options schema. `readOnly` for guests watching the host. */
export function OptionsEditor({
  specs,
  values,
  onChange,
  readOnly,
}: {
  specs: OptionSpec[];
  values: OptionValues;
  onChange: (key: string, value: OptionValue) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="options">
      {specs.map((spec) => {
        const value = values[spec.key] ?? spec.default;
        const set = (v: OptionValue) => !readOnly && onChange(spec.key, v);
        switch (spec.type) {
          case 'choice':
            return spec.display === 'bubbles' ? (
              <Bubbles key={spec.key} spec={spec} value={String(value)} onChange={set} readOnly={readOnly} />
            ) : (
              <Segmented key={spec.key} spec={spec} value={String(value)} onChange={set} readOnly={readOnly} />
            );
          case 'number':
            return <Stepper key={spec.key} spec={spec} value={Number(value)} onChange={set} readOnly={readOnly} />;
          case 'toggle':
            return <Toggle key={spec.key} spec={spec} value={Boolean(value)} onChange={set} readOnly={readOnly} />;
        }
      })}
    </div>
  );
}

interface FieldProps<S, V> {
  spec: S;
  value: V;
  onChange: (v: V) => void;
  readOnly?: boolean;
}

function Segmented({ spec, value, onChange, readOnly }: FieldProps<ChoiceOption, string>) {
  const { l } = useI18n();
  const id = useId();
  return (
    <div className="option">
      <span className="option__label" id={id}>
        {l(spec.label)}
      </span>
      <div className="segmented" role="radiogroup" aria-labelledby={id}>
        {spec.choices.map((c) => {
          const on = c.value === value;
          return (
            <button
              key={c.value}
              type="button"
              role="radio"
              aria-checked={on}
              className="segmented__btn"
              disabled={readOnly && !on}
              onClick={() => onChange(c.value)}
            >
              {on && <motion.span layoutId={`${id}-pill`} className="segmented__pill" transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }} />}
              <span className="segmented__label">{l(c.label)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The round, overlapping picker from the "what kind of dares" reference. */
function Bubbles({ spec, value, onChange, readOnly }: FieldProps<ChoiceOption, string>) {
  const { l } = useI18n();
  const id = useId();
  const tilts = [-5, 4, -2, 6];
  return (
    <div className="option">
      <span className="option__label" id={id}>
        {l(spec.label)}
      </span>
      <div className="bubbles" role="radiogroup" aria-labelledby={id}>
        {spec.choices.map((c, i) => {
          const on = c.value === value;
          return (
            <motion.button
              key={c.value}
              type="button"
              role="radio"
              aria-checked={on}
              className="bubble"
              disabled={readOnly && !on}
              style={{ '--bubble-color': c.color ?? 'var(--accent)' } as CSSProperties}
              onClick={() => onChange(c.value)}
              animate={{ scale: on ? 1.08 : 0.92, rotate: on ? 0 : tilts[i % tilts.length] }}
              whileTap={readOnly ? undefined : { scale: 0.85 }}
              transition={{ type: 'spring', stiffness: 420, damping: 16 }}
            >
              {l(c.label)}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

function Stepper({ spec, value, onChange, readOnly }: FieldProps<NumberOption, number>) {
  const { l, t } = useI18n();
  const step = spec.step ?? 1;
  const clamp = (v: number) => Math.min(spec.max, Math.max(spec.min, v));
  return (
    <div className="option option--row">
      <span className="option__label">{l(spec.label)}</span>
      <div className="stepper">
        {!readOnly && (
          <motion.button type="button" className="stepper__btn" aria-label={t('option.less')} whileTap={{ scale: 0.85 }} disabled={value <= spec.min} onClick={() => onChange(clamp(value - step))}>
            <Minus size={20} strokeWidth={3} />
          </motion.button>
        )}
        <motion.output key={value} className="stepper__value" initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          {value}
        </motion.output>
        {!readOnly && (
          <motion.button type="button" className="stepper__btn" aria-label={t('option.more')} whileTap={{ scale: 0.85 }} disabled={value >= spec.max} onClick={() => onChange(clamp(value + step))}>
            <Plus size={20} strokeWidth={3} />
          </motion.button>
        )}
      </div>
    </div>
  );
}

function Toggle({ spec, value, onChange, readOnly }: FieldProps<ToggleOption, boolean>) {
  const { l, t } = useI18n();
  return (
    <label className="option option--row">
      <span className="option__text">
        <span className="option__label">{l(spec.label)}</span>
        {spec.hint && <span className="option__hint">{l(spec.hint)}</span>}
      </span>
      {readOnly ? (
        <span className="option__readonly">{value ? t('option.on') : t('option.off')}</span>
      ) : (
        <button type="button" role="switch" aria-checked={value} className="switch" onClick={() => onChange(!value)}>
          <motion.span className="switch__knob" layout transition={{ type: 'spring', stiffness: 600, damping: 30 }} />
        </button>
      )}
    </label>
  );
}
