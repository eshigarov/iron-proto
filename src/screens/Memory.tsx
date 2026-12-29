import { useMemo, useState } from 'react';
import mem from '../data/memory.json';
import { Card, Kpi } from '../components/ui';
import { PageHead } from '../components/Layout';

type Rec = { id: string; label: string; kind: string; scope: string; topic: string; at: string; note: string; src: string; cls?: string; links: string[] };
const D = mem as unknown as { meta: { start: string; end: string; total: number; sem: number; epi: number }; nodes: Rec[] };

const TOPICS: { id: string; label: string; color: string }[] = [
  { id: 'plan', label: 'План и диспетчеризация', color: '#f2a93b' },
  { id: 'ogr', label: 'Горные работы', color: '#5b9dff' },
  { id: 'geo', label: 'Геология и блоки', color: '#a78bfa' },
  { id: 'quality', label: 'Качество', color: '#e879f9' },
  { id: 'crush', label: 'Дробление', color: '#ef5350' },
  { id: 'mill', label: 'Измельчение и обогащение', color: '#38c98f' },
  { id: 'trans', label: 'Транспорт', color: '#22d3ee' },
  { id: 'toir', label: 'ТОиР', color: '#8b7cf6' },
  { id: 'rules', label: 'Регламенты и стандарты', color: '#8a8175' },
  { id: 'kpi', label: 'Показатели и данные', color: '#6b7079' },
  { id: 'bvr', label: 'БВР', color: '#c084fc' },
];
const TOPIC_MAP = new Map(TOPICS.map((t) => [t.id, t]));
const KIND_COL: Record<string, string> = { правило: '#8a8175', сущность: '#2f6fed', факт: '#0e7490', событие: '#57534c', решение: '#b8410c', риск: '#c0392b' };
const dmy = (s: string) => s.slice(8, 10) + '.' + s.slice(5, 7);

const RECS = D.nodes;
const BY_ID = new Map(RECS.map((r) => [r.id, r]));

