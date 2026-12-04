'use strict';

// Menú de pausa: Reanudar, Reiniciar, Ver controles y Nivel inicial.
// Se carga ANTES de game.js (game.js llama a getStartLevel() en init());
// el resto solo se usa desde eventos, cuando game.js ya está cargado.

const START_LEVEL_MIN = 1;
const START_LEVEL_MAX = 10;
const START_LEVEL_KEY = 'startLevel';

const pauseMenu = document.getElementById('pause-menu');
const pauseMain = document.getElementById('pause-main');
const pauseControls = document.getElementById('pause-controls');
const resumeBtn = document.getElementById('resume-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');
const controlsBtn = document.getElementById('controls-btn');
const controlsBackBtn = document.getElementById('controls-back-btn');
const startLevelSelect = document.getElementById('start-level');

let menuOpen = false;
let suppressRepeat = false; // ignora teclas mantenidas desde el menú al reanudar

function clampLevel(n) {
  n = parseInt(n, 10);
  if (!Number.isFinite(n)) return START_LEVEL_MIN;
  return Math.min(START_LEVEL_MAX, Math.max(START_LEVEL_MIN, n));
}

function getStartLevel() {
  let saved = null;
  try { saved = localStorage.getItem(START_LEVEL_KEY); } catch (e) {}
  return clampLevel(saved);
}

for (let i = START_LEVEL_MIN; i <= START_LEVEL_MAX; i++) {
  const opt = document.createElement('option');
  opt.value = String(i);
  opt.textContent = String(i);
  startLevelSelect.appendChild(opt);
}
startLevelSelect.value = String(getStartLevel());

startLevelSelect.addEventListener('change', () => {
  const lvl = clampLevel(startLevelSelect.value);
  try { localStorage.setItem(START_LEVEL_KEY, String(lvl)); } catch (e) {}
});

function showView(view) {
  const controls = view === 'controls';
  pauseMain.classList.toggle('hidden', controls);
  pauseControls.classList.toggle('hidden', !controls);
  (controls ? controlsBackBtn : resumeBtn).focus();
}

function openPauseMenu() {
  if (menuOpen || gameOver || !current) return; // !current: pantalla de inicio
  setPaused(true);
  menuOpen = true;
  startLevelSelect.value = String(getStartLevel());
  pauseMenu.classList.remove('hidden');
  showView('main');
}

function closePauseMenu() {
  if (!menuOpen) return;
  menuOpen = false;
  pauseMenu.classList.add('hidden');
  // quitar el foco para que Espacio/Enter no reactiven botones del menú
  if (document.activeElement && document.activeElement !== document.body) {
    document.activeElement.blur();
  }
}

function resumeGame() {
  closePauseMenu();
  suppressRepeat = true;
  setPaused(false);
}

function restartFromMenu() {
  closePauseMenu();
  suppressRepeat = true;
  init();
}

function moveFocus(dir) {
  const view = pauseControls.classList.contains('hidden') ? pauseMain : pauseControls;
  const items = Array.from(view.querySelectorAll('button, select'));
  if (!items.length) return;
  const idx = items.indexOf(document.activeElement);
  const nextIdx = idx < 0 ? 0 : (idx + dir + items.length) % items.length;
  items[nextIdx].focus();
}

// Fase de captura en window: se ejecuta antes que el listener de game.js
window.addEventListener('keydown', e => {
  const isPauseKey = e.code === 'KeyP' || e.code === 'Escape';

  if (!menuOpen) {
    if (suppressRepeat) {
      if (e.repeat) { e.stopPropagation(); e.preventDefault(); return; }
      suppressRepeat = false;
    }
    if (isPauseKey && !gameOver && current) {
      e.stopPropagation();
      e.preventDefault();
      if (!e.repeat) openPauseMenu();
    }
    return;
  }

  // Menú abierto: ninguna tecla llega al juego
  e.stopPropagation();
  if (isPauseKey) {
    e.preventDefault();
    if (e.repeat) return;
    // Esc en el selector solo cierra el desplegable / sale de él
    if (e.code === 'Escape' && e.target === startLevelSelect) { resumeBtn.focus(); return; }
    if (e.code === 'Escape' && !pauseControls.classList.contains('hidden')) showView('main');
    else resumeGame();
    return;
  }
  // En el selector, las flechas cambian el nivel (comportamiento nativo)
  if ((e.code === 'ArrowDown' || e.code === 'ArrowUp') && e.target !== startLevelSelect) {
    e.preventDefault();
    moveFocus(e.code === 'ArrowDown' ? 1 : -1);
  } else if (e.code === 'Tab') {
    // mantener el foco dentro del menú
    e.preventDefault();
    moveFocus(e.shiftKey ? -1 : 1);
  } else if (e.code === 'Space' && !pauseMenu.contains(e.target)) {
    e.preventDefault(); // sin foco en el menú: no desplazar la página
  }
}, true);

resumeBtn.addEventListener('click', resumeGame);
pauseRestartBtn.addEventListener('click', restartFromMenu);
controlsBtn.addEventListener('click', () => showView('controls'));
controlsBackBtn.addEventListener('click', () => showView('main'));
