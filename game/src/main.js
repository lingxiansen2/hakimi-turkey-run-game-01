import { AssetLoader } from './assets.js';
import { SoundEngine } from './audio.js';
import { TurkeyEscapeGame } from './engine.js';
import { InputController } from './input.js';
import { GameRenderer } from './renderer.js';

async function bootGame() {
  const canvas = document.getElementById('game-canvas');
  const ui = {
    screenTitle: document.getElementById('screen-title'),
    screenPause: document.getElementById('screen-pause'),
    screenEnd: document.getElementById('screen-end'),
    titleBestScore: document.getElementById('title-best-score'),
    endRibbon: document.getElementById('end-ribbon'),
    endHeading: document.getElementById('end-heading'),
    endFlavour: document.getElementById('end-flavour'),
    statScore: document.getElementById('stat-score'),
    statDistance: document.getElementById('stat-distance'),
    statParries: document.getElementById('stat-parries'),
    statCombo: document.getElementById('stat-combo'),
    statGrade: document.getElementById('stat-grade'),
    statBest: document.getElementById('stat-best'),
    btnPlay: document.getElementById('btn-play'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnRestart: document.getElementById('btn-restart'),
    btnBackTitle: document.getElementById('btn-back-title'),
    btnMute: document.getElementById('btn-mute'),
    btnPause: document.getElementById('btn-pause'),
  };

  const assets = new AssetLoader();
  await assets.loadAll();

  const audio = new SoundEngine();
  const input = new InputController(canvas);
  const renderer = new GameRenderer(canvas, assets);
  const game = new TurkeyEscapeGame(renderer, input, audio, ui);

  ui.btnPlay.addEventListener('click', () => game.startRun());
  ui.btnResume.addEventListener('click', () => game.togglePause());
  ui.btnPauseRestart.addEventListener('click', () => game.startRun());
  ui.btnRestart.addEventListener('click', () => game.startRun());
  ui.btnBackTitle.addEventListener('click', () => game.backToTitle());
  ui.btnMute.addEventListener('click', () => game.toggleMute());
  ui.btnPause.addEventListener('click', () => game.togglePause());

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Enter' && (game.state.mode === 'title' || game.state.mode === 'escaped' || game.state.mode === 'caught')) {
      game.startRun();
    }
  });

  // Expose read-only test handle for automated browser verification
  window.__TURKEY_GAME__ = game;

  game.startLoop();
}

bootGame();