export default function MemoryScreen() {
  const [view, setView] = useState<'feed' | 'graph'>('feed');
  const [topics, setTopics] = useState<Set<string>>(() => new Set(TOPICS.map((t) => t.id)));
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    RECS.forEach((r) => m.set(r.topic, (m.get(r.topic) ?? 0) + 1));
    return m;
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase().replace(/ё/g, 'е');
    return RECS.filter((r) => topics.has(r.topic) && (!s || (r.label + ' ' + r.note + ' ' + r.src).toLowerCase().replace(/ё/g, 'е').includes(s)));
  }, [topics, q]);

  const byDate = useMemo(() => {
    const m = new Map<string, Rec[]>();
    filtered.forEach((r) => { if (!m.has(r.at)) m.set(r.at, []); m.get(r.at)!.push(r); });
    return Array.from(m.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const cur = sel ? BY_ID.get(sel) ?? null : null;
  const toggle = (id: string) => setTopics((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <div>
      <PageHead compact eyebrow="2.5 · Память компании · железорудный контур"
        title="Память компании"
        lead="Что система знает о контуре: устойчивые правила и сущности (семантика) и эпизоды — план по суткам, качество, смены, работа экскаваторов, блоки, ППР. Клик по записи — подробности и связи." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-3 mb-3">
        <Kpi label="Записей" value={String(D.meta.total)} formula="семантика + эпизоды" />
        <Kpi label="Семантика" value={String(D.meta.sem)} formula="правила, сущности, факты" />
        <Kpi label="Эпизоды" value={String(D.meta.epi)} formula={dmy(D.meta.start) + ' — ' + dmy(D.meta.end)} tone="acid" />
        <Kpi label="Тем" value={String(counts.size)} formula="разделы контура" />
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="поиск по памяти…"
            style={{ minWidth: 240, padding: '5px 9px', fontSize: 12, border: '1px solid #d8d4cb', borderRadius: 4 }} />
          <div className="flex" style={{ border: '1px solid #c9c4b9' }}>
            {(['feed', 'graph'] as const).map((v) => (
              <button key={v} type="button" style={{ padding: '5px 10px', fontSize: 10, background: view === v ? 'var(--color-acid)' : 'transparent', color: view === v ? '#140800' : '#8d8a83' }}
                onClick={() => setView(v)}>{v === 'feed' ? 'лента' : 'граф'}</button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mt-3">
          <button type="button" onClick={() => setTopics(new Set(TOPICS.map((t) => t.id)))}
            style={{ padding: '3px 8px', fontSize: 10.5, borderRadius: 999, border: '1px solid ' + (topics.size === TOPICS.length ? '#b8410c' : '#d8d4cb'), background: topics.size === TOPICS.length ? '#fff1e8' : 'transparent', color: topics.size === TOPICS.length ? '#b8410c' : '#8d8a83' }}>все</button>
          {TOPICS.filter((t) => counts.get(t.id)).map((t) => {
            const on = topics.has(t.id);
            return (
              <button key={t.id} type="button" onClick={() => toggle(t.id)}
                style={{ padding: '3px 8px', fontSize: 10.5, borderRadius: 999, border: '1px solid ' + (on ? t.color : '#d8d4cb'), background: on ? t.color + '1f' : 'transparent', color: on ? '#1c1917' : '#8d8a83' }}>
                {t.label} · {counts.get(t.id)}
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 mt-3" style={{ gridTemplateColumns: cur ? 'minmax(0,1fr) 320px' : 'minmax(0,1fr)' }}>
          <div style={{ minWidth: 0 }}>
            {view === 'feed' && (
              <div style={{ maxHeight: 620, overflow: 'auto', border: '1px solid var(--color-line)', borderRadius: 12, background: '#fff' }}>
                {byDate.map(([date, list]) => (
                  <div key={date}>
                    <div className="mono" style={{ fontSize: 10, color: '#8d8a83', padding: '6px 12px 4px', background: '#faf8f4', borderBottom: '1px solid #eceae4', position: 'sticky', top: 0 }}>
                      {dmy(date)} · {list.length}
                    </div>
                    {list.map((r) => {
                      const t = TOPIC_MAP.get(r.topic);
                      return (
                        <div key={r.id} role="button" tabIndex={0}
                          onClick={() => setSel(r.id)}
                          onKeyDown={(e) => { if (e.key === 'Enter') setSel(r.id); }}
                          style={{ display: 'flex', gap: 8, alignItems: 'baseline', padding: '5px 12px', borderBottom: '1px solid #f1efe9', cursor: 'pointer', background: sel === r.id ? '#fff7f2' : 'transparent' }}>
                          <span style={{ width: 6, height: 6, borderRadius: 99, background: t?.color ?? '#8a8175', flex: '0 0 auto', position: 'relative', top: -2 }} />
                          <span className="mono" style={{ fontSize: 9.5, color: KIND_COL[r.kind] ?? '#8d8a83', width: 56, flex: '0 0 auto' }}>{r.kind}</span>
                          <span style={{ fontSize: 12.5, fontWeight: sel === r.id ? 700 : 400 }}>{r.label}</span>
                          <span className="small muted" style={{ fontSize: 11, marginLeft: 'auto', textAlign: 'right' }}>{r.src}</span>
                        </div>
                      );
                    })}
                  </div>
                ))}
                {!byDate.length && <div className="small muted pad">Ничего не найдено.</div>}
              </div>
            )}
            {view === 'graph' && <MemoryGraph recs={filtered} sel={sel} onSelect={setSel} />}
          </div>

          {cur && (
            <div style={{ minWidth: 0 }}>
              <div className="card pad">
                <div className="mono muted small">{TOPIC_MAP.get(cur.topic)?.label ?? cur.topic} · {cur.scope === 'sem' ? 'семантика' : 'эпизод'}</div>
                <div style={{ fontSize: 16, fontWeight: 600, margin: '4px 0 6px' }}>{cur.label}</div>
                <p className="small muted" style={{ marginBottom: 8 }}>{cur.note}</p>
                <div className="flex flex-col gap-1.5" style={{ fontSize: 12 }}>
                  <div className="flex justify-between gap-2 border-b border-line pb-1"><span className="muted">вид</span><span style={{ color: KIND_COL[cur.kind] }}>{cur.kind}</span></div>
                  <div className="flex justify-between gap-2 border-b border-line pb-1"><span className="muted">дата</span><span className="mono">{cur.at}</span></div>
                  <div className="flex justify-between gap-2 border-b border-line pb-1"><span className="muted">источник</span><span className="mono text-right">{cur.src}</span></div>
                  {cur.cls && <div className="flex justify-between gap-2 border-b border-line pb-1"><span className="muted">класс онтологии</span><span className="mono">{cur.cls}</span></div>}
                  <div className="flex justify-between gap-2 border-b border-line pb-1"><span className="muted">id</span><span className="mono">{cur.id}</span></div>
                </div>
                {cur.links.length > 0 && (
                  <>
                    <div className="mono small muted" style={{ margin: '10px 0 4px' }}>связи · {cur.links.length}</div>
                    <div className="flex flex-col gap-1">
                      {cur.links.map((l) => (
                        <button key={l} type="button" className="small" style={{ textAlign: 'left' }} onClick={() => setSel(l)}>{BY_ID.get(l)?.label ?? l}</button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MemoryGraph({ recs, sel, onSelect }: { recs: Rec[]; sel: string | null; onSelect: (id: string) => void }) {
  const topics = useMemo(() => Array.from(new Set(recs.map((r) => r.topic))), [recs]);

  const layout = useMemo(() => {
    const hubs = topics.map((t) => ({ id: 'topic:' + t, topic: t }));
    const nodes = [
      { id: '__root__', kind: 'root', topic: '', label: 'Память' },
      ...hubs.map((h) => ({ id: h.id, kind: 'hub', topic: h.topic, label: TOPIC_MAP.get(h.topic)?.label ?? h.topic })),
      ...recs.map((r) => ({ id: r.id, kind: r.scope === 'sem' ? 'sem' : 'epi', topic: r.topic, label: r.label })),
    ];
    const idx = new Map(nodes.map((n, i) => [n.id, i]));
    const N = nodes.length;
    const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = i * 2.399963;
      const r0 = 30 + Math.sqrt(i) * 22;
      x[i] = Math.cos(a) * r0; y[i] = Math.sin(a) * r0;
    }
    const E: [number, number, number][] = [];
    nodes.forEach((n) => { if (n.kind === 'hub') E.push([idx.get('__root__')!, idx.get(n.id)!, 0.8]); });
    recs.forEach((r) => {
      const a = idx.get(r.id)!, b = idx.get('topic:' + r.topic);
      if (b !== undefined) E.push([a, b, 0.45]);
      r.links.forEach((l) => { const c = idx.get(l); if (c !== undefined) E.push([a, c, 1]); });
    });
    const K = 34;
    for (let it = 0; it < 140; it++) {
      const cool = 1 - it / 140;
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        let dx = x[j] - x[i], dy = y[j] - y[i];
        let d2 = dx * dx + dy * dy;
        if (d2 < 4) { dx += 0.2; dy += 0.15; d2 += 4; }
        const w = (nodes[i].kind === "hub" ? 3.2 : 1) * (nodes[j].kind === "hub" ? 3.2 : 1);
        const f = (900 * w) / d2;
        const inv = f / Math.sqrt(d2);
        vx[i] -= dx * inv; vy[i] -= dy * inv; vx[j] += dx * inv; vy[j] += dy * inv;
      }
      for (const [a, b, w] of E) {
        const dx = x[b] - x[a], dy = y[b] - y[a];
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = ((d - K) * 0.05 * w) / d;
        vx[a] += dx * f; vy[a] += dy * f; vx[b] -= dx * f; vy[b] -= dy * f;
      }
      for (let i = 0; i < N; i++) {
        vx[i] -= x[i] * 0.004; vy[i] -= y[i] * 0.004;
        vx[i] *= 0.72; vy[i] *= 0.72;
        x[i] += vx[i] * cool; y[i] += vy[i] * cool;
      }
    }
    const m = new Map<string, { x: number; y: number }>();
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let i = 0; i < N; i++) {
      m.set(nodes[i].id, { x: x[i], y: y[i] });
      minX = Math.min(minX, x[i]); maxX = Math.max(maxX, x[i]);
      minY = Math.min(minY, y[i]); maxY = Math.max(maxY, y[i]);
    }
    return { m, vb: (minX - 30) + ' ' + (minY - 30) + ' ' + (maxX - minX + 60) + ' ' + (maxY - minY + 60) };
  }, [recs, topics]);

  const links: [string, string][] = useMemo(() => {
    const out: [string, string][] = [];
    topics.forEach((t) => out.push(['__root__', 'topic:' + t]));
    recs.forEach((r) => {
      out.push(['topic:' + r.topic, r.id]);
      r.links.forEach((l) => out.push([r.id, l]));
    });
    return out;
  }, [recs, topics]);

  return (
    <div style={{ border: '1px solid var(--color-line)', borderRadius: 12, background: '#fafaf9', height: 620, overflow: 'hidden' }}>
      <svg viewBox={layout.vb} style={{ width: '100%', height: '100%' }}>
        {links.map(([a, b], i) => {
          if (a.startsWith("__") || a.startsWith("topic:") || b.startsWith("topic:")) return null;
          const p = layout.m.get(a), q = layout.m.get(b);
          if (!p || !q) return null;
          const on = sel && (a === sel || b === sel);
          return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={on ? '#ff5a1f' : 'rgba(120,125,130,0.32)'} strokeWidth={on ? 1.4 : 0.6} />;
        })}
        {topics.map((t) => {
          const p = layout.m.get('topic:' + t);
          if (!p) return null;
          return <circle key={'h' + t} cx={p.x} cy={p.y} r={7} fill={TOPIC_MAP.get(t)?.color ?? '#8a8175'} stroke="#fff" strokeWidth={1.4} opacity={0.9} />;
        })}
        {recs.map((r) => {
          const p = layout.m.get(r.id);
          if (!p) return null;
          const meta = TOPIC_MAP.get(r.topic);
          const on = r.id === sel;
          return (
            <g key={r.id} onClick={() => onSelect(r.id)} style={{ cursor: 'pointer' }}>
              <title>{r.label}</title>
              <circle cx={p.x} cy={p.y} r={on ? 5.5 : r.scope === 'sem' ? 3.6 : 2.4} fill={on ? '#ff5a1f' : meta?.color ?? '#8a8175'} stroke="#fff" strokeWidth={0.6} />
            </g>
          );
        })}
        {topics.map((t) => {
          const p = layout.m.get('topic:' + t);
          if (!p) return null;
          const meta = TOPIC_MAP.get(t);
          return (
            <text key={'l' + t} x={p.x} y={p.y - 11} fontSize={10} fontWeight={600} textAnchor="middle" fill={meta?.color ?? '#57534c'}
              style={{ paintOrder: 'stroke', stroke: '#fafaf9', strokeWidth: 3 }}>
              {meta?.label ?? t}
            </text>
          );
        })}
        {sel && (() => {
          const p = layout.m.get(sel);
          const r = BY_ID.get(sel);
          if (!p || !r) return null;
          return <text x={p.x + 8} y={p.y + 3.2} fontSize={10.5} fill="#0b0b0c" style={{ paintOrder: 'stroke', stroke: '#fafaf9', strokeWidth: 3 }}>{r.label}</text>;
        })()}
      </svg>
    </div>
  );
}
