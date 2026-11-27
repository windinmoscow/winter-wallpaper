// Живые обои: снег + отсчёт до следующего окошка адвент-календаря.
// Без библиотек и внешних запросов. Работает и в браузере, и в Node (для тестов).

// ===== Все тексты — здесь =====
var TEXT = {
  before: {
    eyebrow: 'Саша, совсем скоро начнётся',
    title: 'что-то особенное',
    label: 'Ждать осталось'
  },
  advent: {
    eyebrow: 'Сегодня открываем окошко',
    title: '№{n}',
    label: 'До следующего подарка'
  },
  last: {
    eyebrow: 'Сегодня последнее окошко',
    title: '№28',
    label: 'До 29 декабря'
  },
  day29: {
    eyebrow: '',
    title: '29 декабря'
  },
  newYearSoon: {
    eyebrow: '',
    title: 'С\u00a0наступающим Новым\u00a0годом!'
  },
  newYear: {
    eyebrow: '',
    title: 'С\u00a0Новым\u00a0годом!'
  },
  lessThanMinute: 'Меньше минуты!',
  units: {
    day: ['день', 'дня', 'дней'],
    hour: ['час', 'часа', 'часов'],
    minute: ['минута', 'минуты', 'минут']
  }
};

var YEAR = 2026;
var LAST_WINDOW = 28;

// ===== Логика (чистые функции, покрыты тестами) =====

// plural(5, ['час','часа','часов']) -> 'часов'
function plural(n, forms) {
  var n10 = n % 10;
  var n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return forms[0];
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
  return forms[2];
}

function withUnit(n, forms) {
  return n + ' ' + plural(n, forms);
}

// Оставшееся время в человеческом виде.
// withDays: показывать дни (нужно только до 1 декабря).
function formatDuration(ms, withDays) {
  if (ms < 60000) return TEXT.lessThanMinute;
  var totalMinutes = Math.floor(ms / 60000);
  var u = TEXT.units;

  if (withDays && totalMinutes >= 24 * 60) {
    var days = Math.floor(totalMinutes / (24 * 60));
    var restHours = Math.floor((totalMinutes % (24 * 60)) / 60);
    return withUnit(days, u.day) + (restHours ? ' ' + withUnit(restHours, u.hour) : '');
  }

  var hours = Math.floor(totalMinutes / 60);
  var minutes = totalMinutes % 60;
  if (!hours) return withUnit(minutes, u.minute);
  return withUnit(hours, u.hour) + (minutes ? ' ' + withUnit(minutes, u.minute) : '');
}

// Всё, что нужно показать в момент now. Считается каждый раз заново от текущего времени.
function getState(now) {
  var dec1 = new Date(YEAR, 11, 1);
  var y = now.getFullYear();
  var m = now.getMonth();
  var d = now.getDate();
  var nextMidnight = new Date(y, m, d + 1);

  if (now < dec1) {
    return { kind: 'before', text: TEXT.before, countdown: formatDuration(dec1 - now, true) };
  }
  if (y === YEAR && m === 11 && d < LAST_WINDOW) {
    return {
      kind: 'advent', day: d, text: TEXT.advent,
      title: TEXT.advent.title.replace('{n}', d),
      countdown: formatDuration(nextMidnight - now, false)
    };
  }
  if (y === YEAR && m === 11 && d === LAST_WINDOW) {
    return { kind: 'last', day: d, text: TEXT.last, countdown: formatDuration(nextMidnight - now, false) };
  }
  if (y === YEAR && m === 11 && d === 29) {
    return { kind: 'day29', day: LAST_WINDOW, text: TEXT.day29 };
  }
  if (y === YEAR && m === 11) {
    return { kind: 'newYearSoon', day: LAST_WINDOW, text: TEXT.newYearSoon };
  }
  return { kind: 'newYear', day: LAST_WINDOW, text: TEXT.newYear };
}

