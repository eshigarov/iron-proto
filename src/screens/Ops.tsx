import { useMemo, useState } from 'react';
import { Card, Kpi } from '../components/ui';
import { PageHead } from '../components/Layout';
import { BLOCKS, CHAIN, DAYS, EXCS, FLEETS, PLAN, ZONE_COLORS } from '../data/ore';
import { nf, dec } from '../lib/metrics';

export function OpsDispatch() {
  const [day, setDay] = useState(9);
  const [shift, setShift] = useState<0 | 1 | 2>(0);
  const d = day - 1;
  const todays = useMemo(() => {
    const all = BLOCKS.filter((b) => Math.floor(b.st) === d);
    if (shift === 0) return all;
    const byExc = new Map<string, typeof all>();
    for (const b of all) { if (!byExc.has(b.exc)) byExc.set(b.exc, []); byExc.get(b.exc)!.push(b); }
    const out: typeof all = [];
    for (const arr of byExc.values()) {
      arr.sort((a, b) => a.seq - b.seq);
      const half = Math.ceil(arr.length / 2);
      out.push(...(shift === 1 ? arr.slice(0, half) : arr.slice(half)));
    }
    return out;
  }, [d, shift]);
  const byExc = useMemo(() => {
    const m = new Map<string, { blocks: number; v: number; fe: number }>();
    for (const b of todays) {
      if (!m.has(b.exc)) m.set(b.exc, { blocks: 0, v: 0, fe: 0 });
      const x = m.get(b.exc)!;
      x.blocks++; x.v += b.v; x.fe += b.v * b.fe;
    }
    return EXCS.map((e) => ({ name: e.name, ...(m.get(e.name) ?? { blocks: 0, v: 0, fe: 0 }) }));
  }, [todays]);
  const vDay = todays.reduce((s, b) => s + b.v, 0);
  const feDay = vDay ? todays.reduce((s, b) => s + b.v * b.fe, 0) / vDay : 0;
  return (
    <div>
      <PageHead compact eyebrow="2.3 · Оперативное управление · смена и диспетчер" title="Суточное и сменное задание по экскаваторам"
        lead="Секвенция плана МВ_1308 по суткам и сменам: какие блоки и с какой нагрузкой отрабатывает каждый ЭКГ. Смена разделена по порядку заходок (1-я — первая половина блоков ЭКГ, 2-я — вторая)." />
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="text-[12px] text-mute">сутки</span>
        <input type="range" min={1} max={DAYS} value={day} onChange={(e) => setDay(Number(e.target.value))} style={{ flex: 1, minWidth: 160, maxWidth: 460 }} />
        <span className="mono text-[12px] mr-2">день {day} / {DAYS}</span>
        <div className="flex" style={{ border: '1px solid #c9c4b9' }}>
          {([[0, 'сутки'], [1, 'смена 1'], [2, 'смена 2']] as const).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setShift(k)} style={{ padding: '5px 10px', fontSize: 11, background: shift === k ? 'var(--color-acid)' : 'transparent', color: shift === k ? '#140800' : 'var(--ink)' }}>{l}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-3 mb-3">
        <Kpi label="Блоков" value={String(todays.length)} formula={'план месяца: ' + PLAN.blocks} />
        <Kpi label="Объём" value={nf(vDay)} unit="м³" formula={nf(vDay * 3.2) + ' т'} tone="acid" />
        <Kpi label="Fe" value={dec(feDay, 2)} unit="%" formula="средневзвешенное по блокам" />
        <Kpi label="Экскаваторов задействовано" value={String(byExc.filter((x) => x.blocks > 0).length)} formula={'всего в плане: ' + EXCS.length} />
      </div>
      <div className="grid gap-3 lg:grid-cols-[1.1fr_1fr]">
        <Card title="Задание по ЭКГ" pad={false}>
          <div className="trow" style={{ gridTemplateColumns: '100px 70px 100px 78px 100px', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-mute)', textTransform: 'uppercase' }}>
            <span>ЭКГ</span><span>блоки</span><span>объём, м³</span><span>Fe</span><span>доля плана ЭКГ</span>
          </div>
          {byExc.map((x, i) => {
            const planExc = EXCS.find((e) => e.name === x.name)!;
            const share = planExc.v ? x.v / planExc.v * 100 : 0;
            return (
              <div key={x.name} className="trow" style={{ gridTemplateColumns: '100px 70px 100px 78px 100px' }}>
                <b><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: ZONE_COLORS[i % ZONE_COLORS.length], marginRight: 6 }} />{x.name}</b>
                <span className="mono">{x.blocks}</span>
                <span className="mono">{nf(x.v)}</span>
                <span className="mono">{x.v ? dec(x.fe / x.v, 2) + '%' : '—'}</span>
                <span className="mono text-mute">{dec(share, 1)}%</span>
              </div>
            );
          })}
        </Card>
        <Card title="Блоки" pad={false}>
          <div style={{ maxHeight: 420, overflowY: 'auto' }}>
            <div className="trow" style={{ gridTemplateColumns: '86px 44px 1fr 70px 64px', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-mute)', textTransform: 'uppercase', position: 'sticky', top: 0, background: '#fff' }}>
              <span>ЭКГ</span><span>блок</span><span>координаты</span><span>объём</span><span>Fe</span>
            </div>
            {todays.slice().sort((a, b) => a.exc.localeCompare(b.exc) || a.seq - b.seq).map((b) => (
              <div key={b.i} className="trow" style={{ gridTemplateColumns: '86px 44px 1fr 70px 64px', padding: '7px 16px' }}>
                <span className="text-[12px]">{b.exc}</span>
                <span className="mono text-[11px]">#{b.i}</span>
                <span className="mono text-[11px] text-mute">{nf(b.x)} · {nf(b.y)}</span>
                <span className="mono text-[11px]">{nf(b.v)}</span>
                <span className="mono text-[11px]">{dec(b.fe, 2)}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function OpsFlow() {
  const maxChain = Math.max(...CHAIN.map((c) => c.fact));
  const rows = [
    ['фонд', 'fund'], ['отработано', 'worked'], ['ожидания', 'waiting'], ['технологические', 'tech'], ['плановые ремонты и ТО', 'ppr'], ['не размечено', 'unalloc'], ['внеплановые отказы', 'failures'],
  ] as const;
  const total = FLEETS.reduce((s, f) => s + f.fund, 0);
  return (
    <div>
      <PageHead compact eyebrow="2.3 · Оперативное управление · цепочка и баланс" title="Цепочка переделов и баланс мощностей"
        lead="Реальные данные карьера: факт по 7 переделам (млн т) и структура времени парка по трём группам машин — «Баланс мощностей» v75." />
      <Card className="mb-3" title="Факт по переделам · млн т" extra={<span className="mono text-[10px] text-dim">окна наблюдения разные · прямые дельты не считаем</span>}>
        <div className="grid gap-3 md:grid-cols-2">
          {CHAIN.map((c, i) => (
            <div key={c.id} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between">
                <b className="text-[13px]">{i + 1}. {c.name}</b>
                <span className="mono text-[12px]">{dec(c.fact, 3)} млн т <span className="text-mute">· {c.window}</span></span>
              </div>
              <div style={{ height: 10, background: '#eceae5', borderRadius: 4, overflow: 'hidden' }}>
                <i style={{ display: 'block', height: '100%', width: (c.fact / maxChain * 100) + '%', background: i < 2 ? '#2f6fed' : i < 4 ? '#18a999' : '#ff5a1f', borderRadius: 4 }} />
              </div>
              <div className="text-[11px] text-mute">{c.note}</div>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Баланс времени парка · часы по группам" pad={false}>
        <div style={{ overflowX: 'auto' }}>
          <div className="trow" style={{ gridTemplateColumns: '190px repeat(3, 1fr)', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-mute)', textTransform: 'uppercase' }}>
            <span>категория</span>
            {FLEETS.map((f) => <span key={f.id} className="text-right">{f.name} · {f.machines} маш.</span>)}
          </div>
          {rows.map(([label, key]) => (
            <div key={key} className="trow" style={{ gridTemplateColumns: '190px repeat(3, 1fr)' }}>
              <span>{label}</span>
              {FLEETS.map((f) => {
                const v = f[key] as number;
                return <span key={f.id} className="mono text-right">{nf(v)} ч <span className="text-mute text-[11px]">· {dec(v / f.fund * 100, 1)}%</span></span>;
              })}
            </div>
          ))}
          <div className="trow" style={{ gridTemplateColumns: '190px repeat(3, 1fr)', fontWeight: 600 }}>
            <span>баланс</span>
            {FLEETS.map((f) => {
              const s = f.worked + f.waiting + f.tech + f.ppr + f.unalloc + f.failures;
              return <span key={f.id} className="mono text-right">{nf(s)} / {nf(f.fund)} ч</span>;
            })}
          </div>
        </div>
      </Card>
      <p className="text-[10px] text-dim mt-2">Итого фонд парка — {nf(total)} ч по {FLEETS.reduce((s, f) => s + f.machines, 0)} машинам. Источник: Баланс мощностей v75 (факт по переделам, 2024–2026).</p>
    </div>
  );
}

export function OpsLosses() {
  const tot = FLEET_LOSSES();
  const maxL = Math.max(...tot.map((x) => x.hours));
  const chainBars = CHAIN.map((c) => ({ ...c }));
  const maxCh = Math.max(...chainBars.map((c) => c.fact));
  return (
    <div>
      <PageHead compact eyebrow="2.3 · Оперативное управление · узкие места и потери" title="Где теряем время и где узкое место цепочки"
        lead="Потери времени парка — из баланса мощностей v75 (238 512 ч фонда, 19 машин). Узкое место цепочки — по сужению факта переделов." />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-x-5 gap-y-3 mb-3">
        {tot.slice(0, 4).map((x) => (
          <Kpi key={x.key} label={x.label} value={nf(x.hours)} unit="ч" formula={dec(x.pct, 1) + '% фонда'} tone={x.key === 'failures' ? 'warn' : 'none'} />
        ))}
        <Kpi label="потери всего" value={nf(tot.reduce((s, x) => s + x.hours, 0))} unit="ч" formula={dec(tot.reduce((s, x) => s + x.hours, 0) / FLEETS.reduce((s, f) => s + f.fund, 0) * 100, 1) + '% фонда'} tone="acid" />
      </div>
      <div className="grid gap-3 lg:grid-cols-[1.15fr_1fr]">
        <Card title="Потери времени парка · категории (Парето)">
          <div className="flex flex-col gap-3">
            {tot.map((x) => (
              <div key={x.key}>
                <div className="flex justify-between text-[12px] mb-1"><span><b>{x.label}</b><span className="text-mute"> · {x.note}</span></span><span className="mono">{nf(x.hours)} ч · {dec(x.pct, 1)}%</span></div>
                <div style={{ height: 9, background: '#eceae5', borderRadius: 4, overflow: 'hidden' }}><i style={{ display: 'block', height: '100%', width: (x.hours / maxL * 100) + '%', background: x.color, borderRadius: 4 }} /></div>
                <div className="flex justify-between mono text-[10px] text-mute mt-0.5">
                  {FLEETS.map((f) => <span key={f.id}>{f.name}: {nf((f as any)[x.key])}</span>)}
                </div>
              </div>
            ))}
          </div>
        </Card>
        <div className="flex flex-col gap-3">
          <Card title="Узкое место цепочки · факт 7 переделов">
            <div className="flex flex-col gap-2">
              {chainBars.map((c) => (
                <div key={c.id} className="flex items-center gap-2 text-[12px]">
                  <span className="w-[44px]"><b>{c.name}</b></span>
                  <div className="flex-1" style={{ height: 8, background: '#eceae5', borderRadius: 4, overflow: 'hidden' }}>
                    <i style={{ display: 'block', height: '100%', width: (c.fact / maxCh * 100) + '%', background: c.fact < 80 ? '#b3261c' : '#3f6b4f', borderRadius: 4 }} />
                  </div>
                  <span className="mono w-[74px] text-right">{dec(c.fact, 1)} млн т</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] mt-3 leading-relaxed">
              Сужение: вывоз АС 92,3 → ЖД 83,7 → ККД 72,9 → КСМД 73,1 → МШЦУ 73,0 млн т. Узкое место — контур дробления/измельчения: ККД–КСМД–МШЦУ держат ~73 млн т против 92,3 млн т вывоза (разрыв ≈20,9%). Окна наблюдения разные — цифра ориентир, не прямая дельта.
            </p>
          </Card>
          <Card title="Что предлагать">
            <ul className="text-[12px] leading-relaxed list-disc pl-4">
              <li>Ожидания смежников (46,8 тыс. ч, 19,6%) — главный резерв: согласование окон подачи под погрузку, диспетчерский контроль очередей.</li>
              <li>«Не размечено» (34,4 тыс. ч, 14,4%) — закрыть учёт причин: без этого потери не управляются.</li>
              <li>Плановые ремонты (14,8 тыс. ч, 6,2%) — переносить окна ППР под суточный план шихтовки.</li>
              <li>Внеплановые отказы (5,3 тыс. ч, 2,2%) — предиктивный контур ТОиР и остаточный ресурс.</li>
              <li>Узкое место ККД/КСМД/МШЦУ — проверить коридор Fe и режим грохотов/мельниц; в плане месяца держать шихтовку под приём фабрики.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function FLEET_LOSSES() {
  const sum = (k: 'waiting' | 'tech' | 'ppr' | 'unalloc' | 'failures') => FLEETS.reduce((s, f) => s + f[k], 0);
  const fund = FLEETS.reduce((s, f) => s + f.fund, 0);
  const list = [
    { key: 'waiting', label: 'Ожидания смежников', note: 'нет фронта / нет подачи', hours: sum('waiting'), color: '#d97a2b' },
    { key: 'unalloc', label: 'Не размечено', note: 'причина не указана', hours: sum('unalloc'), color: '#b9b4a8' },
    { key: 'tech', label: 'Технологические / регламентные', note: 'взрывы, перегоны, регламент', hours: sum('tech'), color: '#e0a72d' },
    { key: 'ppr', label: 'Плановые ремонты и ТО', note: 'окна ППР', hours: sum('ppr'), color: '#2f6fed' },
    { key: 'failures', label: 'Внеплановые отказы', note: 'отказы оборудования', hours: sum('failures'), color: '#b3261c' },
  ] as const;
  return list.map((x) => ({ ...x, pct: x.hours / fund * 100 })).sort((a, b) => b.hours - a.hours);
}
