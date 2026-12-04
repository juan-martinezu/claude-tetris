'use strict';

// ---- Skins visuales ----
// Se carga ANTES de game.js. Cada skin define drawBlock(context, px, py, size,
// color, look, colorIndex) y,
// opcionalmente, paletas propias por tema (dark/light). Si no tiene paletas
// (Retro, Pixel art) usa las del tema actual (THEMES de game.js).
// skinLook() devuelve { colors, grid, highlight, ghostAlpha } para el tema activo.

// Recorre un rectángulo con esquinas redondeadas (arcTo, sin depender de roundRect)
function roundedRectPath(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function drawRetroBlock(context, px, py, size, color, look) {
  context.fillStyle = color;
  context.fillRect(px + 1, py + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = look.highlight;
  context.fillRect(px + 1, py + 1, size - 2, 4);
}

function drawNeonBlock(context, px, py, size, color, look, colorIndex) {
  const s = size - 4;
  // halo exterior
  context.shadowColor = color;
  context.shadowBlur = size * 0.4;
  context.fillStyle = color;
  context.fillRect(px + 2, py + 2, s, s);
  // sin sombra para el resto (rejilla, icono de bomba, etc.)
  context.shadowBlur = 0;
  context.shadowColor = 'transparent';
  if (colorIndex === BOMB) return; // bloque lleno: el icono de bomba debe verse
  // núcleo oscuro + borde brillante: efecto tubo de neón
  context.fillStyle = 'rgba(0,0,0,0.55)';
  context.fillRect(px + 5, py + 5, s - 6, s - 6);
  context.fillStyle = 'rgba(255,255,255,0.18)';
  context.fillRect(px + 5, py + 5, s - 6, 2);
}

function drawPastelBlock(context, px, py, size, color) {
  const s = size - 3;
  const r = size * 0.25;
  context.fillStyle = color;
  roundedRectPath(context, px + 1.5, py + 1.5, s, s, r);
  context.fill();
  // brillo suave arriba
  context.fillStyle = 'rgba(255,255,255,0.4)';
  roundedRectPath(context, px + size * 0.22, py + size * 0.14, size * 0.4, size * 0.16, size * 0.08);
  context.fill();
  // borde sutil
  context.strokeStyle = 'rgba(0,0,0,0.08)';
  context.lineWidth = 1;
  roundedRectPath(context, px + 1.5, py + 1.5, s, s, r);
  context.stroke();
}

// Rejilla de 7×7 "píxeles" sobre el bloque: bisel + brillo + trama
const PIXEL_GRID = 7;
function drawPixelBlock(context, px, py, size, color) {
  const s = size - 2;
  const u = s / PIXEL_GRID;
  const ox = px + 1;
  const oy = py + 1;
  const cell = (i, j, fill) => {
    context.fillStyle = fill;
    context.fillRect(Math.round(ox + i * u), Math.round(oy + j * u),
                     Math.round(ox + (i + 1) * u) - Math.round(ox + i * u),
                     Math.round(oy + (j + 1) * u) - Math.round(oy + j * u));
  };
  context.fillStyle = color;
  context.fillRect(ox, oy, s, s);
  const last = PIXEL_GRID - 1;
  for (let k = 0; k < PIXEL_GRID; k++) {
    cell(k, 0, 'rgba(255,255,255,0.35)');            // borde superior claro
    if (k > 0) cell(0, k, 'rgba(255,255,255,0.25)'); // borde izquierdo claro
    cell(k, last, 'rgba(0,0,0,0.35)');               // borde inferior oscuro
    if (k < last) cell(last, k, 'rgba(0,0,0,0.25)'); // borde derecho oscuro
  }
  // trama (dither) en el interior
  for (let j = 2; j < last; j++)
    for (let i = 2; i < last; i++)
      if ((i + j) % 2 === 0) cell(i, j, 'rgba(0,0,0,0.1)');
  // brillo
  cell(1, 1, 'rgba(255,255,255,0.6)');
  cell(2, 1, 'rgba(255,255,255,0.4)');
  cell(1, 2, 'rgba(255,255,255,0.4)');
}

const NEON_LOOK = {
  colors: [
    null,
    '#00ffff', // I
    '#ffff00', // O
    '#ff00ff', // T
    '#39ff14', // S
    '#ff073a', // Z
    '#2979ff', // J
    '#ff9100', // L
    '#d0d0ff', // N
    '#ff1744', // Bomba
  ],
  grid: '#151522',
  highlight: 'rgba(255,255,255,0.18)',
  ghostAlpha: 0.25,
};

const SKINS = {
  retro: { name: 'Retro', drawBlock: drawRetroBlock, looks: null },
  // Neon fuerza fondo negro (ver [data-skin="neon"] en style.css) en ambos temas
  neon: { name: 'Neon', drawBlock: drawNeonBlock, looks: { dark: NEON_LOOK, light: NEON_LOOK } },
  pastel: {
    name: 'Pastel',
    drawBlock: drawPastelBlock,
    looks: {
      dark: {
        colors: [null, '#a0e7e5', '#fff1a8', '#d7b8f3', '#b5ead7', '#ffb7b2', '#aec6f6', '#ffd8a8', '#d5d8dc', '#ff8fa3'],
        grid: '#262633',
        highlight: 'rgba(255,255,255,0.4)',
        ghostAlpha: 0.25,
      },
      light: {
        colors: [null, '#7fd8d5', '#ffe07a', '#c9a0f0', '#94dcb9', '#ff9d96', '#8fb3f0', '#ffc785', '#bfc5cc', '#ff6f8a'],
        grid: '#eceef5',
        highlight: 'rgba(255,255,255,0.4)',
        ghostAlpha: 0.35,
      },
    },
  },
  pixel: { name: 'Pixel art', drawBlock: drawPixelBlock, looks: null },
};

let skin = SKINS.retro;

function skinLook() {
  if (!skin.looks) return theme;
  return theme === THEMES.light ? skin.looks.light : skin.looks.dark;
}

const skinSelect = document.getElementById('skin-select');

function applySkin(name) {
  if (!Object.prototype.hasOwnProperty.call(SKINS, name)) name = 'retro';
  skin = SKINS[name];
  document.documentElement.dataset.skin = name;
  if (skinSelect) skinSelect.value = name;
  // Redibujar (necesario en pausa / game over). game.js puede no haberse cargado aún.
  if (typeof current !== 'undefined' && current) draw();
  if (typeof next !== 'undefined' && next) drawNext();
}

if (skinSelect) {
  skinSelect.addEventListener('change', () => {
    try { localStorage.setItem('skin', skinSelect.value); } catch (e) {}
    applySkin(skinSelect.value);
    skinSelect.blur(); // evita que las flechas cambien la skin mientras se juega
  });
  // Si el selector quedó enfocado, las teclas de juego no deben cambiar la skin
  skinSelect.addEventListener('keydown', e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
      skinSelect.blur();
    }
  });
}

let savedSkin = 'retro';
try { savedSkin = localStorage.getItem('skin') || 'retro'; } catch (e) {}
applySkin(savedSkin);