// '2026-12-05T23:59:30' -> локальная дата (разбираем сами: старый Safari путает часовой пояс)
function parseLocal(str) {
  var p = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(str || '');
  if (!p) return null;
  return new Date(+p[1], +p[2] - 1, +p[3], +(p[4] || 0), +(p[5] || 0), +(p[6] || 0));
}

if (typeof module !== 'undefined') {
  module.exports = { plural: plural, formatDuration: formatDuration, getState: getState, parseLocal: parseLocal };
}

// ===== Страница =====
if (typeof document !== 'undefined') (function () {
  var params = new URLSearchParams(location.search);
  var fake = parseLocal(params.get('now'));
  var offset = fake ? fake - Date.now() : 0;
  function now() { return new Date(Date.now() + offset); }

  var el = {
    card: document.getElementById('card'),
    eyebrow: document.getElementById('eyebrow'),
    no: document.getElementById('no'),
    title: document.getElementById('title'),
    label: document.getElementById('label'),
    countdown: document.getElementById('countdown'),
    timer: document.getElementById('timer'),
    dots: document.getElementById('dots'),
    debug: document.getElementById('debug')
  };

  for (var i = 1; i <= LAST_WINDOW; i++) el.dots.appendChild(document.createElement('i'));
  if (fake) el.debug.hidden = false;

  var shown = {};
  function set(key, node, value) {
    if (shown[key] === value) return;
    shown[key] = value;
    node.textContent = value;
  }

  function render() {
    var t = now();
    var s = getState(t);

    if (shown.kind !== s.kind) {
      shown.kind = s.kind;
      el.card.setAttribute('data-state', s.kind);
    }
    set('eyebrow', el.eyebrow, s.text.eyebrow);
    var title = s.title || s.text.title;
    var numbered = title.charAt(0) === '№'; // знак «№» рисуем отдельно и мельче
    el.no.hidden = !numbered;
    set('title', el.title, numbered ? title.slice(1) : title);
    el.timer.hidden = !s.countdown;
    if (s.countdown) {
      set('label', el.label, s.text.label + ':');
      set('countdown', el.countdown, s.countdown);
    }

    var opened = s.kind === 'before' ? 0 : s.kind === 'advent' || s.kind === 'last' ? s.day : LAST_WINDOW + 1;
    if (shown.opened !== opened) {
      shown.opened = opened;
      var dots = el.dots.children;
      for (var j = 0; j < dots.length; j++) {
        dots[j].className = j + 1 < opened ? 'done' : j + 1 === opened ? 'today' : '';
      }
    }
    el.dots.hidden = s.kind === 'before' || s.kind === 'newYear';

    if (fake) el.debug.textContent = 'отладка: ' + t.toLocaleString('ru-RU');
  }

  render();
  setInterval(render, 1000);
  document.addEventListener('visibilitychange', render);
  window.addEventListener('focus', render);

  // ===== Снег =====
  // Три «плана» глубины: дальние снежинки мелкие, медленные и бледные,
  // ближние — крупные, мягкие и быстрые. Сверху всё слегка сносит ветром.
  var canvas = document.getElementById('snow');
  var ctx = canvas.getContext('2d');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FRAME_MS = 1000 / 30;
  var W = 0, H = 0, K = 1, flakes = [], sprites = [], soft = null, rafId = 0, last = 0;

  // Узорная шестилучевая снежинка, три разных рисунка
  function makeSprite(px, kind) {
    var c = document.createElement('canvas');
    c.width = c.height = px;
    var g = c.getContext('2d');
    var r = px / 2 - 2;
    var twigs = kind === 0 ? [[0.5, 0.3], [0.76, 0.2]]
              : kind === 1 ? [[0.34, 0.16], [0.6, 0.3]]
              : [[0.3, 0.2], [0.55, 0.26], [0.8, 0.15]];
    g.translate(px / 2, px / 2);
    g.strokeStyle = '#fff';
    g.lineCap = 'round';
    g.lineWidth = Math.max(1, px / 20);
    for (var k = 0; k < 6; k++) {
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -r);
      for (var t = 0; t < twigs.length; t++) {
        var at = -r * twigs[t][0], len = r * twigs[t][1];
        g.moveTo(0, at); g.lineTo(-len * 0.8, at - len);
        g.moveTo(0, at); g.lineTo(len * 0.8, at - len);
      }
      g.stroke();
      g.rotate(Math.PI / 3);
    }
    return c;
  }

  // Мягкий «пушистый» кружок для крупных ближних снежинок
  function makeSoft(px) {
    var c = document.createElement('canvas');
    c.width = c.height = px;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,.92)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, px, px);
    return c;
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function newFlake(anywhere) {
    var fancy = Math.random() < 0.14;
    var z = Math.pow(Math.random(), 1.5); // 0 — далеко, 1 — близко; дальних больше
    return {
      x: rand(-20, W + 20),
      y: anywhere ? rand(-20, H) : rand(-40, -10),
      z: z,
      fancy: fancy,
      kind: Math.floor(rand(0, 3)),
      size: (fancy ? 14 + z * 26 : 1.6 + z * 6.2) * K,
      speed: (fancy ? 16 + z * 24 : 14 + z * 46) * K, // px/сек
      sway: (5 + z * 20) * K,
      swayFreq: rand(0.25, 0.8),
      phase: rand(0, Math.PI * 2),
      alpha: fancy ? 0.6 + z * 0.38 : 0.5 + z * 0.45,
      rot: rand(0, Math.PI),
      spin: rand(-0.35, 0.35)
    };
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    K = Math.max(0.8, Math.min(1.7, W / 1470)); // чтобы на большом мониторе снег не мельчал
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var px = Math.round(44 * K * dpr);
    sprites = [makeSprite(px, 0), makeSprite(px, 1), makeSprite(px, 2)];
    soft = makeSoft(Math.round(20 * K * dpr));

    var count = Math.max(140, Math.min(260, Math.round(W * H / 5800)));
    if (reduced) count = Math.round(count / 3);
    flakes = [];
    for (var i = 0; i < count; i++) flakes.push(newFlake(true));
  }

  function step(dt, time) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    var slow = reduced ? 0.4 : 1;
    var wind = (Math.sin(time * 0.07) * 11 + Math.sin(time * 0.023 + 1) * 7) * K * slow;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.speed * slow * dt;
      f.x += wind * (0.3 + f.z) * dt;
      f.rot += f.spin * dt;
      if (f.y > H + 20) { flakes[i] = f = newFlake(false); }
      if (f.x < -40) f.x += W + 80; else if (f.x > W + 40) f.x -= W + 80;
      var x = f.x + Math.sin(time * f.swayFreq + f.phase) * f.sway;
      ctx.globalAlpha = f.alpha;
      if (f.fancy) {
        ctx.save();
        ctx.translate(x, f.y);
        ctx.rotate(f.rot);
        ctx.drawImage(sprites[f.kind], -f.size / 2, -f.size / 2, f.size, f.size);
        ctx.restore();
      } else if (f.size > 3.4 * K) {
        ctx.drawImage(soft, x - f.size * 0.8, f.y - f.size * 0.8, f.size * 1.6, f.size * 1.6);
      } else {
        ctx.beginPath();
        ctx.arc(x, f.y, f.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    if (!last) { last = ts; return; }
    var elapsed = ts - last;
    if (elapsed < FRAME_MS - 2) return;
    last = ts;
    step(Math.min(elapsed, 100) / 1000, ts / 1000);
  }

  function start() { if (!rafId) { last = 0; rafId = requestAnimationFrame(loop); } }
  function stop() { cancelAnimationFrame(rafId); rafId = 0; }

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });
  if (!document.hidden) start();
})();
