import { Lock, LockOpen, Play, Radio, Settings, UserX } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Avatar, PlayerSlots, type SlotPlayer } from '../components/Avatar';
import { Brand } from '../components/Brand';
import { CategorySwitch } from '../components/CategorySwitch';
import { CategoryTitle } from '../components/CategoryTitle';
import { GamePicker } from '../components/GamePicker';
import { OptionsEditor } from '../components/OptionsEditor';
import { RoomCodeCard } from '../components/RoomCodeCard';
import { Shape, type ShapeKind } from '../components/Shapes';
import { StartBar } from '../components/StartBar';
import { TiltCard } from '../components/TiltCard';
import { CtaButton, IconButton, Screen, SectionLabel, Spinner, Sticker, TopBar } from '../components/ui';
import { defaultOptions, gamesFor } from '../games/registry';
import { AVATAR_COLORS } from '../lib/avatars';
import { useI18n } from '../lib/i18n';
import { CATEGORY_COLOR, palette } from '../lib/palette';

/**
 * Every UI component on one page, for design work (export to Figma, review).
 * Dev only: open `#/design` while `npm run dev` runs. Not in the production build.
 */
export function Showcase() {
  const { t } = useI18n();
  const party = gamesFor('party', 'room');
  const board = gamesFor('board', 'room');
  const withOptions = [...party, ...board].find((g) => g.options.length >= 2) ?? party[0];
  const [options, setOptions] = useState(() => defaultOptions(withOptions));

  const players: SlotPlayer[] = [
    { id: 'a', name: 'Hana', avatar: { color: palette.yellow, icon: 'turtle' }, isHost: true, connected: true },
    { id: 'b', name: 'Leo', avatar: { color: palette.blue, icon: 'squirrel' }, connected: true },
    { id: 'c', name: 'Mia', avatar: { color: palette.pink, icon: 'cat' }, connected: false },
  ];

  return (
    <Screen accent={CATEGORY_COLOR.party} className="showcase">
      <TopBar title={<span className="topbar__category">Components</span>} />

      <Group name="Colors">
        <div className="showcase__row">
          {Object.entries(palette).map(([name, color]) => (
            <figure key={name} className="showcase__swatch">
              <span style={{ background: color }} />
              <figcaption>
                {name}
                <br />
                {color}
              </figcaption>
            </figure>
          ))}
        </div>
      </Group>

      <Group name="Type">
        <div className="showcase__stack">
          <Brand />
          <h1 className="shout">{t('lobby.whosPlaying')}</h1>
          <CategoryTitle text={t('home.party')} />
          <SectionLabel end={<span className="count"><b>3</b>/8</span>}>{t('lobby.players')}</SectionLabel>
          <p>Body text: {t('room.keepOpen')}</p>
          <p className="muted">{t('lobby.addHint')}</p>
        </div>
      </Group>

      <Group name="Category cards">
        <div className="showcase__cards">
          <TiltCard tilt={3.5} color={CATEGORY_COLOR.party} onClick={() => {}}>
            <span className="tilt-card__label">{t('home.party')}</span>
          </TiltCard>
          <TiltCard tilt={-2} color={CATEGORY_COLOR.board} onClick={() => {}}>
            <span className="tilt-card__label">{t('home.board')}</span>
          </TiltCard>
          <TiltCard tilt={1} color={CATEGORY_COLOR.solo} onClick={() => {}}>
            <span className="tilt-card__label">{t('home.solo')}</span>
          </TiltCard>
        </div>
      </Group>

      <Group name="Buttons">
        <div className="showcase__stack showcase__narrow">
          <CtaButton icon={Radio}>{t('profile.create')}</CtaButton>
          <CtaButton icon={Play} disabled>
            {t('lobby.pickGame')}
          </CtaButton>
          <CtaButton variant="ghost">{t('common.cancel')}</CtaButton>
        </div>
        <div className="showcase__row">
          <IconButton icon={LockOpen} label="Lock" />
          <IconButton icon={Lock} label="Unlock" active />
          <IconButton icon={Settings} label="Settings" />
          <CategorySwitch value="party" onChange={() => {}} />
          <CategorySwitch value="board" onChange={() => {}} />
        </div>
      </Group>

      <Group name="Small bits">
        <div className="showcase__row">
          <Sticker>Soon</Sticker>
          <Sticker color={palette.yellow} tilt={5}>
            New
          </Sticker>
          <span className="tag">{t('room.locked')}</span>
          <span className="code-chip">ABCD</span>
          <Spinner />
        </div>
      </Group>

      <Group name="Avatars">
        <div className="showcase__row">
          <Avatar avatar={{ color: palette.yellow, icon: 'turtle' }} name="Hana" host />
          <Avatar avatar={{ color: palette.blue, icon: 'squirrel' }} name="Leo" />
          <Avatar avatar={{ color: palette.pink, icon: 'cat' }} name="Mia" offline />
          {AVATAR_COLORS.slice(0, 6).map((c, i) => (
            <Avatar key={c} avatar={{ color: c }} name={'ABCDEF'[i]} size={40} />
          ))}
        </div>
        <PlayerSlots players={players} slots={6} me="a" />
      </Group>

      <Group name="Room code">
        <div className="showcase__narrow">
          <RoomCodeCard code="ABCD" />
        </div>
      </Group>

      <Group name="Game picker + options">
        <GamePicker
          titleEnd={<CategorySwitch value="party" onChange={() => {}} />}
          games={party}
          selected={withOptions}
          options={options}
          playerCount={3}
          onSelect={() => {}}
          onOptionChange={(k, v) => setOptions((o) => ({ ...o, [k]: v }))}
        />
      </Group>

      <Group name="Options (all kinds)">
        <OptionsEditor specs={oneOfEachKind([...party, ...board].flatMap((g) => g.options))} values={{}} onChange={() => {}} />
      </Group>

      <Group name="Start bar">
        <div className="showcase__stack showcase__narrow">
          <StartBar game={undefined} playerCount={3} onStart={() => {}} />
          <StartBar game={withOptions} playerCount={1} onStart={() => {}} />
          <StartBar game={withOptions} playerCount={withOptions.players.min} onStart={() => {}} extra={<IconButton icon={LockOpen} label="Lock" />} />
        </div>
      </Group>

      <Group name="Shapes">
        <div className="showcase__row">
          {(['flower', 'burst', 'pill', 'squiggle', 'dot'] as ShapeKind[]).map((k, i) => (
            <Shape key={k} kind={k} color={[palette.red, palette.yellow, palette.periwinkle, palette.green, palette.pink][i]} size={88} />
          ))}
        </div>
      </Group>

      <Group name="Sheet (confirm)">
        <div className="sheet showcase__sheet">
          <div className="confirm">
            <Avatar avatar={{ color: palette.blue, icon: 'squirrel' }} name="Leo" size={72} />
            <p className="confirm__text">{t('room.kick', { name: 'Leo' })}</p>
            <CtaButton icon={UserX}>{t('room.kickAction')}</CtaButton>
            <CtaButton variant="ghost">{t('common.cancel')}</CtaButton>
          </div>
        </div>
      </Group>
    </Screen>
  );
}

function oneOfEachKind<T extends { type: string; display?: string }>(specs: T[]): T[] {
  const seen = new Set<string>();
  return specs.filter((s) => {
    const k = s.type + (s.display ?? '');
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function Group({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section className="showcase__group" data-figma-name={name}>
      <h2 className="showcase__title">{name}</h2>
      {children}
    </section>
  );
}
