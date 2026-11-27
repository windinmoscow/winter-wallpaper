// Запуск: node tests/run.js
var assert = require('assert');
var w = require('../script.js');

var H = ['час', 'часа', 'часов'], M = ['минута', 'минуты', 'минут'];
[[1,'час'],[2,'часа'],[4,'часа'],[5,'часов'],[11,'часов'],[12,'часов'],[13,'часов'],[14,'часов'],
 [21,'час'],[22,'часа'],[25,'часов'],[0,'часов'],[111,'часов'],[101,'час']].forEach(function (c) {
  assert.strictEqual(w.plural(c[0], H), c[1], c[0] + ' ' + c[1]);
});
[[1,'минута'],[2,'минуты'],[5,'минут'],[11,'минут'],[12,'минут'],[21,'минута'],[22,'минуты'],[25,'минут'],[42,'минуты']].forEach(function (c) {
  assert.strictEqual(w.plural(c[0], M), c[1], c[0] + ' ' + c[1]);
});

var nb = function (s) { return s.replace(/ /g, ' '); };
var at = function (s) { var st = w.getState(w.parseLocal(s)); st.countdown = st.countdown && nb(st.countdown); return st; };

var s;
s = at('2026-11-27T18:40:00'); assert.strictEqual(s.kind, 'before'); assert.strictEqual(s.countdown, '3 дня 5 часов');
s = at('2026-11-30T12:00:00'); assert.strictEqual(s.countdown, '12 часов');
s = at('2026-11-30T23:59:30'); assert.strictEqual(s.countdown, 'Меньше минуты!');
s = at('2026-12-01T00:00:00'); assert.strictEqual(s.kind, 'advent'); assert.strictEqual(s.title, '№1'); assert.strictEqual(s.countdown, '24 часа');
s = at('2026-12-15T16:37:00'); assert.strictEqual(s.title, '№15'); assert.strictEqual(s.countdown, '7 часов 23 минуты');
s = at('2026-12-27T23:18:00'); assert.strictEqual(s.title, '№27'); assert.strictEqual(s.countdown, '42 минуты');
s = at('2026-12-05T02:59:00'); assert.strictEqual(s.countdown, '21 час 1 минута');
s = at('2026-12-05T01:38:00'); assert.strictEqual(s.countdown, '22 часа 22 минуты');
s = at('2026-12-05T12:55:00'); assert.strictEqual(s.countdown, '11 часов 5 минут');
s = at('2026-12-28T10:00:00'); assert.strictEqual(s.kind, 'last'); assert.strictEqual(s.countdown, '14 часов');
s = at('2026-12-29T09:00:00'); assert.strictEqual(s.kind, 'day29'); assert.strictEqual(s.countdown, undefined);
s = at('2026-12-31T20:00:00'); assert.strictEqual(s.kind, 'newYearSoon');
s = at('2027-01-01T00:00:00'); assert.strictEqual(s.kind, 'newYear');
console.log('Все тесты прошли');
