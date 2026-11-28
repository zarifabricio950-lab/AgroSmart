(() => {
  const element = id => document.getElementById('circuit-' + id);
  const picture = element('picture');
  if (!picture) return;
  const ctx = picture.getContext('2d');
  const play = element('play');
  const start = element('start');
  const progress = element('progress');
  const duration = Number(progress.max);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let cursor = 0;
  let activated = false;
  let playing = false;
  let last = 0;
  let frame = 0;

  function readings(time) {
    const inFirst = time < 6;
    const tankEmpty = time >= 6 && time < 10;
    const inSecond = time >= 10 && time < 16;
    const raw1 = inFirst ? Math.round(limits.dry - (limits.dry - limits.wet) * Math.max(0, time - 1) / 5) : limits.wet;
    const raw2 = tankEmpty ? limits.dry : inSecond ? Math.round(limits.dry - (limits.dry - limits.wet) * Math.max(0, time - 11) / 5) : limits.wet;
    const hasWater = !tankEmpty;
    return {
      h1: rawToHumidity(raw1),
      h2: rawToHumidity(raw2),
      hasWater,
      pump1: pumpForReading(raw1, inFirst, hasWater),
      pump2: pumpForReading(raw2, inSecond, hasWater),
      fan: (time % 14) >= 4,
      alarm: raw1 >= limits.dry || raw2 >= limits.dry,
      phase: inFirst ? 0 : tankEmpty ? 1 : inSecond ? 2 : 3
    };
  }
  const phases = [
    ['Riego de la zona 1', 'La primera sonda detecta tierra seca. El ESP32 enciende su bomba y el goteo aumenta la humedad.'],
    ['Depósito vacío', 'La zona 2 necesita agua. El ESP32 detecta el nivel bajo y bloquea ambas bombas.'],
    ['Riego de la zona 2', 'Tras rellenar el depósito, el ESP32 permite regar la zona seca.'],
    ['Las dos zonas están húmedas', 'Las bombas se apagan. El ventilador sigue su propio ciclo.']
  ];
const W = 840, H = 470;
  const gate = {
    incoming: ['#7ee5af', '#7ee5af', '#64c4ff'],
    outgoing: ['#59caff', '#59caff', '#c6e881', '#ffc17a', '#d7adff', '#d7adff']
  };
  const incoming = [[92, 138, 249], [211, 199, 275], [330, 260, 250]];
  const outgoing = [[123, 54, 543], [161, 135, 577], [207, 216, 603], [254, 297, 579], [300, 376, 543], [330, 390, 518]];
  const labelsIn = [['Sonda de suelo 1', 'GPIO 34'], ['Sonda de suelo 2', 'GPIO 33'], ['Sensor de nivel', 'GPIO 35']];
  const labelsOut = [['Bomba 1', 'GPIO 26'], ['Bomba 2', 'GPIO 27'], ['Ventilador', 'GPIO 32'], ['Buzzer', 'GPIO 25'], ['Pantalla LCD', 'SDA 21 · SCL 22']];

  function rounded(x, y, w, h, r, fill, stroke) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
  }
  function circle(x, y, r, fill, stroke) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  function line(points, color, width = 1) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  function label(value, x, y, color = '#e3f1ec', weight = 650, size = 15, font = 'system-ui') {
    ctx.fillStyle = color; ctx.font = weight + ' ' + size + 'px ' + font; ctx.fillText(value, x, y);
  }
  function pointOn(points, position) {
    const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
    let left = lengths.reduce((sum, length) => sum + length, 0) * position;
    for (let i = 0; i < lengths.length; i++) {
      if (left <= lengths[i] && lengths[i] > 0) {
        const [ax, ay] = points[i], [bx, by] = points[i + 1];
        return [ax + (bx - ax) * left / lengths[i], ay + (by - ay) * left / lengths[i]];
      }
      left -= lengths[i];
    }
    return points.at(-1);
  }
  function trace(points, color, active, time) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    line(points, '#091b16', 7);
    line(points, active ? color : '#45655a', active ? 2.8 : 2);
    if (!active) return;
    for (let i = 0; i < 4; i++) {
      const [x, y] = pointOn(points, (time * .94 + i / 4) % 1);
      circle(x, y, 3.4, '#eefff6');
    }
  }
  const grid = (() => {
    if (!ctx) return null;
    const tile = document.createElement('canvas');
    tile.width = tile.height = 20;
    const surface = tile.getContext('2d');
    surface.fillStyle = '#447166';
    surface.fillRect(10, 10, 1, 1);
    return ctx.createPattern(tile, 'repeat');
  })();
  function layout() {
    const fill = ctx.createLinearGradient(0, 0, W, H);
    fill.addColorStop(0, '#1a3930'); fill.addColorStop(1, '#122922');
    ctx.fillStyle = fill; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = grid; ctx.fillRect(0, 0, W, H);
    label('ENTRADAS', 28, 26, '#a0c6b9', 700, 12, 'monospace');
    label('SALIDAS', 655, 16, '#a0c6b9', 700, 12, 'monospace');
  }
  function board(active) {
    const x = 342, y = 100;
    rounded(x - 4, y - 4, 158, 274, 12, '#0c1e1a', '#3a6556');
    rounded(x, y, 150, 266, 10, '#28564a', '#558679');
    for (const edge of [x + 9, x + 141]) {
      for (let py = 116; py < 359; py += 15) circle(edge, py, 3.35, '#cba76b', '#723d21');
    }
    rounded(x + 28, y + 19, 94, 98, 7, '#183129', '#65897d');
    rounded(x + 35, y + 25, 80, 65, 5, '#9faea7', '#c4d1c9');
    const antenna = [[382, 182], [382, 193], [393, 193], [393, 183], [401, 183], [401, 193], [409, 193], [409, 183], [419, 183], [419, 193], [428, 193], [428, 183], [448, 183]];
    line(antenna, '#d2be83', 2);
    label('ESP32', x + 45, y + 64, '#253b34', 800, 21);
    rounded(x + 41, y + 149, 68, 40, 5, '#17352d', '#517d6f');
    label('ESP32', x + 55, y + 163, '#90b3a6', 700, 10, 'monospace');
    label('DEVKIT', x + 53, y + 179, '#dcece2', 650, 12);
    for (const [ax, ay] of [[378, 237], [400, 312], [425, 310], [456, 239], [385, 328], [449, 328]]) {
      rounded(ax, ay, 10, 5, 1, '#91a397', '#203f36');
    }
    rounded(x + 59, y + 242, 32, 25, 5, '#9baea5', '#c0d0c8');
    circle(x + 106, y + 214, 4, active ? '#adffba' : '#536c62');
    for (const [, y] of incoming) circle(x, y, 4, '#badfcb', '#78988c');
    for (const [y] of outgoing) circle(x + 150, y, 4, '#c3d8cd', '#78988c');
  }
