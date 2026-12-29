import { useEffect, useMemo, useState } from 'react';
import { Card, Kpi, Meter } from '../components/ui';
import { PageHead } from '../components/Layout';
import { Pit3D } from '../components/Pit3D';
import { BLOCKS, DAY_SERIES, DAYS, EXCS, META, PLAN, ZONE_COLORS, blendFe, horizons, zones, type Block } from '../data/ore';
import { nf, dec } from '../lib/metrics';

function Bar({ value, max, color = '#0b0b0c' }: { value: number; max: number; color?: string }) {
  return (
    <div style={{ height: 8, background: '#eceae5', borderRadius: 4, overflow: 'hidden' }}>
      <i style={{ display: 'block', height: '100%', width: Math.max(1, value / max * 100) + '%', background: color, borderRadius: 4 }} />
    </div>
  );
}

export function PlanMonth() {
  const vols = EXCS.map((e) => e.v);
  const maxV = Math.max(...vols);
  const hs = horizons();
  const maxH = Math.max(...hs.map((h) => h.v));
  const zs = zones();
  const feBins = useMemo(() => {
    const bins = [30, 31, 32, 33, 34, 35, 36];
    const counts = bins.slice(0, -1).map(() => 0);
    for (const b of BLOCKS) {
      const k = Math.max(0, Math.min(counts.length - 1, Math.floor(b.fe - 30)));
      counts[k]++;
    }
    return bins.slice(0, -1).map((lo, i) => ({ label: lo + '–' + (lo + 1), count: counts[i] }));
  }, []);
  const maxFe = Math.max(...feBins.map((b) => b.count));
  return (
    <div>
      <PageHead compact eyebrow="2.2 · Планирование горных работ · план месяца" title="Месячный план МВ_1308 · август 2026"
        lead="Реальные данные карьер: 1 090 выемочных блоков, 7 экскаваторов ЭКГ, горизонты, парк и качество Fe. Окно — 28 суток, 91 заходка." />
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-x-5 gap-y-3 mb-3">
        <Kpi label="Объём плана" value={dec(PLAN.volumeM3 / 1e6, 3)} unit="млн м³" formula={'Δ к эталону ' + dec(PLAN.deltaRef, 1) + '%'} tone="acid" />
        <Kpi label="Тоннаж" value={dec(PLAN.tonnageT / 1e6, 2)} unit="млн т" formula={'ρ = ' + META.rho + ' т/м³'} />
        <Kpi label="Блоков" value={nf(PLAN.blocks)} formula={META.zaxodok + ' заходок · ' + META.weeks + ' нед.'} />
        <Kpi label="Fe среднее" value={dec(PLAN.feAvg, 2)} unit="%" formula="средневзвешенное по блокам" />
        <Kpi label="Экскаваторы" value={String(PLAN.excs)} formula="ЭКГ-8 ×4 · ЭКГ-10 ×3" />
        <Kpi label="КТГ / КИО" value={PLAN.ktg.toFixed(2) + ' / ' + PLAN.kio.toFixed(2)} formula="из плана" />
        <Kpi label="Суточный темп" value={nf(PLAN.volumeM3 / DAYS)} unit="м³/сут" formula={dec(PLAN.tonnageT / DAYS / 1000, 0) + ' тыс. т/сут'} />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
        <Card title="План по экскаваторам" pad={false}>
          <div className="trow" style={{ gridTemplateColumns: '100px 1fr 60px 92px 92px 72px', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-mute)', textTransform: 'uppercase' }}>
            <span>ЭКГ</span><span>объём</span><span>блоки</span><span>м³</span><span>тонн</span><span>Fe</span>
          </div>
          {EXCS.map((e) => (
            <div key={e.name} className="trow" style={{ gridTemplateColumns: '100px 1fr 60px 92px 92px 72px' }}>
              <b>{e.name}</b>
              <Bar value={e.v} max={maxV} color={ZONE_COLORS[EXCS.indexOf(e) % ZONE_COLORS.length]} />
              <span className="mono">{e.blocks}</span>
              <span className="mono">{nf(e.v)}</span>
              <span className="mono">{nf(e.t)}</span>
              <span className="mono">{dec(e.fe, 2)}%</span>
            </div>
          ))}
          <div className="trow" style={{ gridTemplateColumns: '100px 1fr 60px 92px 92px 72px', fontWeight: 600 }}>
            <span>итого</span><span /><span className="mono">{META.blocks}</span><span className="mono">{nf(PLAN.volumeM3)}</span><span className="mono">{nf(PLAN.tonnageT)}</span><span className="mono">{dec(PLAN.feAvg, 2)}%</span>
          </div>
        </Card>

        <div className="flex flex-col gap-3">
          <Card title="Зоны забоев">
            <div className="flex flex-col gap-2">
              {zs.map((z) => (
                <div key={z.zone} className="flex items-center gap-2 text-[12px]">
                  <i style={{ width: 8, height: 8, borderRadius: 2, background: z.color }} />
                  <span className="w-[92px]">{z.exc}</span>
                  <span className="mono text-[11px] w-[54px]">{z.blocks} бл.</span>
                  <span className="mono text-[11px] flex-1 text-right">{nf(z.t)} т</span>
                  <span className="mono text-[11px] w-[52px] text-right">Fe {dec(z.fe, 1)}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card title="Распределение Fe по блокам">
            <div className="flex items-end gap-2" style={{ height: 78 }}>
              {feBins.map((b) => (
                <div key={b.label} className="flex-1 flex flex-col items-center justify-end h-full">
                  <span className="mono text-[9px] text-mute">{b.count}</span>
                  <div style={{ width: '100%', height: Math.max(2, b.count / maxFe * 46), background: '#8a94a6', borderRadius: '3px 3px 0 0' }} />
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-1">
              {feBins.map((b) => <span key={b.label} className="flex-1 text-center mono text-[9px] text-mute">{b.label}</span>)}
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-3" title="Объём по горизонтам">
        <div className="grid gap-x-4 gap-y-1.5 md:grid-cols-2">
          {hs.filter((h) => h.blocks > 0).map((h) => (
            <div key={h.label} className="flex items-center gap-2 text-[12px]">
              <span className="mono w-[100px] text-[11px]">{h.label}</span>
              <div className="flex-1"><Bar value={h.v} max={maxH} color="#6f6c66" /></div>
              <span className="mono w-[68px] text-right text-[11px]">{nf(h.v)} м³</span>
              <span className="mono w-[58px] text-right text-[11px] text-mute">{h.blocks} бл.</span>
              <span className="mono w-[42px] text-right text-[11px]">Fe {dec(h.fe, 1)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function PlanPit() {
  const [day, setDay] = useState(8);
  const [mode, setMode] = useState<'fe' | 'exc'>('fe');
  const [play, setPlay] = useState(false);
  const [pick, setPick] = useState<Block | null>(null);
  useEffect(() => {
    if (!play) return;
    const t = setInterval(() => setDay((d) => (d >= DAYS ? 1 : d + 1)), 550);
    return () => clearInterval(t);
  }, [play]);
  const ds = DAY_SERIES[day - 1];
  const mined = useMemo(() => {
    let v = 0, fe = 0, blocks = 0;
    for (const b of BLOCKS) if (Math.floor(b.st) < day) { blocks++; v += b.v; fe += b.v * b.fe; }
    return { blocks, v, fe: v ? fe / v : 0, pct: v / PLAN.volumeM3 * 100 };
  }, [day]);
  return (
    <div>
      <PageHead compact eyebrow="2.2 · Планирование горных работ · карьер 3D" title="Карьер МВ_1308: выемочные блоки по суткам"
        lead="Реальная блочная модель плана карьер: 1 090 блоков 10×10×15 м, 32 контура, 6 дорог, 7 экскаваторов. Цвет — Fe в блоке или экскаватор." />
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <div className="flex" style={{ border: '1px solid #c9c4b9' }}>
          <button type="button" onClick={() => setMode('fe')} style={{ padding: '6px 12px', fontSize: 12, background: mode === 'fe' ? 'var(--color-acid)' : 'transparent', color: mode === 'fe' ? '#140800' : 'var(--ink)' }}>Fe в блоке</button>
          <button type="button" onClick={() => setMode('exc')} style={{ padding: '6px 12px', fontSize: 12, background: mode === 'exc' ? 'var(--color-acid)' : 'transparent', color: mode === 'exc' ? '#140800' : 'var(--ink)' }}>экскаватор</button>
        </div>
        <input type="range" min={1} max={DAYS} value={day} onChange={(e) => setDay(Number(e.target.value))} style={{ flex: 1, minWidth: 200 }} />
        <span className="mono text-[12px] w-[64px]">день {day}/{DAYS}</span>
        <button type="button" className="btn sm" onClick={() => setPlay((v) => !v)}>{play ? '⏸ пауза' : '▶ проиграть'}</button>
      </div>
      <div className="grid gap-3 lg:grid-cols-[1fr_280px]">
        <Pit3D day={day} mode={mode} height={540} onPick={setPick} />
        <div className="flex flex-col gap-3">
          <Card title="Сутки">
            <Kpi label="День" value={String(day)} formula={'блоков: ' + ds.blocks + ' · ' + nf(ds.t) + ' т'} />
            <div className="mt-2">
              <div className="flex justify-between text-[11px] mb-1"><span className="text-mute">объём суток</span><span className="mono">{nf(ds.v)} м³</span></div>
              <Bar value={ds.v} max={Math.max(...DAY_SERIES.map((d) => d.v))} color="#2f6fed" />
              <div className="flex justify-between text-[11px] mt-2"><span className="text-mute">Fe суток</span><span className="mono">{dec(ds.fe, 2)}%</span></div>
            </div>
          </Card>
          <Card title="Накоплено к дню">
            <Kpi label="Объём" value={dec(mined.v / 1e6, 3)} unit="млн м³" formula={dec(mined.pct, 1) + '% плана'} />
            <div className="mt-2"><Meter ratio={mined.pct / 100} width={220} /></div>
            <div className="mono text-[11px] text-mute mt-2">блоков: {mined.blocks} / {META.blocks} · Fe {dec(mined.fe, 2)}%</div>
          </Card>
          <Card title={pick ? 'Блок ' + pick.i : 'Блок'}>
            {pick ? (
              <div className="text-[12px]">
                <div className="flex justify-between py-1 border-b border-line"><span className="text-mute">координаты</span><span className="mono">X {nf(pick.x)} · Y {nf(pick.y)}</span></div>
                <div className="flex justify-between py-1 border-b border-line"><span className="text-mute">верх / низ</span><span className="mono">{pick.z0} … {pick.z1} м</span></div>
                <div className="flex justify-between py-1 border-b border-line"><span className="text-mute">объём</span><span className="mono">{nf(pick.v)} м³</span></div>
                <div className="flex justify-between py-1 border-b border-line"><span className="text-mute">Fe</span><span className="mono">{dec(pick.fe, 2)}%</span></div>
                <div className="flex justify-between py-1 border-b border-line"><span className="text-mute">экскаватор</span><span className="mono">{pick.exc}</span></div>
                <div className="flex justify-between py-1"><span className="text-mute">день / зона</span><span className="mono">{Math.floor(pick.st) + 1} · {pick.zone + 1}</span></div>
              </div>
            ) : <p className="text-[12px] text-mute">кликните по блоку на сцене — покажу параметры</p>}
          </Card>
          <Card title="Легенда">
            {mode === 'fe' ? (
              <div className="text-[11px]">
                <div style={{ height: 8, borderRadius: 4, background: 'linear-gradient(90deg, #4d7fd6, #53b56b, #e6c34a, #d0532f)' }} />
                <div className="flex justify-between mono text-[10px] text-mute mt-1"><span>30,5%</span><span>33%</span><span>35,5%</span></div>
                <p className="text-[10px] text-dim mt-2">Светлые блоки — ещё не отработаны планом.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {EXCS.map((e, i) => (
                  <div key={e.name} className="flex items-center gap-2 text-[11px]"><i style={{ width: 8, height: 8, borderRadius: 2, background: ZONE_COLORS[i % ZONE_COLORS.length] }} />{e.name}</div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

export function PlanFact() {
  const maxV = Math.max(...DAY_SERIES.map((d) => d.v));
  const feMin = Math.min(...DAY_SERIES.map((d) => d.fe));
  const feMax = Math.max(...DAY_SERIES.map((d) => d.fe));
  let cum = 0;
  const rows = DAY_SERIES.map((d) => { cum += d.v; return { ...d, cum }; });
  return (
    <div>
      <PageHead compact eyebrow="2.2 · Планирование горных работ · план по суткам" title="Расчётный график плана по суткам"
        lead="Секвенция блоков МВ_1308 по дням: объём, тоннаж и среднее Fe суток. Фактические суточные данные появятся из диспетчеризации." />
      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr] mb-3">
        <Card title="Объём по суткам, м³">
          <div className="flex items-end gap-[4px]" style={{ height: 150 }}>
            {DAY_SERIES.map((d) => (
              <div key={d.day} title={'день ' + d.day + ': ' + nf(d.v) + ' м³ · Fe ' + dec(d.fe, 2) + '%'} className="flex-1 flex flex-col justify-end" style={{ height: '100%' }}>
                <div style={{ height: Math.max(3, d.v / maxV * 100) + '%', background: d.fe < 33 ? '#c08a3a' : '#2f6fed', borderRadius: '3px 3px 0 0' }} />
              </div>
            ))}
          </div>
          <div className="flex justify-between mono text-[9px] text-mute mt-1"><span>1</span><span>7</span><span>14</span><span>21</span><span>28</span></div>
        </Card>
        <Card title="Fe по суткам, %">
          <div className="flex items-end gap-[4px]" style={{ height: 150 }}>
            {DAY_SERIES.map((d) => {
              const h = (d.fe - (feMin - 0.5)) / (feMax - feMin + 1) * 100;
              return <div key={d.day} title={'день ' + d.day + ': Fe ' + dec(d.fe, 2) + '%'} className="flex-1" style={{ height: '100%', display: 'flex', alignItems: 'flex-end' }}><div style={{ height: Math.max(3, h) + '%', width: '100%', background: '#3f6b4f', borderRadius: '3px 3px 0 0' }} /></div>;
            })}
          </div>
          <div className="flex justify-between mono text-[10px] text-mute mt-2"><span>мин {dec(feMin, 2)}%</span><span>среднее {dec(PLAN.feAvg, 2)}%</span><span>макс {dec(feMax, 2)}%</span></div>
        </Card>
      </div>
      <Card title="Сутки плана" pad={false}>
        <div className="trow" style={{ gridTemplateColumns: '56px 70px 96px 110px 80px 1fr', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-mute)', textTransform: 'uppercase' }}>
          <span>день</span><span>блоки</span><span>объём, м³</span><span>тоннаж, т</span><span>Fe, %</span><span>накоплено</span>
        </div>
        {rows.map((d) => (
          <div key={d.day} className="trow" style={{ gridTemplateColumns: '56px 70px 96px 110px 80px 1fr' }}>
            <span className="mono">{d.day}</span>
            <span className="mono">{d.blocks}</span>
            <span className="mono">{nf(d.v)}</span>
            <span className="mono">{nf(d.t)}</span>
            <span className="mono">{dec(d.fe, 2)}</span>
            <div className="flex items-center gap-2"><div className="flex-1"><Bar value={d.cum} max={PLAN.volumeM3} color="#0b0b0c" /></div><span className="mono text-[10px] w-10 text-right">{dec(d.cum / PLAN.volumeM3 * 100, 0)}%</span></div>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function PlanScenarios() {
  const [ktg, setKtg] = useState(PLAN.ktg);
  const [kio, setKio] = useState(PLAN.kio);
  const [exc, setExc] = useState(PLAN.excs);
  const [sel, setSel] = useState(2);
  const factor = (ktg / PLAN.ktg) * (kio / PLAN.kio) * (exc / PLAN.excs);
  const volume = PLAN.volumeM3 * factor;
  const days = Math.max(7, Math.round(DAYS / factor));
  const deltaRef = (volume - PLAN.refM3) / PLAN.refM3 * 100;
  return (
    <div>
      <PageHead compact eyebrow="2.2 · Планирование горных работ · сценарии" title="Сценарии: КТГ, КИО, число экскаваторов"
        lead="Что-если по месячному плану: меняем КТГ, КИО и число ЭКГ — пересчитываем объём, тоннаж, срок и сходимость с эталоном 1,623 млн м³ (К1 ≤ 1%)." />
      <div className="grid gap-3 lg:grid-cols-[340px_1fr]">
        <Card title="Параметры сценария">
          <label className="block mb-4">
            <div className="flex justify-between text-[12px] mb-1"><span>КТГ</span><span className="mono">{ktg.toFixed(2)}</span></div>
            <input type="range" min={0.65} max={1} step={0.01} value={ktg} onChange={(e) => setKtg(Number(e.target.value))} className="w-full" />
          </label>
          <label className="block mb-4">
            <div className="flex justify-between text-[12px] mb-1"><span>КИО</span><span className="mono">{kio.toFixed(2)}</span></div>
            <input type="range" min={0.5} max={0.95} step={0.01} value={kio} onChange={(e) => setKio(Number(e.target.value))} className="w-full" />
          </label>
          <label className="block mb-4">
            <div className="flex justify-between text-[12px] mb-1"><span>Экскаваторов ЭКГ</span><span className="mono">{exc}</span></div>
            <input type="range" min={4} max={12} step={1} value={exc} onChange={(e) => setExc(Number(e.target.value))} className="w-full" />
          </label>
          <button type="button" className="btn ghost sm" onClick={() => { setKtg(PLAN.ktg); setKio(PLAN.kio); setExc(PLAN.excs); setSel(2); }}>сбросить</button>
          <p className="text-[10px] text-dim mt-3">База: 7 ЭКГ · КТГ {PLAN.ktg.toFixed(2)} · КИО {PLAN.kio.toFixed(2)} · 28 суток · {nf(PLAN.volumeM3)} м³. Расчёт линейный: объём ∝ КТГ × КИО × число ЭКГ.</p>
        </Card>
        <div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-3 mb-3">
            <Kpi label="Объём" value={dec(volume / 1e6, 3)} unit="млн м³" formula={'тоннаж ' + dec(volume * META.rho / 1e6, 2) + ' млн т'} tone="acid" />
            <Kpi label="К эталону 1,623" value={(deltaRef >= 0 ? '+' : '') + dec(deltaRef, 1)} unit="%" formula="К1: цель ≤ 1%" tone={Math.abs(deltaRef) <= 1 ? 'ok' : Math.abs(deltaRef) <= 5 ? 'warn' : 'alarm'} />
            <Kpi label="Срок отработки" value={String(days)} unit="сут" formula={days > 28 ? 'вышли за месяц' : 'укладываемся в месяц'} />
            <Kpi label="Fe среднее" value={dec(PLAN.feAvg, 2)} unit="%" formula="не меняется в линейной модели" />
          </div>
          <Card title="Сравнение с базой и эталоном">
            <div className="grid gap-2 text-[12px]">
              {[
                { name: 'Эталон К1', v: PLAN.refM3, c: '#8a8175' },
                { name: 'База МВ_1308', v: PLAN.volumeM3, c: '#2f6fed' },
                { name: 'Сценарий', v: volume, c: '#ff5a1f' },
              ].map((x) => (
                <div key={x.name} className="flex items-center gap-3">
                  <span className="w-[110px]">{x.name}</span>
                  <div className="flex-1"><Bar value={x.v} max={Math.max(PLAN.refM3, volume, PLAN.volumeM3) * 1.05} color={x.c} /></div>
                  <span className="mono w-[104px] text-right">{dec(x.v / 1e6, 3)} млн м³</span>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <div className="text-[10px] text-dim mb-1">Чувствительность объёма к числу ЭКГ (при текущих КТГ/КИО)</div>
              <div className="flex items-end gap-1" style={{ height: 80 }}>
                {Array.from({ length: 9 }, (_, i) => 4 + i).map((n, i) => {
                  const f = (ktg / PLAN.ktg) * (kio / PLAN.kio) * (n / PLAN.excs);
                  const v = PLAN.volumeM3 * f;
                  return (
                    <button key={n} type="button" onClick={() => setSel(i)} title={n + ' ЭКГ: ' + dec(v / 1e6, 3) + ' млн м³'} className="flex-1 flex flex-col justify-end" style={{ height: '100%' }}>
                      <div style={{ height: Math.max(3, v / (PLAN.volumeM3 * 2.4) * 100) + '%', background: n === exc ? '#ff5a1f' : sel === i ? '#b8410c' : '#c9c4b9', borderRadius: '3px 3px 0 0' }} />
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-between mono text-[9px] text-mute"><span>4</span><span>8</span><span>12 ЭКГ</span></div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function PlanBlend() {
  const res = useMemo(() => blendFe(), []);
  const minFe = Math.min(res.lo, ...res.days.map((d) => Math.min(d.before, d.after)));
  const maxFe = Math.max(res.hi, ...res.days.map((d) => Math.max(d.before, d.after)));
  const W = 860, H = 190, padL = 40, padR = 12, padT = 12, padB = 22;
  const x = (i: number) => padL + (i / Math.max(1, res.days.length - 1)) * (W - padL - padR);
  const y = (fe: number) => padT + (1 - (fe - minFe) / Math.max(0.01, maxFe - minFe)) * (H - padT - padB);
  const line = (key: 'before' | 'after') => res.days.map((d, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d[key]).toFixed(1)).join(' ');
  const yLo = y(res.lo), yHi = y(res.hi);
  return (
    <div>
      <PageHead compact eyebrow="2.2 · Планирование горных работ · шихтовка Fe" title="Шихтовка по Fe: выравнивание суток в коридор"
        lead="Подбор перестановок блоков между сутками (групповые свопы) для входа Fe полных суток в коридор среднего ±0,5 п.п. Расчёт на реальных блоках МВ_1308; хвост месяца — неполные сутки, не шихтуется." />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-x-5 gap-y-3 mb-3">
        <Kpi label="Цель Fe" value={dec(res.target, 2)} unit="%" formula={'коридор ' + dec(res.lo, 2) + '–' + dec(res.hi, 2) + '%'} />
        <Kpi label="Полных суток вне коридора" value={String(res.outsideBefore)} formula={'из ' + res.fullDays + ' · после шихтовки: ' + res.outsideAfter} tone={res.outsideAfter === 0 ? 'ok' : 'warn'} />
        <Kpi label="Перестановок пар" value={String(res.swaps)} formula="блок ↔ блок между сутками" />
        <Kpi label="Объём суток" value="±" unit={dec(res.vMaxDeltaPct, 2) + '%'} formula="макс. сдвиг суточного объёма" />
        <Kpi label="Fe полных суток" value={dec(Math.min(...res.days.filter((d) => d.vBefore >= 50000).map((d) => d.after)), 2) + '–' + dec(Math.max(...res.days.filter((d) => d.vBefore >= 50000).map((d) => d.after)), 2)} unit="%" formula="размах после шихтовки" tone="acid" />
      </div>
      <Card title="Суточное Fe: план — серым, после шихтовки — оранжевым" extra={<span className="mono text-[10px] text-dim">полоса — коридор</span>}>
        <svg viewBox={'0 0 ' + W + ' ' + H} width="100%" style={{ display: 'block' }}>
          <rect x={padL} y={yHi} width={W - padL - padR} height={Math.max(1, yLo - yHi)} fill="rgba(63,107,79,0.12)" />
          <line x1={padL} x2={W - padR} y1={y(res.target)} y2={y(res.target)} stroke="#3f6b4f" strokeDasharray="4 3" strokeWidth={1} />
          <text x={4} y={yHi + 4} fontSize={9} fill="#6f6c66" className="mono">{dec(res.hi, 2)}</text>
          <text x={4} y={yLo + 4} fontSize={9} fill="#6f6c66" className="mono">{dec(res.lo, 2)}</text>
          <path d={line('before')} fill="none" stroke="#9a958a" strokeWidth={1.4} />
          <path d={line('after')} fill="none" stroke="#ff5a1f" strokeWidth={1.8} />
          {res.days.map((d, i) => (
            <g key={d.day}>
              {((d.before < res.lo) || (d.before > res.hi)) && <circle cx={x(i)} cy={y(d.before)} r={3} fill="#b3261c" />}
              {i % 2 === 0 && <text x={x(i)} y={H - 6} fontSize={8.5} textAnchor="middle" fill="#8d8a83" className="mono">{d.day}</text>}
            </g>
          ))}
        </svg>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mono text-[10px] text-mute mt-1">
          <span><i style={{ display: 'inline-block', width: 10, height: 6, background: 'rgba(63,107,79,0.35)', marginRight: 4 }} />коридор {dec(res.lo, 2)}–{dec(res.hi, 2)}%</span>
          <span><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: '#9a958a', marginRight: 4 }} />план</span>
          <span><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: '#ff5a1f', marginRight: 4 }} />после шихтовки</span>
          <span><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: '#b3261c', marginRight: 4 }} />вне коридора в плане</span>
        </div>
      </Card>
      <Card className="mt-3" title="Сутки: до и после">
        <div className="grid gap-x-5 gap-y-1 md:grid-cols-2 xl:grid-cols-3">
          {res.days.map((d) => {
            const outB = d.before < res.lo || d.before > res.hi;
            const outA = d.after < res.lo || d.after > res.hi;
            return (
              <div key={d.day} className="flex items-center gap-2 text-[12px]">
                <span className="mono w-6 text-mute">{d.day}</span>
                <span className="mono w-[64px]">{dec(d.before, 2)}%</span>
                <span className={outB ? 'text-[10px] px-1.5 rounded' : 'text-[10px] px-1.5 rounded'} style={{ background: outB ? 'rgba(179,38,28,.12)' : 'transparent', color: outB ? '#b3261c' : 'var(--color-mute)' }}>{outB ? 'вне' : 'норма'}</span>
                <span className="text-mute">→</span>
                <span className="mono w-[64px]">{dec(d.after, 2)}%</span>
                <span className="text-[10px] px-1.5 rounded" style={{ background: outA ? 'rgba(179,38,28,.12)' : 'rgba(63,107,79,.12)', color: outA ? '#b3261c' : '#3f6b4f' }}>{outA ? 'вне' : 'норма'}</span>
                {d.swaps > 0 && <span className="mono text-[10px] text-mute">свопов {d.swaps}</span>}
              </div>
            );
          })}
        </div>
      </Card>
      <p className="text-[10px] text-dim mt-2">Алгоритм: жадные парные свопы блоков между сутками (богатый блок ↔ бедный) с уменьшением суммы квадратов отклонений суточного Fe от среднего. Объём суток при этом меняется незначительно (см. ±).</p>
    </div>
  );
}

