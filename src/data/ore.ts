import raw from './ore-plan.json';
import type { Status } from '../lib/types';

export type Block = { i: number; x: number; y: number; z0: number; z1: number; v: number; fe: number; s: string; exc: string; seq: number; st: number; du: number; zone: number };
export type Contour = { join: string; pts: [number, number][] };
export type Road = { id: string; name: string; pts: [number, number][]; type: string };
export type ExcPlan = { name: string; blocks: number; v: number; t: number; q: number; hours: number; fe: number };
export type ExcPoint = { x: number; y: number; z: number };
export type FleetBalance = { id: string; name: string; machines: number; fund: number; waiting: number; tech: number; ppr: number; unalloc: number; failures: number; worked: number };
export type ChainItem = { id: string; name: string; fact: number; window: string; note: string };
export type Asset = { id: string; name: string; fleet: string; model: string; q: number; hours: number; blocks: number; v: number; t: number; fe: number; health: number; risk: number; status: Status; nextPpr: string; pprType: string; factors: { name: string; val: number }[] };

const P = raw as any;

export const META = {
  project: P['проект'] as string,
  refM3: P['эталон_м3'] as number,
  volumeM3: P['объём_м3'] as number,
  tonnageT: P['тоннаж_т'] as number,
  rho: P['RHO'] as number,
  days: P['DAYS'] as number,
  blocks: P['блоков'] as number,
  contours: P['контуров'] as number,
  roads: P['roads'] as Road[],
  contoursData: P['contours'] as Contour[],
  zaxodok: P['заходок'] as number,
  weeks: P['недель'] as number,
  ktg: P['KTG'] as number,
  kio: P['KIO'] as number,
  period: 'август 2026',
};

export const BLOCKS = P['блоки'] as Block[];
export const EXCS = P['экскаваторы'] as ExcPlan[];
export const START = P['start'] as Record<string, ExcPoint>;
export const ROUTES = P['routes'] as Record<string, number[]>;
export const DAYS = META.days;

const feAvg = BLOCKS.reduce((s, b) => s + b.fe * b.v, 0) / BLOCKS.reduce((s, b) => s + b.v, 0);

export const PLAN = {
  volumeM3: META.volumeM3,
  tonnageT: META.tonnageT,
  feAvg,
  refM3: META.refM3,
  deltaRef: (META.volumeM3 - META.refM3) / META.refM3 * 100,
  blocks: META.blocks,
  days: META.days,
  excs: EXCS.length,
  ktg: META.ktg,
  kio: META.kio,
};

export function dayStats(d: number) {
  let blocks = 0, v = 0, fe = 0;
  for (const b of BLOCKS) if (Math.floor(b.st) === d) { blocks++; v += b.v; fe += b.v * b.fe; }
  return { day: d + 1, blocks, v, t: v * META.rho, fe: v ? fe / v : 0 };
}

export const DAY_SERIES = Array.from({ length: DAYS }, (_, d) => dayStats(d));

export type Horizon = { label: string; blocks: number; v: number; t: number; fe: number };
export function horizons(): Horizon[] {
  const bins = [-150, -120, -90, -60, -30, 0, 30, 60, 90];
  const map = bins.slice(0, -1).map((lo) => ({ lo, hi: lo + 30, blocks: 0, v: 0, t: 0, fe: 0 }));
  for (const b of BLOCKS) {
    const idx = Math.floor((b.z0 - (-150)) / 30);
    const k = Math.max(0, Math.min(map.length - 1, idx));
    const m = map[k];
    m.blocks++; m.v += b.v; m.t += b.v * META.rho; m.fe += b.v * b.fe;
  }
  return map.map((m) => ({ label: m.lo + '…' + (m.hi > 0 ? '+' : '') + m.hi + ' м', blocks: m.blocks, v: m.v, t: m.t, fe: m.v ? m.fe / m.v : 0 }));
}

export type ZoneStat = { zone: number; exc: string; color: string; blocks: number; v: number; t: number; fe: number };
export const ZONE_COLORS = ['#2f6fed', '#18a999', '#7a5af8', '#e08a1e', '#c0392b', '#2c7a4b', '#8d6e63'];
export function zones(): ZoneStat[] {
  const m = new Map<number, ZoneStat>();
  for (const b of BLOCKS) {
    if (!m.has(b.zone)) m.set(b.zone, { zone: b.zone, exc: b.exc, color: ZONE_COLORS[b.zone % ZONE_COLORS.length], blocks: 0, v: 0, t: 0, fe: 0 });
    const z = m.get(b.zone)!;
    z.blocks++; z.v += b.v; z.t += b.v * META.rho; z.fe += b.v * b.fe;
  }
  return Array.from(m.values()).sort((a, b) => a.zone - b.zone).map((z) => ({ ...z, fe: z.v ? z.fe / z.v : 0 }));
}

