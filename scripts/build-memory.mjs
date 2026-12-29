// Сборка памяти компании для железорудного контура: семантика (правила, сущности, факты) + эпизоды (план, качество, смены, экскаваторы, блоки, ППР, риски).
// Запуск: node scripts/build-memory.mjs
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
const ddmm = (s) => s.slice(8, 10) + '.' + s.slice(5, 7);
const f = (x, k = 1) => Number(x).toFixed(k);

const out = [];
const add = (o) => { out.push({ links: [], ...o }); return o.id; };

// ── 1. Семантика: правила ──
const rules = [
  ['Правило · коридор Fe шихты ±0,5 %', 'Средний Fe плана МВ_1308 — 33,59 %; коридор 33,09 … 34,09 %. Сутки вне коридора шихтуются перестановкой блоков.', 'Регламент шихтовки · 2.2', 'fe_corridor'],
  ['Правило · петля возврата КСМД ≈ 1,19×', 'Надрешётное возвращается в дробление: возврат ≈ 87,3 млн т при питании 73,1 млн т.', 'Баланс мощностей v75', 'return_loop'],
  ['Правило · приём ККД — узкое место цепочки', '72,888 млн т за 2025-01 … 2026-09; контрольный замер приёма — 55 суток.', 'Баланс мощностей v75', 'kkd'],
  ['Правило · окно взрыва ≈ 7 ч', 'Взрыв останавливает работы на блоке и ограничивает суточный план.', 'Регламент БВР', 'blast_window'],
  ['Правило · шихтовка не меняет объём суток', 'Перестановка блоков между сутками; объём и тоннаж суток сохраняются.', 'Регламент шихтовки · 2.2', 'blend_recipe'],
  ['Правило · блок 10×10×15 м, плотность 3,2 т/м³', 'Единица плана МВ_1308: блок 10×10×15 м, объём 1 566 м³, тоннаж по плотности 3,2 т/м³.', 'План МВ_1308 · 2.2', 'mining_block'],
  ['Правило · Fe общ и Fe маг считаются раздельно', 'Магнетитовое железо — отдельный атрибут блока и продукции.', 'ISO 3082 · опробование', 'fe_mag'],
  ['Правило · КТГ и КИО — из баланса мощностей v75', 'КТГ 0,88, КИО 0,73 по парку; фонд 238 512 ч, отработано 113 705 ч.', 'Баланс мощностей v75', 'ktg'],
  ['Правило · отгрузка: концентрат и щебень', 'Товарная продукция — концентрат (Fe) и щебень как побочный продукт дробления.', 'Регламент отгрузки', 'shipment'],
  ['Правило · запасы: ГКЗ A/B/C1/C2, JORC M/I/I', 'Ресурсы JORC Measured/Indicated/Inferred переводятся в запасы Proved/Probable; в РФ — категории ГКЗ.', 'JORC · ГКЗ', 'reserve_class'],
];
for (const [label, note, src, cls] of rules) add({ id: 'r:' + cls, label, kind: 'правило', scope: 'sem', topic: 'rules', at: '2026-08-01', note, src, cls });

