import { ComingSoon } from '../games/ComingSoon';
import type { GameProps } from '../games/types';
import { Screen } from '../components/ui';

/** Mounts the selected game — or the "coming soon" stand-in until it exists. */
export function GameStage({ accent, ...props }: GameProps & { accent: string }) {
  const Game = props.game.component ?? ComingSoon;
  return (
    <Screen accent={accent} className="stage">
      <Game {...props} />
    </Screen>
  );
}