// ==== Баланс мощностей v75 (реальные данные карьер, 2026) ====
export const FLEETS: FleetBalance[] = [
  { id: 'mine', name: 'Добыча', machines: 9, fund: 129384, waiting: 31065, tech: 12605, ppr: 10269, unalloc: 4010, failures: 3591, worked: 67842 },
  { id: 'over', name: 'Вскрыша', machines: 5, fund: 49896, waiting: 10176, tech: 3571, ppr: 2322, unalloc: 9888, failures: 929, worked: 23010 },
  { id: 'trans', name: 'Перегрузки', machines: 5, fund: 59232, waiting: 5571, tech: 7322, ppr: 2164, unalloc: 20494, failures: 828, worked: 22853 },
];

export const FLEET_TOTAL = {
  machines: FLEETS.reduce((s, f) => s + f.machines, 0),
  fund: FLEETS.reduce((s, f) => s + f.fund, 0),
  worked: FLEETS.reduce((s, f) => s + f.worked, 0),
  waiting: FLEETS.reduce((s, f) => s + f.waiting, 0),
  tech: FLEETS.reduce((s, f) => s + f.tech, 0),
  ppr: FLEETS.reduce((s, f) => s + f.ppr, 0),
  unalloc: FLEETS.reduce((s, f) => s + f.unalloc, 0),
  failures: FLEETS.reduce((s, f) => s + f.failures, 0),
};

export const CHAIN: ChainItem[] = [
  { id: 'bvr', name: 'БВР', fact: 123.725, window: '2024-01 … 2026-09', note: 'кварцит (руда) из взрывов; вскрыша — отдельно, тыс. м³' },
  { id: 'eks', name: 'ЭКС', fact: 92.296, window: '2024-12 … 2026-05', note: 'блок добычи, все грузы: руда 68,81 · вскрыша 22,90 · щебень 0,59; перегрузка 77,78' },
  { id: 'as', name: 'АС', fact: 92.296, window: '2024-12 … 2026-05', note: 'вывоз: руда 68,81 + вскрыша 22,90 + щебень 0,59; на ККД идёт только руда' },
  { id: 'zhd', name: 'ЖД', fact: 83.729, window: '2024-12 … 2026-09', note: 'только руда/кварцит; к ККД 79,05 млн т' },
  { id: 'kkd', name: 'ККД', fact: 72.888, window: '2025-01 … 2026-09', note: 'выход ККД по весам (1ПС); контрольный замер приёма — 55 суток' },
  { id: 'ksmd', name: 'КСМД', fact: 73.059, window: '2025-01 … 2026-09', note: 'СД+МД в замкнутом цикле; петля возврата ≈87,3 млн т, нагрузка ≈1,19×' },
  { id: 'mshtsu', name: 'МШЦУ', fact: 72.957, window: '2025-01 … 2026-09', note: 'питание мельниц по 8 точкам М весов' },
];

// ==== Демо-слой ТОиР: наработка/блоки/Fe — из плана МВ_1308, здоровье и риски — демо ====
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
const maxH = Math.max(...EXCS.map((e) => e.hours));
export const ASSETS: Asset[] = EXCS.map((e, idx) => {
  const hh = hash(e.name);
  const risk = Math.round(8 + Math.pow(e.hours / maxH, 1.7) * 44 + (e.q === 650 ? 4 : 0) + hh * 8);
  const health = Math.max(35, 100 - risk * 1.05 - idx * 0.4);
  const status: Status = risk >= 45 ? 'alarm' : risk >= 30 ? 'warn' : 'ok';
  const pprType = risk >= 45 ? 'ППР (внеплановый)' : idx % 3 === 0 ? 'ТО-2' : 'ТО-1';
  const day = 3 + ((idx * 5 + Math.round(hh * 10)) % 24);
  return {
    id: 'exc-' + idx, name: e.name, fleet: e.name.startsWith('ЭКГ-10') ? 'ЭКГ-10 · добыча' : 'ЭКГ-8 · добыча', model: e.name,
    q: e.q, hours: e.hours, blocks: e.blocks, v: e.v, t: e.t, fe: e.fe, health: Math.round(health), risk, status,
    nextPpr: 'авг ' + String(day).padStart(2, '0'), pprType,
    factors: [
      { name: 'наработка', val: Math.round(40 + (e.hours / maxH) * 55) },
      { name: 'вибрация', val: Math.round(25 + hh * 60) },
      { name: 'темп. масла', val: Math.round(30 + hash(e.name + 't') * 55) },
      { name: 'износ ковша', val: Math.round(20 + hash(e.name + 'w') * 60) },
    ],
  };
});

export const PPR_ORDERS: { id: string; asset: string; type: string; date: string; hours: number; status: Status }[] = ASSETS.map((a, i) => ({
  id: 'ППР-' + String(2601 + i),
  asset: a.name, type: a.pprType, date: a.nextPpr, hours: Math.round(8 + hash(a.name + 'p') * 14), status: a.risk >= 45 ? 'alarm' : a.risk >= 30 ? 'warn' : 'ok',
}));

