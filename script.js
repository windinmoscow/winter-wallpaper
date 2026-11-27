// Живые обои: снег + отсчёт до следующего окошка адвент-календаря.
// Без библиотек и внешних запросов. Работает и в браузере, и в Node (для тестов).

// ===== Все тексты — здесь =====
var TEXT = {
  before: {
    eyebrow: 'Совсем скоро начнётся',
    title: 'что-то особенное',
    label: 'До первого окошка'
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
    title: 'С наступающим Новым годом!'
  },
  newYear: {
    eyebrow: '',
    title: 'С Новым годом!'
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
    set('title', el.title, s.title || s.text.title);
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
  var canvas = document.getElementById('snow');
  var ctx = canvas.getContext('2d');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FRAME_MS = 1000 / 30;
  var W = 0, H = 0, flakes = [], sprite = null, rafId = 0, last = 0;

  function makeSprite(px) {
    var c = document.createElement('canvas');
    c.width = c.height = px;
    var g = c.getContext('2d');
    var r = px / 2 - 1;
    g.translate(px / 2, px / 2);
    g.strokeStyle = '#fff';
    g.lineCap = 'round';
    g.lineWidth = Math.max(1, px / 18);
    for (var k = 0; k < 6; k++) {
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -r);
      g.moveTo(0, -r * 0.55); g.lineTo(-r * 0.28, -r * 0.8);
      g.moveTo(0, -r * 0.55); g.lineTo(r * 0.28, -r * 0.8);
      g.stroke();
      g.rotate(Math.PI / 3);
    }
    return c;
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function newFlake(anywhere) {
    var fancy = Math.random() < 0.1;
    var size = fancy ? rand(9, 16) : rand(1, 5);
    return {
      x: rand(0, W),
      y: anywhere ? rand(0, H) : rand(-20, -5),
      size: size,
      fancy: fancy,
      speed: rand(18, 45) + size * 3, // px/сек
      sway: rand(6, 22),
      swayFreq: rand(0.3, 0.9),
      phase: rand(0, Math.PI * 2),
      alpha: rand(0.4, 0.9),
      rot: rand(0, Math.PI),
      spin: rand(-0.4, 0.4)
    };
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sprite = makeSprite(Math.round(28 * dpr));

    var count = Math.max(80, Math.min(150, Math.round(W * H / 11000)));
    if (reduced) count = Math.round(count / 3);
    while (flakes.length < count) flakes.push(newFlake(true));
    flakes.length = count;
  }

  function step(dt, time) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    var slow = reduced ? 0.4 : 1;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.speed * slow * dt;
      f.rot += f.spin * dt;
      if (f.y > H + 15) { flakes[i] = f = newFlake(false); }
      var x = f.x + Math.sin(time * f.swayFreq + f.phase) * f.sway;
      ctx.globalAlpha = f.alpha;
      if (f.fancy) {
        ctx.save();
        ctx.translate(x, f.y);
        ctx.rotate(f.rot);
        ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
        ctx.restore();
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
