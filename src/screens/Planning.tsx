import { useMemo, useState } from 'react';
import { Card, Kpi } from '../components/ui';
import { PageHead } from '../components/Layout';
import pl from '../data/planning.json';
import { BLOCKS, META } from '../data/ore';

type PL = typeof pl;
const P = pl as unknown as {
  meta: { month: string; monthLabel: string; days: number; shifts: number; blocks: number; v: number; t: number; feAvg: number; lo: number; hi: number; sorts: Record<string, number>; excTotal: number; excReal: number };
  excs: { id: string; name: string; model: string; q: number; blocks: number; v: number; t: number; fe: number; hours: number; ktg: number; kio: number; real: boolean }[];
  days: { d: number; date: string; blocks: number; v: number; t: number; fe: number; inCorridor: boolean; mix: Record<string, number>; sh: { v: number; t: number; blocks: number; fe: number }[] }[];
  weeks: { w: number; from: string; to: string; days: number; v: number; t: number; fe: number; blocks: number }[];
  year: { m: string; name: string; v: number; t: number; fe: number; waste: number; koeff: number; real: boolean }[];
  constraints: { id: string; name: string; status: string; detail: string }[];
};

const nf = (x: number, k = 1) => x.toLocaleString('ru-RU', { minimumFractionDigits: k, maximumFractionDigits: k });
const STATUS_COL: Record<string, string> = { ok: 'var(--ok)', warn: 'var(--warn)', na: 'var(--color-dim)' };
const STATUS_TXT: Record<string, string> = { ok: 'выполнено', warn: 'нарушено', na: 'не проверяется' };

const HORIZONS = ['Год', 'Месяц', 'Неделя', 'Сутки', 'Смена'];
const APPLIES: Record<string, number[]> = {
  'О1': [1, 2, 3, 4], 'О2': [1, 2, 3, 4], 'О3': [1, 2, 3, 4], 'О4': [1, 2, 3, 4], 'О5': [1, 2, 3, 4],
  'О6': [1, 2, 3, 4], 'О7': [1, 2, 3, 4], 'О8': [1, 2, 3, 4], 'О9': [1, 2, 3], 'О10': [1, 2, 3],
  'О11': [1, 2, 3, 4], 'О12': [1, 2, 3, 4], 'О13': [1, 2], 'О14': [0, 1], 'О15': [1, 2, 3],
};