function drawInput(i, active) {
    const [y] = incoming[i];
    rounded(28, y - 40, 171, 80, 11, '#204438', '#5a8575');
    const shade = active ? gate.incoming[i] : '#98b6a9';
    rounded(39, y - 20, 34, 39, 6, '#132d26', '#416557');
    if (i < 2) {
      rounded(46, y - 13, 20, 12, 2, '#3b7a67', '#6d9d8d');
      line([[51, y - 1], [51, y + 10]], '#dab77a', 3);
      line([[61, y - 1], [61, y + 10]], '#dab77a', 3);
    } else {
      rounded(46, y - 11, 19, 24, 2, '#a54643', '#f48a80');
      for (let dx = 50; dx <= 62; dx += 4) line([[dx, y - 7], [dx, y + 7]], '#fbb37f');
    }
    label(labelsIn[i][0], 81, y - 4, '#e4f2ed', 680, 13);
    label(labelsIn[i][1], 81, y + 16, shade, 600, 11, 'monospace');
    circle(199, y, 4, shade, '#4e7164');
  }
  function drawOutput(i, active, time, state) {
    const y = [54, 135, 216, 297, 383][i];
    const width = 155;
    const height = i === 4 ? 76 : 64;
    rounded(655, y - height / 2, width, height, 11, '#204438', '#608d7f');
    rounded(667, y - 18, 38, 36, 6, '#132d26', '#456b5e');
    const shade = active ? gate.outgoing[i] : '#a0bdb1';
    const x = 686;
    if (i < 2) {
      circle(x - 1, y + 2, 9, '#96abb2', '#c5d0d0');
      rounded(x - 5, y - 12, 7, 10, 2, '#acc0c1');
      rounded(x + 2, y + 3, 11, 6, 2, active ? '#66d6ff' : '#8ba3a4');
    } else if (i === 2) {
      circle(x, y, 12, '#283f40', '#92a9a5');
      ctx.save(); ctx.translate(x, y); ctx.rotate(active ? time * 14 : .2);
      for (let blade = 0; blade < 5; blade++) {
        ctx.rotate(Math.PI * .4);
        ctx.beginPath(); ctx.ellipse(1, -6, 2.8, 5, -.37, 0, Math.PI * 2);
        ctx.fillStyle = shade; ctx.fill();
      }
      ctx.restore();
      circle(x, y, 2.6, '#d5e9dd');
    } else if (i === 3) {
      circle(x, y, 11, '#364a48', '#9cb1a9');
      circle(x, y, 2.7, active ? '#ffb87a' : '#111d1b');
      if (active) circle(x, y, 9 + 3 * ((time * 4) % 1), null, '#ffbd81');
    } else {
      rounded(671, y - 11, 30, 22, 3, active ? '#b6d982' : '#557060', '#9bbd8f');
      label(active && state ? String(state.h1).padStart(2, '0') + '%' : '—', 676, y + 3, active ? '#294530' : '#c6d8cf', 800, 9, 'monospace');
    }
    label(labelsOut[i][0], 711, y - 4, '#ecf7f2', 700, 13);
    label(labelsOut[i][1], 711, y + 14, shade, 600, 10, 'monospace');
    if (i < 4) circle(655, y, 4, shade, '#4e7164');
    else [376, 390].forEach(point => circle(655, point, 4, active ? '#dcbbff' : shade, '#4e7164'));
  }

  function paint(state, time) {
    if (!ctx) return;
    layout();
    for (let i = 0; i < incoming.length; i++) {
      const [y, end, middle] = incoming[i];
      trace([[199, y], [middle, y], [middle, end], [342, end]], gate.incoming[i], !!state, time);
    }
    const outputs = state ? [state.pump1, state.pump2, state.fan, state.alarm, true, true] : [false, false, false, false, false, false];
    for (let i = 0; i < outgoing.length; i++) {
      const [y, end, middle] = outgoing[i];
      trace([[492, y], [middle, y], [middle, end], [655, end]], gate.outgoing[i], outputs[i], time);
    }
    board(!!state);
    for (let i = 0; i < labelsIn.length; i++) drawInput(i, !!state);
    for (let i = 0; i < labelsOut.length; i++) drawOutput(i, outputs[i], time, state);
  }