// ── 2. Семантика: сущности ──
const ents = [
  ['ККД', 'Конусная дробилка крупного дробления: приём руды, выход ККД по весам (1ПС).', 'ENT 13306 · оборудование', 'kkd', 'crush'],
  ['КСМД', 'Среднее и мелкое дробление: замкнутый цикл с грохотом, возврат надрешётного.', 'ENT 13306 · оборудование', 'ksmd', 'crush'],
  ['МШЦУ', 'Мельница шарового измельчения: питание по 8 точкам весов, пульпа, классификация.', 'ENT 13306 · оборудование', 'mshtsu', 'mill'],
  ['Классификация', 'Гидроциклон: пески возвращаются в мельницу, слив идёт на обогащение.', 'Регламент обогащения', 'classifier', 'mill'],
  ['ЭКГ-8 / ЭКГ-10', 'Экскаваторы добычи: ковш 5 и 6,5 м³; 7 машин в плане МВ_1308.', 'Парк · 2.1', 'excavator', 'ogr'],
  ['Автосамосвал', 'Вывоз руды на ККД и склад, вскрыши — на отвал; рейс = погрузка → разгрузка → возврат.', 'Парк · 2.3', 'dump_truck', 'trans'],
  ['ЖД-транспорт', 'Думпкары: руда и кварцит, подача к ККД 79,05 млн т.', 'Баланс мощностей v75', 'zhd', 'trans'],
  ['Склад руды', 'Усреднительный склад: шихтовка по Fe перед подачей на фабрику.', 'Регламент шихтовки', 'ore_stock', 'quality'],
  ['Отвал', 'Вскрыша и пустая порода; размещение по секциям отвала.', 'Регламент ОГР', 'waste_dump', 'ogr'],
  ['Приёмный бункер ККД', 'Бункер приёма руды перед ККД; ограничение по приёму фабрики.', 'План · 2.2', 'feed_hopper', 'crush'],
  ['Конвейер', 'Транспорт руды между стадиями дробления и на склад.', 'ENT 13306 · оборудование', 'conveyor', 'crush'],
  ['Приём фабрики', 'Лимит руды на фабрику (т/сут, т/мес) — ограничение суточного плана.', 'План · 2.2', 'limit_factory', 'plan'],
];
for (const [label, note, src, cls, topic] of ents) add({ id: 'e:' + cls, label, kind: 'сущность', scope: 'sem', topic, at: '2026-08-01', note, src, cls });

// ── 3. Семантика: факты плана и парка ──
const totalV = P['объём_м3'], totalT = P['тоннаж_т'];
const feAvg = blocks.reduce((s, b) => s + b.fe * b.v, 0) / blocks.reduce((s, b) => s + b.v, 0);
const excNames = excs.map((e) => e.name);
add({ id: 'f:plan', label: 'План МВ_1308: ' + P['блоков'] + ' блоков, ' + DAYS + ' суток', kind: 'факт', scope: 'sem', topic: 'plan', at: '2026-08-01', note: 'Объём ' + f(totalV / 1000) + ' тыс. м³, тоннаж ' + f(totalT / 1e6, 2) + ' млн т, средний Fe ' + f(feAvg, 2) + ' %.', src: 'План МВ_1308 · 2.2', cls: 'plan_month' });
add({ id: 'f:fleet', label: 'Парк добычи: ' + excs.length + ' экскаваторов', kind: 'факт', scope: 'sem', topic: 'ogr', at: '2026-08-01', note: excNames.join(' · '), src: 'План МВ_1308 · 2.1', cls: 'excavator' });
add({ id: 'f:balance', label: 'Баланс мощностей v75: 19 машин, фонд 238 512 ч', kind: 'факт', scope: 'sem', topic: 'kpi', at: '2026-08-01', note: 'Отработано 113 705 ч; простои: ожидания 46 812 · тех 23 498 · ППР 14 755 · отказы 5 348 ч.', src: 'Баланс мощностей v75', cls: 'capacity_balance' });

// факты переделов из CHAIN
const chain = [
  ['БВР', 123.725, '2024-01 … 2026-09', 'кварцит (руда) из взрывов; вскрыша — отдельно, тыс. м³', 'bvr_volume', 'bvr'],
  ['ЭКС', 92.296, '2024-12 … 2026-05', 'руда 68,81 · вскрыша 22,90 · щебень 0,59; перегрузка 77,78', 'excavator', 'ogr'],
  ['АС', 92.296, '2024-12 … 2026-05', 'вывоз руды и вскрыши; на ККД идёт только руда', 'dump_truck', 'trans'],
  ['ЖД', 83.729, '2024-12 … 2026-09', 'только руда/кварцит; к ККД 79,05 млн т', 'zhd', 'trans'],
  ['ККД', 72.888, '2025-01 … 2026-09', 'выход ККД по весам (1ПС); контрольный замер приёма — 55 суток', 'kkd', 'crush'],
  ['КСМД', 73.059, '2025-01 … 2026-09', 'СД+МД в замкнутом цикле; петля возврата ≈ 87,3 млн т', 'ksmd', 'crush'],
  ['МШЦУ', 72.957, '2025-01 … 2026-09', 'питание мельниц по 8 точкам весов', 'mshtsu', 'mill'],
];
for (const [name, fact, win, note, cls, topic] of chain) {
  add({ id: 'f:' + cls, label: 'Факт · ' + name + ' — ' + fact.toFixed(1) + ' млн т', kind: 'факт', scope: 'sem', topic, at: '2026-08-01', note: win + '; ' + note, src: 'Баланс мощностей v75', cls });
}

