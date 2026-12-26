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

  const launchRace = (config: RaceLaunchConfig): void => {
    if (unmountGarage) {
      unmountGarage();
      unmountGarage = null;
    }
    if (activeGame) {
      activeGame.dispose();
      activeGame = null;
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
  };

  const showGarage = async (): Promise<void> => {
    if (activeGame) {
      activeGame.dispose();
      activeGame = null;
    }
    const { mountGarageScreen } = await import('./garage/garageScreen');
    unmountGarage = mountGarageScreen(app, {
      onStartRace: launchRace,
    });
  };

  // Optional direct-to-track screenshot mode (?shot=start|corner|farside&stats=1)
  if (params.get('shot')) {
    launchRace({
      mode: 'quick-race',
      playerVehicleId: 'roads-race-car-red',
      aiVehicleIds: ['roads-race-car-green', 'roads-race-car-orange', 'roads-race-car-white'],
      chaosGrid: false,
    });
  } else {
    void showGarage();
  }
}
