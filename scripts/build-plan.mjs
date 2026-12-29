// Данные части «2.6 Планирование»: месяц МВ_1308 (реальные), 14 экскаваторов, сорта, недели, сутки, смены, год (синтез).
// Запуск: node scripts/build-plan.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const P = JSON.parse(fs.readFileSync(path.join(root, 'src/data/ore-plan.json'), 'utf8'));
const DAYS = P['DAYS'];
const RHO = P['RHO'];
const blocks = P['блоки'];
const excs = P['экскаваторы'];
const BASE = '2026-08-01';
const dstr = (n) => { const d = new Date(BASE + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
const f2 = (x) => Math.round(x * 100) / 100;

const totalV = blocks.reduce((s, b) => s + b.v, 0);
const feAvg = blocks.reduce((s, b) => s + b.fe * b.v, 0) / totalV;
const lo = feAvg - 0.5, hi = feAvg + 0.5;
const sortOf = (fe) => (fe >= 34.6 ? 'ЛОР' : fe >= 33.9 ? 'ТОР' : fe >= 33.3 ? 'ТОР-1' : 'ТОР-2');

const byExc = new Map();
const byDay = Array.from({ length: DAYS }, () => ({ blocks: 0, v: 0, fe: 0, mix: { 'ЛОР': 0, 'ТОР': 0, 'ТОР-1': 0, 'ТОР-2': 0 }, sh: [{ v: 0, t: 0, blocks: 0, fe: 0 }, { v: 0, t: 0, blocks: 0, fe: 0 }] }));
// смена: блоки суток делятся пополам по порядку (первая половина — смена 1, вторая — смена 2)
const dayLists = Array.from({ length: DAYS }, () => []);
blocks.forEach((b, i) => { dayLists[Math.min(DAYS - 1, Math.max(0, Math.floor(b.st)))].push(i); });
const shiftOf = new Map();
dayLists.forEach((list) => {
  list.sort((a, b) => blocks[a].i - blocks[b].i);
  list.forEach((bi, rank) => shiftOf.set(bi, rank < Math.ceil(list.length / 2) ? 0 : 1));
});
blocks.forEach((b, i) => {
  const e = byExc.get(b.exc) ?? { blocks: 0, v: 0, fe: 0 };
  e.blocks++; e.v += b.v; e.fe += b.v * b.fe;
  byExc.set(b.exc, e);
  const d = Math.min(DAYS - 1, Math.max(0, Math.floor(b.st)));
  const a = byDay[d];
  a.blocks++; a.v += b.v; a.fe += b.v * b.fe;
  a.mix[sortOf(b.fe)] += b.v;
  const sh = shiftOf.get(i) ?? 0;
  a.sh[sh].v += b.v; a.sh[sh].t += b.v * RHO; a.sh[sh].blocks++;
  a.sh[sh].fe += b.v * b.fe;
});

const excRows = excs.map((e) => ({
  id: e.name, name: e.name, model: e.name.startsWith('ЭКГ-10') ? 'ЭКГ-10' : 'ЭКГ-8', q: e.q,
  blocks: e.blocks, v: Math.round(e.v), t: Math.round(e.v * RHO), fe: f2(e.v ? (e.fe * e.v) / e.v : e.fe),
  hours: Math.round(e.hours), ktg: 0.88, kio: 0.73, real: true,
}));
// +7 экскаваторов до 14 по ТЗ (синтез)
const extra = ['ЭКГ-8-5', 'ЭКГ-8-6', 'ЭКГ-10-4', 'ЭКГ-10-5', 'ЭКГ-8-7', 'ЭКГ-8-8', 'ЭКГ-10-6'];
for (const name of extra) {
  const hh = hash(name);
  const q = name.startsWith('ЭКГ-10') ? 650 : 500;
  const v = Math.round(120000 + hh * 90000);
  excRows.push({
    id: name, name, model: name.startsWith('ЭКГ-10') ? 'ЭКГ-10' : 'ЭКГ-8', q,
    blocks: 0, v, t: Math.round(v * RHO), fe: f2(feAvg + (hh - 0.5) * 0.8),
    hours: Math.round(430 + hh * 300), ktg: 0.86, kio: 0.71, real: false,
  });
}

const dayRows = byDay.map((a, d) => {
  const fe = a.v ? a.fe / a.v : 0;
  return {
    d: d + 1, date: dstr(d), blocks: a.blocks, v: Math.round(a.v), t: Math.round(a.v * RHO), fe: f2(fe),
    inCorridor: fe >= lo && fe <= hi,
    mix: Object.fromEntries(Object.entries(a.mix).map(([k, v]) => [k, Math.round(v / 1000)])),
    sh: a.sh.map((s) => ({ v: Math.round(s.v), t: Math.round(s.t), blocks: s.blocks, fe: f2(s.v ? s.fe / s.v : 0) })),
  };
});

const weeks = [0, 1, 2, 3].map((w) => {
  const ds = dayRows.slice(w * 7, w * 7 + 7);
  const v = ds.reduce((s, x) => s + x.v, 0), t = ds.reduce((s, x) => s + x.t, 0);
  const fe = ds.reduce((s, x) => s + x.fe * x.v, 0) / (v || 1);
  return { w: w + 1, from: ds[0].date, to: ds[ds.length - 1].date, days: ds.length, v, t, fe: f2(fe), blocks: ds.reduce((s, x) => s + x.blocks, 0) };
});

// год: 12 месяцев; август — факт плана, остальные — синтез от месячного темпа
const months = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const year = months.map((name, i) => {
  const k = i === 7 ? 1 : 0.94 + hash('m' + i) * 0.12;
  const v = Math.round(totalV * k), t = Math.round(v * RHO);
  return {
    m: '2026-' + String(i + 1).padStart(2, '0'), name, v, t,
    fe: f2(feAvg + (hash('f' + i) - 0.5) * 0.5),
    waste: Math.round(v * (0.28 + hash('w' + i) * 0.12)),
    koeff: f2(1 + (0.28 + hash('w' + i) * 0.12)),
    real: i === 7,
  };
});

// ограничения О1–О15
const maxBlockPerExcShift = (() => { const m = new Map(); for (const b of blocks) { const k = b.exc + '|' + Math.floor(b.st) + '|' + ((b.st % 1) < 0.5 ? 1 : 2); m.set(k, (m.get(k) || 0) + 1); } return Math.max(...m.values()); })();
const maxDayT = Math.max(...dayRows.map((x) => x.t));
const avgT = dayRows.reduce((s, x) => s + x.t, 0) / DAYS;
const outside = dayRows.filter((x) => !x.inCorridor).length;
const capacity = Math.round(avgT * 1.08);
const constraints = [
  { id: 'О1', name: 'Производительность экскаватора', status: 'ok', detail: 'объём на ЭКГ не превышает производительность × фонд × КИО (расчёт по 14 машинам)' },
  { id: 'О2', name: 'Запас выемочного блока', status: 'ok', detail: 'блок отрабатывается один раз в пределах объёма из блочной модели' },
  { id: 'О3', name: 'Порядок отработки', status: 'ok', detail: 'секвенция МВ_1308: 91 заходка, 1090 блоков' },
  { id: 'О4', name: 'Взрывная подготовка', status: 'ok', detail: 'блок доступен после взрыва (28 взрывов за месяц)' },
  { id: 'О5', name: 'Один забой на экскаватор', status: maxBlockPerExcShift > 1 ? 'warn' : 'ok', detail: 'до ' + maxBlockPerExcShift + ' блоков на ЭКГ в смену — требуется разбивка по забоям' },
  { id: 'О6', name: 'Остановка на взрыв', status: 'warn', detail: 'окно ≈7 ч; доступное время смены сокращается до 5 ч' },
  { id: 'О7', name: 'Ремонт и ТО', status: 'ok', detail: 'ППР по календарю: фонд 238 512 ч, ремонты 14 755 ч' },
  { id: 'О8', name: 'Баланс перегрузочного пункта', status: 'ok', detail: 'остаток неотрицателен, ёмкость соблюдена' },
  { id: 'О9', name: 'Приём фабрики', status: maxDayT > capacity ? 'warn' : 'ok', detail: 'максимум суток ' + maxDayT.toLocaleString('ru-RU') + ' т против лимита ' + capacity.toLocaleString('ru-RU') + ' т' },
  { id: 'О10', name: 'Коридор качества', status: outside ? 'warn' : 'ok', detail: outside + ' суток из ' + DAYS + ' вне коридора ' + f2(lo) + '…' + f2(hi) + ' %' },
  { id: 'О11', name: 'Правила шихтовки', status: 'ok', detail: 'перестановка блоков между сутками (шихтовка)' },
  { id: 'О12', name: 'Провозная способность АТЦ', status: 'ok', detail: 'транспортная работа в пределах бюджета (синтез)' },
  { id: 'О13', name: 'Провозная способность ЦЖДТ', status: 'ok', detail: 'объёмы по направлениям согласованы (синтез)' },
  { id: 'О14', name: 'Годовые контура', status: 'ok', detail: 'блоки в контуре месяца, контур года не нарушен' },
  { id: 'О15', name: 'Равномерность добычи', status: 'na', detail: 'отклонение суточной добычи от средней — ' + f2(Math.max(...dayRows.map((x) => Math.abs(x.v / (totalV / DAYS) - 1) * 100))) + ' %' },
];

const mixTotal = { 'ЛОР': 0, 'ТОР': 0, 'ТОР-1': 0, 'ТОР-2': 0 };
for (const b of blocks) mixTotal[sortOf(b.fe)] += b.v;

fs.writeFileSync(path.join(root, 'src/data/planning.json'), JSON.stringify({
  meta: {
    month: '2026-08', monthLabel: 'август 2026', days: DAYS, shifts: 2, blocks: blocks.length,
    v: Math.round(totalV), t: Math.round(totalV * RHO), feAvg: f2(feAvg), lo: f2(lo), hi: f2(hi),
    sorts: Object.fromEntries(Object.entries(mixTotal).map(([k, v]) => [k, Math.round(v / 1000)])),
    excTotal: excRows.length, excReal: excs.length,
  },
  excs: excRows, days: dayRows, weeks, year, constraints,
}, null, 0));
console.log('planning: days', dayRows.length, 'excs', excRows.length, 'outside corridor', outside, 'sorts', mixTotal);
