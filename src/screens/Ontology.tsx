import { useMemo, useState } from 'react';
import { Card, Kpi } from '../components/ui';
import { PageHead } from '../components/Layout';
import OntologyMap from '../components/OntologyMap';
import OntologyClassTree from '../components/OntologyClassTree';
import OntologyLanes from '../components/OntologyLanes';
import Ontology3D from '../components/Ontology3D';
import OntologyCloud from '../components/OntologyCloud';
import OntologyCloud3D from '../components/OntologyCloud3D';
import { CLASSES, RELS, LANES, STANDARDS, COVERAGE, GROUPS, IS_A, REL_KINDS, relKind, type RelKind } from '../data/ontology';

type View = 'map' | 'tree' | 'lanes' | 'cloud' | '3d';
const VIEWS: [View, string][] = [['map', 'карта'], ['tree', 'дерево'], ['lanes', 'слои'], ['cloud', 'облако'], ['3d', '3D']];
const COV_LABEL: Record<string, string> = { real: 'реальные данные', plan: 'план', model: 'модель' };

export default function OntologyScreen() {
  const [view, setView] = useState<View>('map');
  const [tab, setTab] = useState<'' | 'std'>('');
  const [sel, setSel] = useState<string | null>(null);
  const [kinds, setKinds] = useState<Set<RelKind>>(() => new Set(REL_KINDS.map((k) => k.id)));
  const kindCount = useMemo(() => {
    const m = new Map<RelKind, number>();
    RELS.forEach((r) => { const k = relKind(r.rel); m.set(k, (m.get(k) ?? 0) + 1); });
    return m;
  }, []);

  const degree = useMemo(() => {
    const m = new Map<string, number>();
    RELS.forEach((r) => { m.set(r.s, (m.get(r.s) ?? 0) + 1); m.set(r.t, (m.get(r.t) ?? 0) + 1); });
    return m;
  }, []);
  const nodes = useMemo(() => [
    ...CLASSES.map((c) => ({ id: c.id, label: c.label, lane: c.lane, weight: Math.min(6, 1 + (degree.get(c.id) ?? 0)) })),
    ...GROUPS.map((g) => ({ id: g.id, label: g.label, lane: 11, weight: 2 })),
  ], [degree]);
  const taxLinks = useMemo(() => {
    const out: { s: string; t: string; rel: string }[] = [];
    GROUPS.forEach((g) => { if (g.parent) out.push({ s: g.parent, t: g.id, rel: 'is-a' }); });
    Object.entries(IS_A).forEach(([c, par]) => out.push({ s: par, t: c, rel: 'is-a' }));
    return out;
  }, []);
  const links = useMemo(() => RELS.map((r) => ({ s: r.s, t: r.t, rel: r.rel })), []);
  const byId = useMemo(() => new Map(CLASSES.map((c) => [c.id, c])), []);
  const cur = sel ? byId.get(sel) ?? null : null;
  const curOut = sel ? RELS.filter((r) => r.s === sel) : [];
  const curIn = sel ? RELS.filter((r) => r.t === sel) : [];

  // ── выбранная ветвь таксономии (группа) ──
  const groupById = useMemo(() => new Map(GROUPS.map((g) => [g.id, g])), []);
  const grp = sel ? groupById.get(sel) ?? null : null;
  const kidsOf = useMemo(() => {
    const m = new Map<string, string[]>();
    const push = (p: string, c: string) => { if (!m.has(p)) m.set(p, []); m.get(p)!.push(c); };
    GROUPS.forEach((g) => { if (g.parent) push(g.parent, g.id); });
    Object.entries(IS_A).forEach(([c, par]) => push(par, c));
    return m;
  }, []);
  const grpClasses = useMemo(() => {
    if (!grp) return [] as typeof CLASSES;
    const out: typeof CLASSES = [];
    const seen = new Set<string>();
    const walk = (id: string) => {
      for (const k of kidsOf.get(id) ?? []) {
        if (groupById.has(k)) walk(k);
        else { const c = byId.get(k); if (c && !seen.has(k)) { seen.add(k); out.push(c); } }
      }
    };
    walk(grp.id);
    return out;
  }, [grp, kidsOf, byId, groupById]);
  const grpIds = useMemo(() => new Set(grpClasses.map((c) => c.id)), [grpClasses]);
  const grpOut = useMemo(() => RELS.filter((r) => grpIds.has(r.s) && !grpIds.has(r.t)), [grpIds]);
  const grpIn = useMemo(() => RELS.filter((r) => grpIds.has(r.t) && !grpIds.has(r.s)), [grpIds]);
  const parentLabel = grp?.parent ? (groupById.get(grp.parent)?.label ?? byId.get(grp.parent)?.label ?? grp.parent) : '';

  return (
    <div>
      <PageHead compact eyebrow="2.4 · Онтология mine-to-mill · железорудный контур"
        title="Онтология: от разведки до выхода продукции из фабрики"
        lead="131 класс · 12 слоёв: разведка и геология → горные работы → БВР → транспорт → дробление → измельчение и обогащение → качество и продукция; плюс надёжность и ТОиР, планирование, данные, люди. Связи показывают, что чем управляет и что из чего получается." />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-3 mb-3">
        <Kpi label="Классов" value={String(CLASSES.length)} formula="12 слоёв цепочки" />
        <Kpi label="Связей" value={String(RELS.length)} formula="иерархия, потоки, отказ, управление" />
        <Kpi label="Слоёв" value={String(LANES.length)} formula="разведка → продукция" tone="acid" />
        <Kpi label="Стандартов" value={String(STANDARDS.length)} formula="ISO · ISA-95 · JORC · ГКЗ" />
      </div>

      <div className="card pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex" style={{ border: '1px solid #c9c4b9' }}>
              {VIEWS.map(([k, l]) => (
                <button key={k} type="button" style={{ padding: '5px 10px', fontSize: 10, background: view === k && !tab ? 'var(--color-acid)' : 'transparent', color: view === k && !tab ? '#140800' : '#8d8a83' }}
                  onClick={() => { setTab(''); setView(k); }}>{l}</button>
              ))}
            </div>
            <div className="flex" style={{ border: '1px solid #c9c4b9' }}>
              <button type="button" style={{ padding: '5px 10px', fontSize: 10, background: tab === 'std' ? 'var(--color-acid)' : 'transparent', color: tab === 'std' ? '#140800' : '#8d8a83' }}
                onClick={() => setTab(tab === 'std' ? '' : 'std')}>Стандарты</button>
            </div>
          </div>
        </div>

        <div className="grid gap-3 mt-3" style={{ gridTemplateColumns: (cur || grp) && !tab ? 'minmax(0,1fr) 320px' : 'minmax(0,1fr)' }}>
          <div style={{ minWidth: 0 }}>
            {!tab && view === 'map' && <OntologyMap classes={CLASSES} rels={RELS} lanes={LANES} sel={sel} onSelect={(id) => setSel(id)} chain={[1, 2, 3, 4, 5, 6, 7]} support={[8, 9, 10, 11]} core={[0]} />}
            {!tab && view === 'tree' && <OntologyClassTree classes={CLASSES} groups={GROUPS} isA={IS_A} sel={sel} onSelect={(id) => setSel(id)} />}
            {!tab && view === 'lanes' && <OntologyLanes classes={CLASSES} rels={RELS} lanes={LANES} sel={sel} onSelect={(id) => setSel(id)} />}
            {!tab && (view === 'cloud' || view === '3d') && (
              <div className="flex flex-wrap items-center gap-1.5" style={{ marginBottom: 8 }}>
                <button type="button"
                  onClick={() => setKinds(new Set(REL_KINDS.map((k) => k.id)))}
                  style={{ padding: '3px 8px', fontSize: 10.5, borderRadius: 999, border: '1px solid ' + (kinds.size === REL_KINDS.length ? '#b8410c' : '#d8d4cb'), background: kinds.size === REL_KINDS.length ? '#fff1e8' : 'transparent', color: kinds.size === REL_KINDS.length ? '#b8410c' : '#8d8a83' }}>
                  все
                </button>
                {REL_KINDS.map((k) => {
                  const on = kinds.has(k.id);
                  return (
                    <button key={k.id} type="button"
                      onClick={() => setKinds((s) => { const n = new Set(s); if (n.has(k.id)) n.delete(k.id); else n.add(k.id); return n; })}
                      style={{ padding: '3px 8px', fontSize: 10.5, borderRadius: 999, border: '1px solid ' + (on ? '#b8410c' : '#d8d4cb'), background: on ? '#fff1e8' : 'transparent', color: on ? '#b8410c' : '#8d8a83' }}>
                      {k.label} · {kindCount.get(k.id) ?? 0}
                    </button>
                  );
                })}
              </div>
            )}
            {!tab && view === 'cloud' && <OntologyCloud classes={CLASSES} groups={GROUPS} isA={IS_A} rels={RELS} sel={sel} onSelect={setSel} kinds={kinds} />}
            {!tab && view === '3d' && <OntologyCloud3D classes={CLASSES} groups={GROUPS} isA={IS_A} rels={RELS} sel={sel} onSelect={setSel} kinds={kinds} />}
            {tab === 'std' && (
              <div>
                <div className="card pad" style={{ marginBottom: 12 }}>
                  <p className="mono mb-2">на чём стоит модель · {STANDARDS.length} стандартов</p>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="t" style={{ fontSize: 12, width: '100%' }}>
                      <thead><tr><th style={{ textAlign: 'left' }}>Стандарт</th><th style={{ textAlign: 'left' }}>Что задаёт</th><th style={{ textAlign: 'left' }}>Область</th><th style={{ textAlign: 'left' }}>Что взяли в модель</th><th /></tr></thead>
                      <tbody>
                        {STANDARDS.map((s) => (
                          <tr key={s.id}>
                            <td><b>{s.id}</b></td>
                            <td className="small">{s.what}</td>
                            <td className="small muted">{s.scope}</td>
                            <td className="small">{s.ours}</td>
                            <td className="small">{s.url ? <a href={s.url} target="_blank" rel="noreferrer">источник ↗</a> : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="card pad">
                  <p className="mono mb-2">контур контроля · что уже есть в прототипе</p>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="t" style={{ fontSize: 12, width: '100%' }}>
                      <thead><tr><th style={{ textAlign: 'left' }}>Слой</th><th style={{ textAlign: 'left' }}>Классов</th><th style={{ textAlign: 'left' }}>Состояние</th><th style={{ textAlign: 'left' }}>Что есть</th></tr></thead>
                      <tbody>
                        {COVERAGE.map((c) => (
                          <tr key={c.lane}>
                            <td><b>{LANES[c.lane]}</b></td>
                            <td className="mono">{CLASSES.filter((x) => x.lane === c.lane).length}</td>
                            <td>{COV_LABEL[c.state]}</td>
                            <td className="small muted">{c.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>

          {cur && !tab && (
            <div style={{ minWidth: 0 }}>
              <div className="card pad">
                <div className="mono muted small">{LANES[cur.lane]}</div>
                <div style={{ fontSize: 17, fontWeight: 600, margin: '4px 0 6px' }}>{cur.label}</div>
                <p className="small muted" style={{ marginBottom: 8 }}>{cur.note}</p>
                <div className="flex flex-col gap-1.5" style={{ fontSize: 12 }}>
                  <div className="flex justify-between gap-2 border-b border-line pb-1"><span className="muted">id</span><span className="mono">{cur.id}</span></div>
                  {cur.attrs && <div className="flex justify-between gap-2 border-b border-line pb-1"><span className="muted">атрибуты</span><span className="mono text-right">{cur.attrs}</span></div>}
                  {cur.std && <div className="flex justify-between gap-2 border-b border-line pb-1"><span className="muted">стандарт</span><span className="mono text-right">{cur.std}</span></div>}
                </div>
                <div className="mono small muted" style={{ margin: '10px 0 4px' }}>исходящие · {curOut.length}</div>
                <div className="flex flex-col gap-1">
                  {curOut.map((r, i) => (
                    <button key={i} type="button" className="small" style={{ textAlign: 'left' }} onClick={() => setSel(r.t)}>
                      <span className="muted">{r.rel} →</span> {byId.get(r.t)?.label ?? r.t}
                    </button>
                  ))}
                </div>
                <div className="mono small muted" style={{ margin: '10px 0 4px' }}>входящие · {curIn.length}</div>
                <div className="flex flex-col gap-1">
                  {curIn.map((r, i) => (
                    <button key={i} type="button" className="small" style={{ textAlign: 'left' }} onClick={() => setSel(r.s)}>
                      {byId.get(r.s)?.label ?? r.s} <span className="muted">→ {r.rel}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {grp && !tab && (
            <div style={{ minWidth: 0 }}>
              <div className="card pad">
                <div className="mono muted small">ветвь таксономии · {grpClasses.length} классов</div>
                <div style={{ fontSize: 17, fontWeight: 600, margin: '4px 0 6px' }}>{grp.label}</div>
                <p className="small muted" style={{ marginBottom: 8 }}>{grp.note}</p>
                <div className="flex flex-col gap-1.5" style={{ fontSize: 12 }}>
                  <div className="flex justify-between gap-2 border-b border-line pb-1"><span className="muted">id</span><span className="mono">{grp.id}</span></div>
                  {grp.std && <div className="flex justify-between gap-2 border-b border-line pb-1"><span className="muted">стандарт</span><span className="mono text-right">{grp.std}</span></div>}
                  {grp.parent && (
                    <div className="flex justify-between gap-2 border-b border-line pb-1">
                      <span className="muted">входит в</span>
                      <button type="button" className="small" style={{ textAlign: 'right' }} onClick={() => setSel(grp.parent!)}>{parentLabel}</button>
                    </div>
                  )}
                </div>
                <div className="mono small muted" style={{ margin: '10px 0 4px' }}>классы ветви · {grpClasses.length}</div>
                <div className="flex flex-col gap-1" style={{ maxHeight: 240, overflowY: 'auto' }}>
                  {grpClasses.map((c) => (
                    <button key={c.id} type="button" className="small" style={{ textAlign: 'left' }} onClick={() => setSel(c.id)}>{c.label}</button>
                  ))}
                </div>
                <div className="mono small muted" style={{ margin: '10px 0 4px' }}>связи наружу · {grpOut.length}</div>
                <div className="flex flex-col gap-1" style={{ maxHeight: 180, overflowY: 'auto' }}>
                  {grpOut.slice(0, 60).map((r, i) => (
                    <button key={i} type="button" className="small" style={{ textAlign: 'left' }} onClick={() => setSel(r.t)}>
                      <span className="muted">{byId.get(r.s)?.label ?? r.s}: {r.rel} →</span> {byId.get(r.t)?.label ?? r.t}
                    </button>
                  ))}
                </div>
                <div className="mono small muted" style={{ margin: '10px 0 4px' }}>связи внутрь · {grpIn.length}</div>
                <div className="flex flex-col gap-1" style={{ maxHeight: 180, overflowY: 'auto' }}>
                  {grpIn.slice(0, 60).map((r, i) => (
                    <button key={i} type="button" className="small" style={{ textAlign: 'left' }} onClick={() => setSel(r.s)}>
                      {byId.get(r.s)?.label ?? r.s} <span className="muted">→ {r.rel}: {byId.get(r.t)?.label ?? r.t}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {!tab && (
        <Card className="mt-3" title="Контур контроля по слоям" pad={false}>
          <div style={{ overflowX: 'auto' }}>
            <div className="trow" style={{ gridTemplateColumns: '240px 70px 150px 1fr', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-mute)', textTransform: 'uppercase' }}>
              <span>слой</span><span>классов</span><span>состояние</span><span>что есть в прототипе</span>
            </div>
            {COVERAGE.map((c) => (
              <div key={c.lane} className="trow" style={{ gridTemplateColumns: '240px 70px 150px 1fr' }}>
                <b>{LANES[c.lane]}</b>
                <span className="mono">{CLASSES.filter((x) => x.lane === c.lane).length}</span>
                <span className="small" style={{ color: c.state === 'real' ? 'var(--ok)' : c.state === 'plan' ? '#2f6fed' : 'var(--color-mute)' }}>{COV_LABEL[c.state]}</span>
                <span className="small muted">{c.note}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