function put(key, value) {
    const node = element(key);
    if (node.textContent !== value) node.textContent = value;
  }
  function format(seconds) {
    return '0:' + String(Math.floor(seconds)).padStart(2, '0');
  }
  function render() {
    const state = readings(cursor);
    const phase = phases[state.phase];
    put('status', playing ? 'En reproducción' : cursor >= duration ? 'Finalizada' : activated ? 'En pausa' : 'Vista previa');
    put('phase', activated ? phase[0] : 'Listo para reproducir');
    put('message', activated ? phase[1] : 'Mira primero el riego de la zona 1 y después qué ocurre al agotarse el agua.');
    put('soil1', state.h1 + ' %');
    put('soil2', state.h2 + ' %');
    put('water', state.hasWater ? 'Con agua' : 'Vacío');
    put('pumps', !activated ? 'En espera' : !state.hasWater ? 'Bloqueado' : state.pump1 ? 'Bomba 1 activa' : state.pump2 ? 'Bomba 2 activa' : 'Apagado');
    put('fan', activated && state.fan ? 'Encendido' : 'Apagado');
    put('alarm', activated && state.alarm ? 'Activa' : 'Apagada');
    put('time', format(cursor) + ' / ' + format(duration));
    put('play', playing ? 'Ⅱ Pausar' : cursor >= duration ? '▶ Repetir' : '▶ Reproducir');
    progress.value = String(cursor);
    progress.setAttribute('aria-valuetext', format(cursor) + ' de ' + format(duration));
    start.hidden = activated;
    paint(activated ? state : null, motion.matches ? .18 : cursor);
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(frame);
    render();
  }
  function tick(now) {
    if (!playing) return;
    if (now - last >= 33) {
      cursor = Math.min(duration, cursor + (now - last) / 1000);
      last = now;
      if (cursor >= duration) {
        pause();
        return;
      }
      render();
    }
    frame = requestAnimationFrame(tick);
  }
  function toggle() {
    if (playing) {
      pause();
      return;
    }
    if (cursor >= duration) cursor = 0;
    activated = true;
    playing = true;
    last = performance.now();
    render();
    frame = requestAnimationFrame(tick);
  }
  play.addEventListener('click', toggle);
  start.addEventListener('click', () => {
    toggle();
    play.focus({ preventScroll: true });
  });
  progress.addEventListener('input', () => {
    activated = true;
    cursor = Number(progress.value);
    if (playing) last = performance.now();
    render();
  });
  element('reset').addEventListener('click', () => {
    cursor = 0;
    activated = false;
    pause();
  });
  const pane = picture.closest('.pane');
  new MutationObserver(() => { if (pane.hidden && playing) pause(); }).observe(pane, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
  render();
})();
