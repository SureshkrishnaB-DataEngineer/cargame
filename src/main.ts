import './style.css';
import { createRaceGame, type RaceGameHandle } from './game/createRaceGame';
import type { RaceLaunchConfig } from './garage/garageScreen';

const app = document.getElementById('app');
if (!app) {
  throw new Error('Missing #app container');
}

const params = new URLSearchParams(window.location.search);

if (params.get('inspect') === '1') {
  void import('./inspector/modelInspector').then(({ mountModelInspector }) => {
    mountModelInspector(app);
  });
} else {
  let unmountGarage: (() => void) | null = null;
  let activeGame: RaceGameHandle | null = null;

  const showGarage = async (): Promise<void> => {
    if (activeGame) {
      activeGame.dispose();
      activeGame = null;
    }
    const { mountGarageScreen } = await import('./garage/garageScreen');
    unmountGarage = mountGarageScreen(app, {
      onStartRace: (config: RaceLaunchConfig) => {
        if (unmountGarage) {
          unmountGarage();
          unmountGarage = null;
        }
        activeGame = createRaceGame(app, {
          mode: config.mode,
          playerVehicleId: config.playerVehicleId,
          aiVehicleIds: config.aiVehicleIds,
          onExitToGarage: () => {
            void showGarage();
          },
        });
        activeGame.start();
      },
    });
  };

  void showGarage();
}