export const FLEET_NAME = (id: string) => FLEETS.find((f) => f.id === id)?.name ?? id;



// ==== Шихтовка по Fe: перестановка блоков между сутками для входа в коридор ====
export type BlendDay = { day: number; before: number; after: number; vBefore: number; vAfter: number; swaps: number };
export type BlendResult = { target: number; lo: number; hi: number; days: BlendDay[]; swaps: number; fullDays: number; outsideBefore: number; outsideAfter: number; vMaxDeltaPct: number };

export function blendFe(): BlendResult {
  const target = feAvg;
  const lo = target - 0.5, hi = target + 0.5;
  // шихтуем только «полные» сутки (объём ≥ 50 тыс. м³); хвост месяца — неполные сутки
  const full = Array.from({ length: DAYS }, (_, d) => d).filter((d) => DAY_SERIES[d].v >= 50000);
  const before = DAY_SERIES.map((d) => d.fe);
  const assign = BLOCKS.map((b) => Math.floor(b.st));
  const lists: number[][] = Array.from({ length: DAYS }, () => []);
  for (let i = 0; i < BLOCKS.length; i++) lists[assign[i]].push(i);
  const dayV = new Array(DAYS).fill(0), dayF = new Array(DAYS).fill(0), daySw = new Array(DAYS).fill(0);
  for (let i = 0; i < BLOCKS.length; i++) { dayV[assign[i]] += BLOCKS[i].v; dayF[assign[i]] += BLOCKS[i].v * BLOCKS[i].fe; }
  const feOf = (d: number) => (dayV[d] ? dayF[d] / dayV[d] : 0);
  const outside = (arr: number[]) => full.filter((d) => arr[d] < lo || arr[d] > hi).length;

  let swaps = 0;
  for (let it = 0; it < 400; it++) {
    let dHi = -1, dLo = -1; let fHi = -1, fLo = 1e9;
    for (const d of full) { const f = feOf(d); if (f > fHi) { fHi = f; dHi = d; } if (f < fLo) { fLo = f; dLo = d; } }
    if (dHi === dLo || dHi < 0 || dLo < 0 || (fHi - target < 0.04 && target - fLo < 0.04)) break;
    const candHi = lists[dHi].slice().sort((a, b) => BLOCKS[b].fe - BLOCKS[a].fe).slice(0, 40);
    const candLo = lists[dLo].slice().sort((a, b) => BLOCKS[a].fe - BLOCKS[b].fe).slice(0, 40);
    const base = Math.pow(feOf(dHi) - target, 2) + Math.pow(feOf(dLo) - target, 2);
    let vh = dayV[dHi], fh = dayF[dHi], vl = dayV[dLo], fl = dayF[dLo];
    let bestK = 0, bestScore = base;
    const lim = Math.min(40, candHi.length, candLo.length);
    for (let k = 1; k <= lim; k++) {
      const A = BLOCKS[candHi[k - 1]], B = BLOCKS[candLo[k - 1]];
      vh = vh - A.v + B.v; fh = fh - A.v * A.fe + B.v * B.fe;
      vl = vl - B.v + A.v; fl = fl - B.v * B.fe + A.v * A.fe;
      const eh = (vh ? fh / vh : 0) - target, el = (vl ? fl / vl : 0) - target;
      const sc = eh * eh + el * el;
      if (sc < bestScore - 1e-9) { bestScore = sc; bestK = k; }
    }
    if (bestK === 0) break;
    const takeHi = candHi.slice(0, bestK), takeLo = candLo.slice(0, bestK);
    for (let k = 0; k < bestK; k++) {
      const i = takeHi[k], j = takeLo[k];
      const A = BLOCKS[i], B = BLOCKS[j];
      dayV[dHi] = dayV[dHi] - A.v + B.v; dayF[dHi] = dayF[dHi] - A.v * A.fe + B.v * B.fe;
      dayV[dLo] = dayV[dLo] - B.v + A.v; dayF[dLo] = dayF[dLo] - B.v * B.fe + A.v * A.fe;
      assign[i] = dLo; assign[j] = dHi;
      daySw[dHi]++; daySw[dLo]++;
      swaps++;
    }
    lists[dHi] = lists[dHi].filter((x) => !takeHi.includes(x)).concat(takeLo);
    lists[dLo] = lists[dLo].filter((x) => !takeLo.includes(x)).concat(takeHi);
  }
  const days: BlendDay[] = Array.from({ length: DAYS }, (_, d) => ({ day: d + 1, before: before[d], after: feOf(d), vBefore: DAY_SERIES[d].v, vAfter: dayV[d], swaps: daySw[d] }));
  const vMaxDeltaPct = Math.max(...full.map((d) => Math.abs(days[d].vAfter - days[d].vBefore) / Math.max(1, days[d].vBefore) * 100));
  return { target, lo, hi, days, swaps, fullDays: full.length, outsideBefore: outside(before), outsideAfter: outside(days.map((d) => d.after)), vMaxDeltaPct };
}