// ── 4. Эпизоды по суткам ──
const dayAgg = Array.from({ length: DAYS }, () => ({ blocks: 0, v: 0, fe: 0, t: 0 }));
for (const b of blocks) {
  const d = Math.min(DAYS - 1, Math.max(0, Math.floor(b.st)));
  const a = dayAgg[d];
  a.blocks++; a.v += b.v; a.fe += b.v * b.fe;
}
const lo = feAvg - 0.5, hi = feAvg + 0.5;
for (let d = 0; d < DAYS; d++) {
  const a = dayAgg[d];
  const date = dstr(d);
  const fe = a.v ? a.fe / a.v : 0;
  const shift1 = add({ id: 'd:s1:' + d, label: 'Смена 1 · добыча · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'ogr', at: date, note: 'Блоков ' + Math.round(a.blocks / 2) + '; ЭКГ на смене: ' + Math.min(excs.length, 3 + (d % 3)) + '.', src: 'Сменный наряд · 2.2', cls: 'shift_plan' });
  const shift2 = add({ id: 'd:s2:' + d, label: 'Смена 2 · добыча · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'ogr', at: date, note: 'Блоков ' + (a.blocks - Math.round(a.blocks / 2)) + '; план суток закрыт.', src: 'Сменный наряд · 2.2', cls: 'shift_plan' });
  const planId = add({ id: 'd:plan:' + d, label: 'План суток ' + ddmm(date) + ' · ' + a.blocks + ' блоков', kind: 'решение', scope: 'epi', topic: 'plan', at: date, note: 'Объём ' + f(a.v / 1000) + ' тыс. м³ · тоннаж ' + f((a.v * RHO) / 1000) + ' тыс. т · Fe ' + f(fe, 2) + ' %.', src: 'План МВ_1308 · 2.2', cls: 'plan_day', links: [shift1, shift2] });
  const out = fe < lo || fe > hi;
  add({ id: 'd:fe:' + d, label: 'Fe суток ' + ddmm(date) + ' — ' + f(fe, 2) + ' %', kind: 'факт', scope: 'epi', topic: 'quality', at: date, note: out ? 'Вне коридора ' + f(lo, 2) + ' … ' + f(hi, 2) + ' % — нужна шихтовка.' : 'Внутри коридора ' + f(lo, 2) + ' … ' + f(hi, 2) + ' %.', src: 'План МВ_1308 · шихтовка', cls: 'fe_corridor', links: [planId] });

  // экскаваторы по суткам
  const byExc = new Map();
  for (const b of blocks) {
    if (Math.min(DAYS - 1, Math.max(0, Math.floor(b.st))) !== d) continue;
    const e = byExc.get(b.exc) ?? { n: 0, v: 0, fe: 0 };
    e.n++; e.v += b.v; e.fe += b.v * b.fe;
    byExc.set(b.exc, e);
  }
  for (const [name, e] of byExc) {
    add({ id: 'd:exc:' + d + ':' + name, label: name + ' · ' + ddmm(date) + ' · ' + e.n + ' блоков', kind: 'событие', scope: 'epi', topic: 'ogr', at: date, note: f(e.v / 1000) + ' тыс. м³ · ' + f((e.v * RHO) / 1000) + ' тыс. т · Fe ' + f(e.fe / e.v, 2) + ' %.', src: 'План МВ_1308 · 2.2', cls: 'excavator', links: [planId] });
  }
}


// ── 4b. Расширенные эпизоды: БВР, транспорт, фабрика, пробы, простои, диспетчеризация, отгрузка ──
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
const pad2 = (n) => String(n).padStart(2, '0');
for (let d = 0; d < DAYS; d++) {
  const a = dayAgg[d];
  const date = dstr(d);
  const planId = 'd:plan:' + d;
  const tDay = a.v * RHO / 1000; // тыс. т

  // БВР — один взрыв в сутки
  const blk = blocks[Math.min(blocks.length - 1, d * 39 + 7)];
  add({ id: 'd:bvr:' + d, label: 'Взрыв · блок ' + Math.round(blk.x) + ',' + Math.round(blk.y) + ' · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'bvr', at: date, note: 'Массовый взрыв, окно ≈7 ч; объём БВР ' + f(tDay * 0.32) + ' тыс. т (синтез по плану).', src: 'Синтез по плану · 2.2', cls: 'blast_event', links: [planId] });

  // Рейсы автосамосвалов — 8 в сутки
  for (let k = 0; k < 14; k++) {
    const exc = excNames[(d + k) % excNames.length];
    const trip = add({ id: 'd:trip:' + d + ':' + k, label: 'Рейс · автосамосвал №' + (100 + ((d * 13 + k * 7) % 60)) + ' · ' + exc, kind: 'событие', scope: 'epi', topic: 'trans', at: date, note: 'Руда · 55 т · плечо ' + f(2.2 + ((k + d) % 5) * 0.3) + ' км · цикл ' + (17 + ((d + k) % 5)) + ' мин (синтез).', src: 'Синтез по плану · 2.3', cls: 'truck_trip', links: [planId] });
  }

  // Фабрика: ККД, МШЦУ, концентрат, отгрузка
  const kkdIn = tDay * 1.0;
  const kkdOut = kkdIn * 0.985;
  add({ id: 'd:kkd:' + d, label: 'ККД · приём ' + f(kkdIn) + ' тыс. т · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'crush', at: date, note: 'Выход ККД ' + f(kkdOut) + ' тыс. т; щебень ' + f(kkdIn * 0.015) + ' тыс. т (синтез).', src: 'Синтез по плану · 2.3', cls: 'kkd_product', links: [planId] });
  add({ id: 'd:mill:' + d, label: 'МШЦУ · питание ' + f(kkdOut) + ' тыс. т · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'mill', at: date, note: 'Пульпа, классификация; плотность 38 % твёрдого (синтез).', src: 'Синтез по плану · 2.3', cls: 'mill_feed', links: [planId] });
  add({ id: 'd:conc:' + d, label: 'Концентрат · Fe ' + f(66.4 + (d % 5) * 0.15, 2) + ' % · ' + ddmm(date), kind: 'факт', scope: 'epi', topic: 'quality', at: date, note: 'Выход концентрата ' + f(kkdOut * 0.42) + ' тыс. т; влажность 9,4 % (синтез).', src: 'Синтез по плану · 2.3', cls: 'concentrate_grade', links: [planId] });
  add({ id: 'd:ship:' + d, label: 'Отгрузка · ' + f(kkdOut * 0.42) + ' тыс. т · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'quality', at: date, note: 'Концентрат на склад и потребителю; паспорт партии (синтез).', src: 'Синтез по плану · 2.3', cls: 'shipment', links: [planId] });

  // Пробы руды — 3 в сутки
  for (let k = 0; k < 3; k++) {
    add({ id: 'd:smp:' + d + ':' + k, label: 'Проба руды · Fe ' + f(32.6 + hash('s' + d + k) * 1.8, 2) + ' % · ' + ddmm(date), kind: 'факт', scope: 'epi', topic: 'quality', at: date, note: 'Смена ' + (1 + (k % 2)) + '; Fe маг ' + f(28.4 + hash('m' + d + k) * 1.2, 2) + ' %; влажность 7,8 % (синтез).', src: 'Синтез по плану · 2.3', cls: 'sample', links: [planId] });
  }

  // Фабрика: КСМД, обогащение, хвосты, конвейер, склад, отвал, бурение, погрузка
  add({ id: 'd:ksmd:' + d, label: 'КСМД · переработка ' + f(kkdOut) + ' тыс. т · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'crush', at: date, note: 'Замкнутый цикл с грохотом; возврат ≈1,19× (синтез).', src: 'Синтез по плану · 2.3', cls: 'ksmd', links: [planId] });
  add({ id: 'd:conv:' + d, label: 'Конвейер · ' + f(kkdOut) + ' тыс. т · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'crush', at: date, note: 'Транспорт дроблёной руды на склад и в мельницы (синтез).', src: 'Синтез по плану · 2.3', cls: 'conveyor', links: [planId] });
  add({ id: 'd:enr:' + d, label: 'Обогащение · извлечение ' + f(78 + hash('en' + d) * 3, 1) + ' % · ' + ddmm(date), kind: 'факт', scope: 'epi', topic: 'mill', at: date, note: 'Магнитная сепарация; Fe концентрата ' + f(66.2 + hash('ec' + d) * 0.6, 2) + ' % (синтез).', src: 'Синтез по плану · 2.3', cls: 'enrichment', links: [planId] });
  add({ id: 'd:tail:' + d, label: 'Хвосты · ' + f(kkdOut * 0.46) + ' тыс. т · ' + ddmm(date), kind: 'факт', scope: 'epi', topic: 'mill', at: date, note: 'Fe в хвостах ' + f(9.4 + hash('tl' + d) * 1.2, 2) + ' % (синтез).', src: 'Синтез по плану · 2.3', cls: 'tailings', links: [planId] });
  add({ id: 'd:stock:' + d, label: 'Склад руды · остаток ' + f(8 + hash('st' + d) * 9) + ' тыс. т · ' + ddmm(date), kind: 'факт', scope: 'epi', topic: 'quality', at: date, note: 'Усреднительный склад; Fe склада ' + f(33.2 + hash('sf' + d) * 0.6, 2) + ' % (синтез).', src: 'Синтез по плану · 2.3', cls: 'ore_stock', links: [planId] });
  add({ id: 'd:dmp:' + d, label: 'Вскрыша на отвал · ' + f(tDay * 0.32) + ' тыс. т · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'ogr', at: date, note: 'Секция отвала; плечо 3,4 км (синтез).', src: 'Синтез по плану · 2.3', cls: 'waste_dump', links: [planId] });
  add({ id: 'd:drl:' + d, label: 'Бурение · ' + (38 + (d % 9)) + ' скважин · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'bvr', at: date, note: 'Буровой станок; глубина 12…15 м; заряд ВВ ' + f(tDay * 0.3) + ' т (синтез).', src: 'Синтез по плану · 2.2', cls: 'blast_hole', links: [planId] });
  for (let sh = 1; sh <= 2; sh++) {
    add({ id: 'd:load:' + d + ':' + sh, label: 'Погрузка · смена ' + sh + ' · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'ogr', at: date, note: 'Ковшей ' + (58 + (d % 11) + sh * 2) + '; ЭКГ ' + Math.min(excs.length, 3 + (d % 4)) + ' (синтез).', src: 'Синтез по плану · 2.3', cls: 'loading', links: [planId] });
  }

  // Диспетчеризация и KPI
  add({ id: 'd:disp:' + d, label: 'Задание диспетчера · ' + ddmm(date), kind: 'решение', scope: 'epi', topic: 'plan', at: date, note: 'Приоритет — рудные блоки; перестановка 2 самосвалов (синтез).', src: 'Синтез по плану · 2.3', cls: 'dispatch_task', links: [planId] });
  add({ id: 'd:kio:' + d, label: 'КТГ 0,88 · КИО ' + f(0.70 + hash('k' + d) * 0.06, 2) + ' · ' + ddmm(date), kind: 'факт', scope: 'epi', topic: 'kpi', at: date, note: 'Фонд 236 ч · работа ' + f(0.70 * 236) + ' ч · ожидания ' + f((1 - 0.73) * 236 * 0.5) + ' ч (синтез).', src: 'Синтез по плану · 2.3', cls: 'kio', links: [planId] });

  // Простой — 1 в сутки; отказ — раз в 3 суток
  const excD = excNames[d % excNames.length];
  add({ id: 'd:down:' + d, label: 'Простой · ожидание автосамосвала · ' + excD, kind: 'событие', scope: 'epi', topic: 'toir', at: date, note: 'Длительность ' + (18 + Math.round(hash('w' + d) * 40)) + ' мин; влияние на смену −' + Math.round(40 + hash('v' + d) * 60) + ' м³ (синтез).', src: 'Синтез по плану · 2.1', cls: 'downtime_event', links: [planId] });
  if (d % 3 === 0) {
    add({ id: 'd:fail:' + d, label: 'Отказ · гидравлика · ' + excD, kind: 'риск', scope: 'epi', topic: 'toir', at: date, note: 'Простой ' + (4 + (d % 5)) + ' ч; режим отказа — износ; ISO 14224 (синтез).', src: 'Синтез по плану · 2.1', cls: 'failure', links: [planId] });
  }

  // ЖД — через сутки
  if (d % 2 === 0) {
    add({ id: 'd:zhd:' + d, label: 'Подача вагонов · 12 думпкаров · ' + ddmm(date), kind: 'событие', scope: 'epi', topic: 'trans', at: date, note: 'Руда/кварцит на ККД; плечо 4,1 км (синтез).', src: 'Синтез по плану · 2.3', cls: 'rail_wagon', links: [planId] });
  }

  // Шихтовка — если сутки вне коридора
  const feD = a.v ? a.fe / a.v : 0;
  if (feD < lo || feD > hi) {
    add({ id: 'd:blend:' + d, label: 'Шихтовка · ' + ddmm(date), kind: 'решение', scope: 'epi', topic: 'plan', at: date, note: 'Перестановка блоков между сутками для входа в коридор Fe; объём суток не меняется (синтез).', src: 'Синтез по плану · 2.2', cls: 'blend_recipe', links: [planId] });
  }
}

// ── 5. Блоки (выборка) ──
let k = 0;
for (let i = 0; i < blocks.length; i += 2) {
  const b = blocks[i];
  add({ id: 'b:' + i, label: 'Блок ' + Math.round(b.x) + ',' + Math.round(b.y) + ' · гор. ' + b.z0 + '…' + b.z1 + ' м', kind: 'факт', scope: 'epi', topic: 'geo', at: dstr(Math.min(DAYS - 1, Math.floor(b.st))), note: 'Fe ' + f(b.fe, 2) + ' % · ' + f(b.v) + ' м³ · ' + f((b.v * RHO) / 1000) + ' тыс. т · ' + b.exc + ' · сутки ' + (Math.floor(b.st) + 1) + '.', src: 'Блочная модель · Micromine', cls: 'geo_block' });
  k++;
}

// ── 6. ППР и риски (демо-слой ТОиР) ──
const maxH = Math.max(...excs.map((e) => e.hours));
excs.forEach((e, idx) => {
  const hh = hash(e.name);
  const risk = Math.round(8 + Math.pow(e.hours / maxH, 1.7) * 44 + (e.q === 650 ? 4 : 0) + hh * 8);
  const day = 3 + ((idx * 5 + Math.round(hh * 10)) % 24);
  const at = dstr(day - 1);
  add({ id: 't:ppr:' + idx, label: 'ППР · ' + (risk >= 45 ? 'внеплановый' : idx % 3 === 0 ? 'ТО-2' : 'ТО-1') + ' · ' + e.name, kind: 'событие', scope: 'epi', topic: 'toir', at, note: 'Наработка ' + f(e.hours) + ' ч; окно ремонта 8…22 ч (демо).', src: 'План ППР · 2.1', cls: 'ppr' });
  add({ id: 't:risk:' + idx, label: 'Риск · ' + e.name + ' · ' + risk, kind: 'риск', scope: 'epi', topic: 'toir', at, note: 'Здоровье ' + Math.round(Math.max(35, 100 - risk * 1.05 - idx * 0.4)) + '; наработка ' + f(e.hours) + ' ч; оценка — демо.', src: 'Паспорт актива · 2.1', cls: 'risk' });
});

out.sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
fs.writeFileSync(path.join(root, 'src/data/memory.json'), JSON.stringify({ meta: { start: dstr(0), end: dstr(DAYS - 1), total: out.length, sem: out.filter((x) => x.scope === 'sem').length, epi: out.filter((x) => x.scope === 'epi').length }, nodes: out }, null, 0));
console.log('memory records:', out.length, 'sem', out.filter((x) => x.scope === 'sem').length, 'epi', out.filter((x) => x.scope === 'epi').length, 'blocks sample', k);
