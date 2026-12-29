import { Card, Chip, Kpi, Meter, Field } from '../components/ui';
import { PageHead } from '../components/Layout';
import { ASSETS, FLEETS, FLEET_TOTAL, PPR_ORDERS, PLAN } from '../data/ore';
import { nf, dec } from '../lib/metrics';

const pct = (v: number, fund: number) => (v / fund * 100);
const CATS = [
  { key: 'worked', label: 'отработано', color: '#3f6b4f' },
  { key: 'ppr', label: 'плановые ремонты и ТО', color: '#2f6fed' },
  { key: 'failures', label: 'внеплановые отказы', color: '#b3261c' },
  { key: 'tech', label: 'технологические / регламентные', color: '#e0a72d' },
  { key: 'waiting', label: 'ожидания (смежники)', color: '#d97a2b' },
  { key: 'unalloc', label: 'не размечено', color: '#b9b4a8' },
] as const;

export function ToirOverview({ onGo }: { onGo: (t: 'risks' | 'fleet' | 'ppr') => void }) {
  const risky = ASSETS.slice().sort((a, b) => b.risk - a.risk).slice(0, 4);
  return (
    <div>
      <PageHead compact eyebrow="2.1 · Предиктивный ТОиР · обзор парка" title="Парк горной техники: фонд, простои, риски"
        lead="Структура времени по трём группам машин — из «Баланса мощностей» v75 (реальные данные карьер, 2026). Индивидуальные риски и наряды — демо-слой." />
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-x-5 gap-y-3 mb-3">
        <Kpi label="Фонд парка" value={nf(FLEET_TOTAL.fund)} unit="ч" formula={FLEET_TOTAL.machines + ' машин · 3 группы'} />
        <Kpi label="Отработано" value={dec(pct(FLEET_TOTAL.worked, FLEET_TOTAL.fund), 1)} unit="%" formula={nf(FLEET_TOTAL.worked) + ' ч'} tone="ok" />
        <Kpi label="Плановые ремонты" value={dec(pct(FLEET_TOTAL.ppr, FLEET_TOTAL.fund), 1)} unit="%" formula={nf(FLEET_TOTAL.ppr) + ' ч'} />
        <Kpi label="Внеплановые отказы" value={dec(pct(FLEET_TOTAL.failures, FLEET_TOTAL.fund), 1)} unit="%" formula={nf(FLEET_TOTAL.failures) + ' ч'} tone="warn" />
        <Kpi label="Ожидания" value={dec(pct(FLEET_TOTAL.waiting, FLEET_TOTAL.fund), 1)} unit="%" formula={nf(FLEET_TOTAL.waiting) + ' ч'} />
        <Kpi label="Не размечено" value={dec(pct(FLEET_TOTAL.unalloc, FLEET_TOTAL.fund), 1)} unit="%" formula={nf(FLEET_TOTAL.unalloc) + ' ч'} />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <Card title="Баланс времени по группам · Баланс мощностей v75" extra={<span className="mono text-[10px] text-dim">часы · 2026</span>}>
          <div className="flex flex-col gap-5">
            {FLEETS.map((f) => (
              <div key={f.id}>
                <div className="flex items-baseline justify-between mb-1">
                  <b className="text-[13px]">{f.name} <span className="text-mute font-normal">· {f.machines} маш.</span></b>
                  <span className="mono text-[11px] text-mute">фонд {nf(f.fund)} ч · отработано {dec(pct(f.worked, f.fund), 1)}% · отказы {dec(pct(f.failures, f.fund), 1)}%</span>
                </div>
                <div className="flex h-[16px] w-full overflow-hidden rounded-[4px] border border-line">
                  {CATS.map((c) => {
                    const val = (f as any)[c.key] as number;
                    return <div key={c.key} title={c.label + ': ' + nf(val) + ' ч (' + dec(pct(val, f.fund), 1) + '%)'} style={{ width: pct(val, f.fund) + '%', background: c.color }} />;
                  })}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 mono text-[10px] text-mute">
                  {CATS.map((c) => (
                    <span key={c.key}><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: c.color, marginRight: 4 }} />{c.label} — {nf((f as any)[c.key])}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-col gap-3">
          <Card title="Риски по машинам · демо" extra={<button className="btn ghost sm" onClick={() => onGo('risks')}>все риски →</button>}>
            <div className="flex flex-col gap-2.5">
              {risky.map((a) => (
                <div key={a.id} className="flex items-center gap-2.5">
                  <span className="w-[86px] text-[12px] font-medium">{a.name}</span>
                  <Meter ratio={a.risk / 100} status={a.status} width={110} />
                  <span className="mono text-[11px] w-9 text-right">{a.risk}%</span>
                  <Chip status={a.status} />
                </div>
              ))}
            </div>
            <p className="text-[10px] text-dim mt-3">Риск и статус — демо-модель на наработке из плана МВ_1308; отказы по группам — факт v75.</p>
          </Card>
          <Card title="Наряды и ППР">
            <Field label="открытых ППР (демо)">{PPR_ORDERS.length}</Field>
            <Field label="просрочено">0</Field>
            <Field label="ближайший ППР">{ASSETS.slice().sort((a, b) => a.nextPpr.localeCompare(b.nextPpr))[0]?.nextPpr} · {ASSETS.slice().sort((a, b) => a.nextPpr.localeCompare(b.nextPpr))[0]?.name}</Field>
            <div className="mt-3"><button className="btn ghost sm" onClick={() => onGo('ppr')}>перейти к ППР →</button></div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function ToirFleet({ onOpen }: { onOpen?: (name: string) => void }) {
  const cols = 'minmax(110px,1.1fr) minmax(90px,1fr) 80px 90px 90px 90px 120px 90px 100px';
  return (
    <div>
      <PageHead compact eyebrow="2.1 · Предиктивный ТОиР · оборудование" title="Экскаваторы ЭКГ: наработка и состояние"
        lead="Часы, блоки и Fe — из месячного плана МВ_1308; здоровье, риск и ППР — демо-слой." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-3 mb-3">
        <Kpi label="Экскаваторов в плане" value={String(ASSETS.length)} formula="ЭКГ-8 ×4 · ЭКГ-10 ×3" />
        <Kpi label="Блоков" value={nf(PLAN.blocks)} formula="выемочные блоки МВ_1308" />
        <Kpi label="Часы по плану" value={nf(ASSETS.reduce((s, a) => s + a.hours, 0))} unit="ч" formula="суммарно по ЭКГ" />
        <Kpi label="В зоне риска" value={String(ASSETS.filter((a) => a.status !== 'ok').length)} formula="демо-оценка" tone="warn" />
      </div>
      <Card title="Парк ЭКГ" pad={false}>
        <div className="trow" style={{ gridTemplateColumns: cols, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-mute)', textTransform: 'uppercase' }}>
          <span>машина</span><span>группа</span><span>ковш</span><span>часы</span><span>блоки</span><span>объём, м³</span><span>здоровье</span><span>риск</span><span>статус</span>
        </div>
        {ASSETS.map((a) => (
          <button key={a.id} className="trow click w-full text-left" style={{ gridTemplateColumns: cols }} onClick={() => onOpen?.(a.name)}>
            <b>{a.name}</b>
            <span className="text-mute text-[12px]">{a.fleet}</span>
            <span className="mono">{a.q} м³</span>
            <span className="mono">{nf(a.hours)}</span>
            <span className="mono">{a.blocks}</span>
            <span className="mono">{nf(a.v)}</span>
            <span className="flex items-center gap-2"><Meter ratio={a.health / 100} status={a.status} width={64} /><span className="mono text-[11px]">{a.health}</span></span>
            <span className="mono">{a.risk}%</span>
            <span><Chip status={a.status} /></span>
          </button>
        ))}
      </Card>
    </div>
  );
}

export function ToirRisks() {
  const list = ASSETS.slice().sort((a, b) => b.risk - a.risk);
  return (
    <div>
      <PageHead compact eyebrow="2.1 · Предиктивный ТОиР · риски и прогноз" title="Прогноз отказов на 30 дней"
        lead="Демо-модель для каркаса: риск = f(наработка, вибрация, температура масла, износ ковша). Фактические отказы по группам — из баланса мощностей v75." />
      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Рейтинг риска" pad={false}>
          {list.map((a) => (
            <div key={a.id} className="trow" style={{ gridTemplateColumns: '110px 1fr 58px 120px 86px' }}>
              <b>{a.name}</b>
              <div>
                <Meter ratio={a.risk / 100} status={a.status} width="100%" />
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1 mono text-[10px] text-mute">
                  {a.factors.map((f) => <span key={f.name}>{f.name} {f.val}%</span>)}
                </div>
              </div>
              <span className="mono text-right">{a.risk}%</span>
              <span className="text-[11px] text-mute">{a.factors.slice().sort((x, y) => y.val - x.val)[0].name} — ведущий фактор</span>
              <Chip status={a.status} />
            </div>
          ))}
        </Card>
        <div className="flex flex-col gap-3">
          <Card title="Отказы по группам · факт v75">
            {FLEETS.map((f) => (
              <div key={f.id} className="mb-3 last:mb-0">
                <div className="flex justify-between text-[12px]"><span><b>{f.name}</b> · {f.machines} маш.</span><span className="mono">{nf(f.failures)} ч · {dec(pct(f.failures, f.fund), 2)}%</span></div>
                <Meter ratio={pct(f.failures, f.fund) / 5} status={f.failures / f.fund > 0.025 ? 'alarm' : 'ok'} width="100%" />
              </div>
            ))}
            <p className="text-[10px] text-dim mt-2">Шкала полосы: 0–5% фонда. Добыча — 3591 ч отказов, Вскрыша — 929 ч, Перегрузки — 828 ч.</p>
          </Card>
          <Card title="Что дальше">
            <ul className="text-[12px] leading-relaxed list-disc pl-4">
              <li>Подключить телеметрию ЭКГ (токи приводов, вибрация, температуры) — тогда риск станет расчётным.</li>
              <li>Связать отказы с нарядами ТОиР и остатками ЗИП.</li>
              <li>Добавить остаточный ресурс узлов и окно ППР.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function ToirPpr() {
  const days = Array.from({ length: PLAN.days }, (_, i) => i + 1);
  return (
    <div>
      <PageHead compact eyebrow="2.1 · Предиктивный ТОиР · ППР и наряды" title="График ППР на месяц · демо"
        lead="Каркас календаря: по каждой машине — плановый ППР и тип обслуживания. Нормативы и факт из баланса мощностей v75 (план 14 755 ч, отказы 5 348 ч)." />
      <Card title="Календарь ППР · август" extra={<span className="mono text-[10px] text-dim">демо</span>} pad={false}>
        <div style={{ overflowX: 'auto' }}>
          <div style={{ minWidth: 940 }}>
            <div className="trow" style={{ gridTemplateColumns: '110px repeat(' + PLAN.days + ', 1fr)', padding: '8px 16px', fontSize: 10 }}>
              <span className="mono text-mute">машина</span>
              {days.map((d) => <span key={d} className="mono text-center text-mute">{d}</span>)}
            </div>
            {PPR_ORDERS.map((o) => {
              const day = Number(o.date.split(' ')[1]);
              return (
                <div key={o.id} className="trow" style={{ gridTemplateColumns: '110px repeat(' + PLAN.days + ', 1fr)', padding: '3px 16px' }}>
                  <b className="text-[12px]">{o.asset}</b>
                  {days.map((d) => (
                    <div key={d} className="h-[20px] flex items-center justify-center">
                      {d === day && <span title={o.type + ' · ' + o.hours + ' ч'} style={{ width: 14, height: 14, borderRadius: 4, background: o.status === 'alarm' ? 'var(--alarm)' : o.status === 'warn' ? 'var(--warn)' : '#2f6fed', display: 'inline-block' }} />}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
      <div className="grid gap-3 mt-3 lg:grid-cols-2">
        <Card title="Наряды" pad={false}>
          {PPR_ORDERS.map((o) => (
            <div key={o.id} className="trow" style={{ gridTemplateColumns: '86px 110px 1fr 70px 70px 90px' }}>
              <span className="mono text-[11px]">{o.id}</span>
              <b>{o.asset}</b>
              <span className="text-[12px]">{o.type}</span>
              <span className="mono text-[12px]">{o.date}</span>
              <span className="mono text-[12px]">{o.hours} ч</span>
              <Chip status={o.status} />
            </div>
          ))}
        </Card>
        <Card title="Сводка">
          <Field label="фонд парка">{nf(FLEET_TOTAL.fund)} ч</Field>
          <Field label="плановые ремонты и ТО">{nf(FLEET_TOTAL.ppr)} ч · {dec(pct(FLEET_TOTAL.ppr, FLEET_TOTAL.fund), 1)}%</Field>
          <Field label="внеплановые отказы">{nf(FLEET_TOTAL.failures)} ч · {dec(pct(FLEET_TOTAL.failures, FLEET_TOTAL.fund), 1)}%</Field>
          <Field label="нарядов в плане (демо)">{PPR_ORDERS.length}</Field>
        </Card>
      </div>
    </div>
  );
}
