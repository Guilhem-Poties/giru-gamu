import { motion } from 'motion/react';
import { useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { AVATAR_COLORS, AVATAR_ICONS, randomAvatar } from '../lib/avatars';
import { useI18n } from '../lib/i18n';
import { deviceId, storage } from '../lib/storage';
import { CODE_LENGTH, normalizeCode } from '../net/protocol';
import type { AvatarSpec } from '../games/types';
import { Avatar } from './Avatar';
import { CtaButton } from './ui';
import type { LucideIcon } from 'lucide-react';

export interface Profile {
  id: string;
  name: string;
  avatar: Required<AvatarSpec>;
}

/** The last name/avatar used on this device, so returning players skip typing. */
export function loadProfile(): Profile {
  const saved = storage.get<Partial<Profile> | null>('profile', null);
  const avatar = saved?.avatar?.icon && AVATAR_ICONS[saved.avatar.icon] ? saved.avatar : randomAvatar();
  return { id: deviceId(), name: saved?.name ?? '', avatar };
}

/** Name + avatar picker, used by the host before opening a room and by guests to join. */
export function ProfileForm({
  title,
  subtitle,
  submitLabel,
  submitIcon,
  askCode,
  initialCode = '',
  onSubmit,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  submitLabel: string;
  submitIcon?: LucideIcon;
  askCode?: boolean;
  initialCode?: string;
  onSubmit: (profile: Profile, code: string) => void;
}) {
  const { t } = useI18n();
  const [profile, setProfile] = useState(loadProfile);
  const [code, setCode] = useState(normalizeCode(initialCode));
  const name = profile.name.trim();
  const ready = name.length > 0 && (!askCode || code.length === CODE_LENGTH);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const final = { ...profile, name };
    storage.set('profile', { name: final.name, avatar: final.avatar });
    onSubmit(final, code);
  };

  const setAvatar = (patch: Partial<AvatarSpec>) => setProfile((p) => ({ ...p, avatar: { ...p.avatar, ...patch } }));

  return (
    <form className="profile-form" onSubmit={submit}>
      <div className="profile-form__head">
        <motion.div
          key={`${profile.avatar.icon}-${profile.avatar.color}`}
          initial={{ scale: 0.6, rotate: -15 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 500, damping: 15 }}
        >
          <Avatar avatar={profile.avatar} name={profile.name} size={96} />
        </motion.div>
        <h1 className="display-title">{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>

      {askCode && (
        <label className="field">
          <span className="field__label">{t('profile.code')}</span>
          <input
            className="input input--code"
            value={code}
            onChange={(e) => setCode(normalizeCode(e.target.value))}
            placeholder="ABCD"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={CODE_LENGTH}
            aria-label={t('profile.code')}
          />
        </label>
      )}

      <label className="field">
        <span className="field__label">{t('profile.name')}</span>
        <input
          className="input"
          value={profile.name}
          onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value.slice(0, 16) }))}
          placeholder={t('profile.namePlaceholder')}
          autoComplete="nickname"
          enterKeyHint="go"
          maxLength={16}
        />
      </label>

      <fieldset className="field">
        <legend className="field__label">{t('profile.avatar')}</legend>
        <div className="avatar-picker">
          {Object.entries(AVATAR_ICONS).map(([key, Icon]) => (
            <button
              key={key}
              type="button"
              className="avatar-picker__icon"
              aria-pressed={profile.avatar.icon === key}
              aria-label={key}
              onClick={() => setAvatar({ icon: key })}
              style={{ '--avatar-color': profile.avatar.color } as CSSProperties}
            >
              <Icon size={26} strokeWidth={2.2} aria-hidden />
            </button>
          ))}
        </div>
        <div className="color-picker">
          {AVATAR_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className="color-picker__swatch"
              aria-pressed={profile.avatar.color === c}
              aria-label={c}
              style={{ background: c }}
              onClick={() => setAvatar({ color: c })}
            />
          ))}
        </div>
      </fieldset>

      <div className="sticky-cta">
        <CtaButton type="submit" icon={submitIcon} disabled={!ready}>
          {submitLabel}
        </CtaButton>
      </div>
    </form>
  );
}
