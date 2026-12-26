import './style.css';
import { MODEL_MANIFEST } from './assets/modelManifest';
import { modelLoader } from './assets/modelLoader';
import { createRaceGame } from './game/createRaceGame';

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
  const game = createRaceGame(app);
  game.start();

  app.innerHTML = `
    <div class="boot-status">
      <h1>Car Game — Asset Loader Ready</h1>
      <div class="boot-progress"><div id="bar"></div></div>
      <div class="boot-meta" id="meta">Manifest loaded: ${MODEL_MANIFEST.length} models</div>
      <a class="boot-link" href="?inspect=1">Open Model Inspector (?inspect=1)</a>
    </div>
  `;

  const bar = document.getElementById('bar');
  const meta = document.getElementById('meta');

  const unsubscribe = modelLoader.onProgress(({ loaded, total }) => {
    if (bar && total > 0) {
      bar.style.width = `${Math.min(100, Math.round((loaded / total) * 100))}%`;
    }
    if (meta) {
      meta.textContent = `Loaded ${loaded} / ${total} resource(s)`;
    }
  });

  void (async () => {
    try {
      const [raceCar, formulaCar] = await Promise.all([
        modelLoader.acquire('roads-race-car-red'),
        modelLoader.acquire('cars-race'),
      ]);
      if (meta) {
        meta.textContent =
          `Manifest: ${MODEL_MANIFEST.length} models | ` +
          `raceCarRed: ${raceCar.status} (${raceCar.wheelRig?.wheels.length ?? 0} wheels) | ` +
          `race: ${formulaCar.status} (${formulaCar.wheelRig?.wheels.length ?? 0} wheels)`;
      }
      if (bar) bar.style.width = '100%';
      raceCar.release();
      formulaCar.release();
    } finally {
      unsubscribe();
    }
  })();
}