// ─── 2.6.1 Каскад ───────────────────────────────────────────────────────────
export function PlanCascade({ onGo }: { onGo: (tab: 'pmonth' | 'pshift') => void }) {
  const yearV = P.year.reduce((s, m) => s + m.v, 0);
  const yearT = P.year.reduce((s, m) => s + m.t, 0);
  const shiftV = P.days.reduce((s, d) => s + d.sh[0].v + d.sh[1].v, 0) / (P.meta.days * 2);
  const rows = [
    { h: 'Год', src: 'Годовая производственная программа', det: 'месяц, вид работ', v: yearV, t: yearT, fe: P.meta.feAvg, status: 'утверждена', tab: null as any },
    { h: 'Месяц', src: 'План МВ_1308 (APS-секвенция)', det: 'сутки, смена, экскаватор, блок', v: P.meta.v, t: P.meta.t, fe: P.meta.feAvg, status: 'утверждён', tab: 'pmonth' as const },
    { h: 'Неделя', src: 'Разузлование месяца на 4 недели', det: 'сутки, экскаватор, пункт назначения', v: P.meta.v, t: P.meta.t, fe: P.meta.feAvg, status: 'черновик', tab: null },
    { h: 'Сутки', src: 'Недельный график + запрос фабрики', det: 'смена, экскаватор, забой', v: P.meta.v, t: P.meta.t, fe: P.meta.feAvg, status: 'черновик', tab: null },
    { h: 'Смена', src: 'Суточный план', det: 'экскаватор, забой, направление, шихтпакет', v: shiftV, t: shiftV * 3.2, fe: P.meta.feAvg, status: 'наряд', tab: 'pshift' as const },
  ];
  return (
    <div>
      <PageHead compact eyebrow="2.6 · Планирование · замещение Alastri"
        title="Каскад планов: от года до смены"
        lead="Год → месяц → неделя → сутки → смена. Вниз передаются объёмы и ограничения, вверх — факт и отклонения. Месяц — план МВ_1308 (реальные данные), остальные горизонты — синтез от него." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-3 mb-3">
        <Kpi label="Год" value={nf(yearT / 1e6, 1) + ' млн т'} formula="12 месяцев · программа" />
        <Kpi label="Месяц" value={nf(P.meta.t / 1e6, 2) + ' млн т'} formula={nf(P.meta.v / 1000, 1) + ' тыс. м³ · ' + P.meta.blocks + ' блоков'} tone="acid" />
        <Kpi label="Сутки" value={nf(P.meta.t / P.meta.days / 1000, 1) + ' тыс. т'} formula="28 суток · 2 смены" />
        <Kpi label="Смена" value={nf(shiftV / 1000, 1) + ' тыс. м³'} formula={'56 смен · Fe ' + nf(P.meta.feAvg, 2) + ' %'} />
      </div>

      <Card title="Горизонты каскада" pad>
        <div className="flex flex-col gap-2">
          {rows.map((r, i) => (
            <div key={r.h} role={r.tab ? 'button' : undefined} tabIndex={r.tab ? 0 : undefined}
              onClick={() => r.tab && onGo(r.tab)}
              style={{ display: 'grid', gridTemplateColumns: '110px 1fr 210px 140px 130px', gap: 12, alignItems: 'center', padding: '8px 10px', border: '1px solid var(--color-line)', borderLeft: '3px solid ' + (i === 1 ? 'var(--color-acid)' : '#d8d4cb'), borderRadius: 10, cursor: r.tab ? 'pointer' : 'default', background: i === 1 ? '#fffaf6' : '#fff' }}>
              <div>
                <div className="mono" style={{ fontSize: 11, color: '#b8410c' }}>{i + 1} · {r.h}</div>
              </div>
              <div>
                <div style={{ fontSize: 12.5 }}>{r.src}</div>
                <div className="small muted" style={{ fontSize: 11 }}>{r.det}</div>
              </div>
              <div className="mono" style={{ fontSize: 13 }}>{nf(r.v / 1000, 1)} тыс. м³</div>
              <div className="mono" style={{ fontSize: 12 }}>{nf(r.t / 1e6, 2)} млн т</div>
              <div className="small" style={{ color: r.status === 'утверждён' || r.status === 'утверждена' ? 'var(--ok)' : r.status === 'наряд' ? '#b8410c' : 'var(--color-dim)' }}>{r.status}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-3" title="Какие ограничения проверяет горизонт" pad={false}>
        <div style={{ overflowX: 'auto' }}>
          <div className="trow" style={{ gridTemplateColumns: '54px 1fr 60px 60px 60px 60px 60px', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-mute)', textTransform: 'uppercase' }}>
            <span>№</span><span>Ограничение</span>{HORIZONS.map((h) => <span key={h} style={{ textAlign: 'center' }}>{h}</span>)}
          </div>
          {P.constraints.map((c) => (
            <div key={c.id} className="trow" style={{ gridTemplateColumns: '54px 1fr 60px 60px 60px 60px 60px' }}>
              <span className="mono" style={{ fontSize: 11 }}>{c.id}</span>
              <span className="small">{c.name}</span>
              {HORIZONS.map((_, hi) => {
                const on = (APPLIES[c.id] ?? []).includes(hi);
                const warn = on && hi === 1 && c.status === 'warn';
                return <span key={hi} style={{ textAlign: 'center', fontSize: 12, color: !on ? '#cfcbc3' : warn ? 'var(--warn)' : 'var(--ok)' }}>{!on ? '·' : warn ? '!' : '✓'}</span>;
              })}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─── 2.6.3 Месяц ────────────────────────────────────────────────────────────
const SCENARIOS = [
  { id: 'volume', label: 'Выполнение объёма', w: 'w4 ↓, w1 0,3', dv: 1.02, df: 0.0, out: 16, lor: 1.0 },
  { id: 'quality', label: 'Выравнивание качества', w: 'w1 ↑, w2 0,5', dv: 0.97, df: 0.12, out: 4, lor: 0.98 },
  { id: 'rich', label: 'Сбережение богатой руды', w: 'w5 ↑, w1 0,5', dv: 0.95, df: 0.05, out: 9, lor: 0.88 },
];

export function PlanMonth2() {
  const [sc, setSc] = useState(0);
  const s = SCENARIOS[sc];
  const v = P.meta.v * s.dv, t = P.meta.t * s.dv, fe = P.meta.feAvg + s.df;
  const outside = s.out;

  // бары по суткам
  const W = 760, H = 150, n = P.days.length;
  const maxFe = Math.max(...P.days.map((d) => d.fe)) + 0.4, minFe = Math.min(...P.days.map((d) => d.fe)) - 0.4;
  const y = (x: number) => H - ((x - minFe) / (maxFe - minFe)) * H;
  const bw = W / n;

  return (
    <div>
      <PageHead compact eyebrow="2.6 · Планирование · месяц МВ_1308"
        title="Месячный план: 14 экскаваторов, блоки, ограничения"
        lead="Раскладка блоков 10×10×15 м по экскаваторам и суткам, проверка ограничений О1–О15, сценарии с весами оптимизатора, качество по суткам в коридоре." />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-x-5 gap-y-3 mb-3">
        <Kpi label="Объём" value={nf(v / 1000, 0) + ' тыс. м³'} formula={P.meta.blocks + ' блоков · 28 суток'} />
        <Kpi label="Тоннаж" value={nf(t / 1e6, 2) + ' млн т'} formula={'плотность ' + nf(3.2, 2) + ' т/м³'} />
        <Kpi label="Fe план" value={nf(fe, 2) + ' %'} formula={'коридор ' + nf(P.meta.lo, 2) + '…' + nf(P.meta.hi, 2)} tone="acid" />
        <Kpi label="Вне коридора" value={String(outside)} formula="суток из 28 · нужна шихтовка" />
        <Kpi label="Экскаваторов" value={String(P.meta.excTotal)} formula={P.meta.excReal + ' реальных + 7 синтез'} />
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mono small muted" style={{ fontSize: 10 }}>сценарий:</span>
          {SCENARIOS.map((x, i) => (
            <button key={x.id} type="button" onClick={() => setSc(i)}
              style={{ padding: '3px 9px', fontSize: 10.5, borderRadius: 999, border: '1px solid ' + (i === sc ? '#b8410c' : '#d8d4cb'), background: i === sc ? '#fff1e8' : 'transparent', color: i === sc ? '#b8410c' : '#8d8a83' }}>
              {x.label} · {x.w}
            </button>
          ))}
        </div>

        <div className="grid gap-3 mt-3" style={{ gridTemplateColumns: 'minmax(0,1fr) 340px' }}>
          <div style={{ minWidth: 0 }}>
            <p className="mono small muted" style={{ marginBottom: 6, fontSize: 10 }}>Fe по суткам, % · коридор {nf(P.meta.lo, 2)}…{nf(P.meta.hi, 2)}</p>
            <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 170 }}>
              <rect x={0} y={y(P.meta.hi)} width={W} height={Math.max(1, y(P.meta.lo) - y(P.meta.hi))} fill="#e8f3ea" />
              {P.days.map((d, i) => {
                const bad = !d.inCorridor;
                const top = Math.min(y(d.fe), y(P.meta.hi));
                const h = Math.max(2, Math.abs(y(d.fe) - y(P.meta.hi)));
                return <rect key={d.d} x={i * bw + 2} y={Math.min(top, top)} width={bw - 4} height={h} fill={bad ? '#c0392b' : '#5b9dff'} opacity={0.85} />;
              })}
              <line x1={0} y1={y(P.meta.feAvg)} x2={W} y2={y(P.meta.feAvg)} stroke="#8d8a83" strokeDasharray="3 3" />
            </svg>
            <div className="flex justify-between small muted" style={{ fontSize: 10 }}><span>01.08</span><span>красные — вне коридора</span><span>28.08</span></div>

            <p className="mono small muted" style={{ margin: '12px 0 6px', fontSize: 10 }}>сорта руды · тыс. м³</p>
            <div className="flex flex-col gap-1.5">
              {Object.entries(P.meta.sorts).map(([k, val]) => (
                <div key={k} className="flex items-center gap-2">
                  <span className="mono" style={{ width: 54, fontSize: 11 }}>{k}</span>
                  <div style={{ height: 8, flex: 1, background: '#f1efe9', borderRadius: 99 }}>
                    <div style={{ height: '100%', width: Math.round((val / Math.max(...Object.values(P.meta.sorts))) * 100) + '%', background: '#5b9dff', borderRadius: 99 }} />
                  </div>
                  <span className="mono" style={{ width: 70, fontSize: 11, textAlign: 'right' }}>{nf(val, 0)}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="mono small muted" style={{ marginBottom: 6, fontSize: 10 }}>ограничения О1–О15</p>
            <div style={{ maxHeight: 330, overflow: 'auto', border: '1px solid var(--color-line)', borderRadius: 10 }}>
              {P.constraints.map((c) => (
                <div key={c.id} style={{ padding: '5px 8px', borderBottom: '1px solid #f1efe9' }}>
                  <div className="flex items-center gap-2">
                    <span className="mono" style={{ fontSize: 10.5, width: 26 }}>{c.id}</span>
                    <span style={{ fontSize: 11.5 }}>{c.name}</span>
                    <span style={{ marginLeft: 'auto', fontSize: 10, color: STATUS_COL[c.status] }}>{STATUS_TXT[c.status]}</span>
                  </div>
                  <div className="small muted" style={{ fontSize: 10, marginLeft: 34 }}>{c.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Card className="mt-3" title="Экскаваторы: раскладка месяца" pad={false}>
        <div style={{ overflowX: 'auto' }}>
          <div className="trow" style={{ gridTemplateColumns: '130px 80px 70px 100px 100px 70px 80px 90px', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-mute)', textTransform: 'uppercase' }}>
            <span>машина</span><span>ковш</span><span>блоков</span><span>объём, м³</span><span>тоннаж, т</span><span>Fe</span><span>фонд, ч</span><span>источник</span>
          </div>
          {P.excs.map((e) => (
            <div key={e.id} className="trow" style={{ gridTemplateColumns: '130px 80px 70px 100px 100px 70px 80px 90px' }}>
              <b>{e.name}</b>
              <span className="mono">{e.q / 100} м³</span>
              <span className="mono">{e.blocks || '—'}</span>
              <span className="mono">{nf(e.v, 0)}</span>
              <span className="mono">{nf(e.t, 0)}</span>
              <span className="mono">{nf(e.fe, 2)}</span>
              <span className="mono">{e.hours}</span>
              <span className="small" style={{ color: e.real ? 'var(--ok)' : 'var(--color-dim)' }}>{e.real ? 'реальные' : 'синтез'}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─── 2.6.6 Смена и наряд ────────────────────────────────────────────────────
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };

export function PlanShift() {
  const [day, setDay] = useState(0); // 0..27
  const [shift, setShift] = useState(0); // 0 | 1

  const dayBlocks = useMemo(() => {
    const all = BLOCKS.filter((b) => Math.floor(b.st) === day).slice().sort((a, b) => a.i - b.i);
    const half = Math.ceil(all.length / 2);
    const arr = shift === 0 ? all.slice(0, half) : all.slice(half);
    const m = new Map<string, { name: string; n: number; v: number; fe: number; list: typeof BLOCKS }>();
    for (const b of arr) {
      const e = m.get(b.exc) ?? { name: b.exc, n: 0, v: 0, fe: 0, list: [] as typeof BLOCKS };
      e.n++; e.v += b.v; e.fe += b.v * b.fe; e.list.push(b);
      m.set(b.exc, e);
    }
    return Array.from(m.values()).map((e) => ({ ...e, fe: e.v ? e.fe / e.v : 0 })).sort((a, b) => b.v - a.v);
  }, [day, shift]);

  const dayAgg = P.days[day];
  const planV = dayAgg.sh[shift].v;
  const planT = dayAgg.sh[shift].t;
  const planFe = dayAgg.sh[shift].fe;
  const factK = 0.93 + hash('fact' + day + shift) * 0.11;
  const factV = Math.round(planV * factK);
  const factT = Math.round(factV * 3.2);
  const dev = planV ? ((factV - planV) / planV) * 100 : 0;

  return (
    <div>
      <PageHead compact eyebrow="2.6 · Планирование · смена и наряд"
        title="Сменный наряд и факт исполнения"
        lead="Наряд по экскаваторам на смену: забои, блоки, направления, шихтпакет. Факт — синтез по плану (отклонение до ±8 %), план-факт накапливается по суткам." />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-x-5 gap-y-3 mb-3">
        <Kpi label="Сутки" value={dayAgg.date.slice(8, 10) + '.' + dayAgg.date.slice(5, 7)} formula={'Fe ' + nf(dayAgg.fe, 2) + ' % ' + (dayAgg.inCorridor ? '· в коридоре' : '· вне коридора')} />
        <Kpi label="Смена" value={shift === 0 ? '1' : '2'} formula={dayBlocks.length + ' экскаваторов · ' + dayBlocks.reduce((s, e) => s + e.n, 0) + ' блоков'} />
        <Kpi label="План смены" value={nf(planV / 1000, 1) + ' тыс. м³'} formula={nf(planT / 1000, 1) + ' тыс. т · Fe ' + nf(planFe, 2)} />
        <Kpi label="Факт" value={nf(factV / 1000, 1) + ' тыс. м³'} formula={nf(factT / 1000, 1) + ' тыс. т · синтез'} tone="acid" />
        <Kpi label="Отклонение" value={(dev >= 0 ? '+' : '') + nf(dev, 1) + ' %'} formula={dev >= -2 && dev <= 2 ? 'в допуске ±2 %' : 'вне допуска ±2 %'} />
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button className="btn btn-ghost btn-xs" onClick={() => setDay((d) => Math.max(0, d - 1))}>‹</button>
            <span className="mono" style={{ fontSize: 11 }}>сутки {day + 1}</span>
            <button className="btn btn-ghost btn-xs" onClick={() => setDay((d) => Math.min(P.meta.days - 1, d + 1))}>›</button>
          </div>
          <div className="flex" style={{ border: '1px solid #c9c4b9' }}>
            {[0, 1].map((s) => (
              <button key={s} type="button" onClick={() => setShift(s)}
                style={{ padding: '4px 10px', fontSize: 10.5, background: shift === s ? 'var(--color-acid)' : 'transparent', color: shift === s ? '#140800' : '#8d8a83' }}>смена {s + 1}</button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 mt-3" style={{ gridTemplateColumns: 'minmax(0,1fr) 300px' }}>
          <div style={{ minWidth: 0 }}>
            <div className="trow" style={{ gridTemplateColumns: '130px 60px 90px 90px 60px 1fr', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-mute)', textTransform: 'uppercase' }}>
              <span>экскаватор</span><span>блоков</span><span>объём, м³</span><span>тоннаж, т</span><span>Fe</span><span>забои (блоки)</span>
            </div>
            {dayBlocks.map((e) => (
              <div key={e.name} className="trow" style={{ gridTemplateColumns: '130px 60px 90px 90px 60px 1fr' }}>
                <b>{e.name}</b>
                <span className="mono">{e.n}</span>
                <span className="mono">{nf(e.v, 0)}</span>
                <span className="mono">{nf(e.v * 3.2, 0)}</span>
                <span className="mono">{nf(e.fe, 2)}</span>
                <span className="small muted" style={{ fontSize: 10.5 }}>{e.list.slice(0, 4).map((b) => b.i).join(', ')}{e.n > 4 ? ' …' : ''}</span>
              </div>
            ))}
          </div>

          <div>
            <div className="card pad" style={{ background: '#fffaf6' }}>
              <div className="mono small muted" style={{ fontSize: 10 }}>наряд на смену</div>
              <div style={{ fontSize: 13, fontWeight: 600, margin: '4px 0 6px' }}>Смена {shift + 1} · {dayAgg.date.slice(8, 10)}.{dayAgg.date.slice(5, 7)}.2026</div>
              <div className="small muted" style={{ fontSize: 11 }}>
                План: {nf(planV, 0)} м³ · {nf(planT / 1000, 1)} тыс. т · Fe {nf(planFe, 2)} %.
                Экскаваторов: {dayBlocks.length}. Шихтпакет: сутки {dayAgg.inCorridor ? 'в коридоре' : 'требуют шихтовки'}.
              </div>
              <div className="mono" style={{ fontSize: 10, color: '#8d8a83', marginTop: 10 }}>факт · синтез</div>
              <div className="flex flex-col gap-1 mt-1" style={{ fontSize: 11 }}>
                <div className="flex justify-between"><span className="muted">объём</span><span className="mono">{nf(factV, 0)} м³</span></div>
                <div className="flex justify-between"><span className="muted">тоннаж</span><span className="mono">{nf(factT, 0)} т</span></div>
                <div className="flex justify-between"><span className="muted">к плану</span><span className="mono" style={{ color: Math.abs(dev) <= 2 ? 'var(--ok)' : 'var(--warn)' }}>{(dev >= 0 ? '+' : '') + nf(dev, 1)} %</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
