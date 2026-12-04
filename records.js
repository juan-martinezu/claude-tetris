'use strict';

// Tabla de récords local (localStorage) + seguimiento de combos.
// Combo: piezas fijadas seguidas que limpian al menos una línea.
const Records = (() => {
  const KEY = 'tetris-records';
  const NAME_KEY = 'tetris-player-name';
  const MAX = 5;
  const NAME_MAX = 12;

  let combo = 0;
  let bestCombo = 0;     // mejor combo de la partida actual
  let pending = null;    // partida terminada pendiente de guardar
  let highlight = -1;    // fila recién guardada

  const startOverlay = document.getElementById('start-overlay');
  const playBtn = document.getElementById('play-btn');
  const panel = document.getElementById('gameover-records');
  const newRecordEl = document.getElementById('new-record');
  const form = document.getElementById('record-form');
  const nameInput = document.getElementById('record-name');

  const toInt = v => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const isEntry = e => e && typeof e.name === 'string' && Number.isFinite(e.score);

  function load() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!data || typeof data !== 'object') data = {};
    const top = (Array.isArray(data.top) ? data.top.filter(isEntry) : [])
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX);
    return { top, bestCombo: toInt(data.bestCombo), maxLines: toInt(data.maxLines) };
  }

  function store(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }

  function qualifies(score, top) {
    return score > 0 && (top.length < MAX || score > top[top.length - 1].score);
  }

  function lastName() {
    try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; }
  }

  function render(container, data) {
    container.textContent = '';
    if (data.top.length) {
      const table = document.createElement('table');
      table.className = 'records-table';
      const head = table.createTHead().insertRow();
      for (const h of ['#', 'Nombre', 'Puntos', 'Líneas', 'Combo']) {
        const th = document.createElement('th');
        th.textContent = h;
        head.appendChild(th);
      }
      const body = table.createTBody();
      data.top.forEach((e, i) => {
        const row = body.insertRow();
        if (i === highlight) row.className = 'highlight';
        if (e.date) row.title = e.date;
        const cells = [i + 1, e.name, e.score.toLocaleString(), toInt(e.lines), toInt(e.combo)];
        for (const v of cells) row.insertCell().textContent = v;
      });
      container.appendChild(table);
    } else {
      const empty = document.createElement('p');
      empty.className = 'records-empty';
      empty.textContent = 'Sin récords todavía';
      container.appendChild(empty);
    }

    const stats = document.createElement('p');
    stats.className = 'records-stats';
    stats.textContent = `Mejor combo: ${data.bestCombo} · Máx. líneas: ${data.maxLines}`;
    container.appendChild(stats);

    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'records-reset';
    reset.textContent = 'Resetear records';
    reset.addEventListener('click', resetRecords);
    container.appendChild(reset);
  }

  function renderAll() {
    const data = load();
    document.querySelectorAll('[data-records]').forEach(c => render(c, data));
    return data;
  }

  function updateForm(data) {
    const q = !!pending && qualifies(pending.score, data.top);
    newRecordEl.classList.toggle('hidden', !q && highlight < 0);
    form.classList.toggle('hidden', !q);
    return q;
  }

  function resetRecords(e) {
    e.currentTarget.blur(); // evita que Espacio/Enter vuelvan a activarlo
    if (!confirm('¿Borrar todos los récords?')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    highlight = -1;
    updateForm(renderAll());
  }

  // Guarda la partida pendiente si sigue entrando en el top
  function savePending() {
    const data = load();
    if (qualifies(pending.score, data.top)) {
      const name = nameInput.value.trim().slice(0, NAME_MAX) || 'Jugador';
      try { localStorage.setItem(NAME_KEY, name); } catch (err) {}
      let idx = data.top.findIndex(r => pending.score > r.score);
      if (idx < 0) idx = data.top.length;
      data.top.splice(idx, 0, {
        name,
        score: pending.score,
        lines: pending.lines,
        combo: pending.combo,
        date: new Date().toLocaleDateString(),
      });
      data.top = data.top.slice(0, MAX);
      store(data);
      highlight = idx;
    }
    pending = null;
  }

  function onSubmit(e) {
    e.preventDefault();
    if (!pending) return;
    savePending();
    nameInput.blur();
    updateForm(renderAll());
    document.getElementById('restart-btn').focus();
  }

  function play() {
    if (startOverlay.classList.contains('hidden')) return;
    startOverlay.classList.add('hidden');
    init();
  }

  form.addEventListener('submit', onSubmit);
  playBtn.addEventListener('click', play);
  document.addEventListener('keydown', e => {
    if (e.code === 'Enter' && !startOverlay.classList.contains('hidden')) {
      e.preventDefault();
      play();
    }
  });

  return {
    showStart() {
      renderAll();
      startOverlay.classList.remove('hidden');
      playBtn.focus();
    },
    onNewGame() {
      // reiniciar sin pulsar Guardar no pierde el récord: se guarda con el nombre del campo
      if (pending) savePending();
      // el botón pulsado (Reiniciar) no debe conservar el foco: Enter/Espacio lo reactivarían
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      combo = 0;
      bestCombo = 0;
      pending = null;
      highlight = -1;
      panel.classList.add('hidden');
    },
    onLock(cleared) {
      combo = cleared > 0 ? combo + 1 : 0;
      if (combo > bestCombo) bestCombo = combo;
    },
    onGameOver(score, lines) {
      const data = load();
      data.bestCombo = Math.max(data.bestCombo, bestCombo);
      data.maxLines = Math.max(data.maxLines, lines);
      store(data);
      pending = { score, lines, combo: bestCombo };
      highlight = -1;
      nameInput.value = lastName();
      panel.classList.remove('hidden');
      if (updateForm(renderAll())) {
        // con retardo: las teclas de juego aún pulsadas no deben escribir en el campo
        setTimeout(() => {
          if (!pending) return;
          nameInput.focus();
          nameInput.select();
        }, 400);
      }
    },
  };
})();
