import { useMemo, useState } from "react";

type C = { id: string; label: string; lane: number; std: string; attrs?: string; note?: string };
type G = { id: string; label: string; parent: string | null; std: string };

const LANE_DOT = ["#8a8175", "#5b9dff", "#a78bfa", "#f2a93b", "#22d3ee", "#ef5350", "#38c98f", "#8ed6a2", "#e879f9", "#c4b5fd", "#f59e0b", "#6b7079"];

/**
 * Дерево классов по таксономии is-a (BFO/IOF → ISA-95 / ISO 14224 / IEC 81346).
 * Корень — «Сущность»; связи «включает / имеет» в дерево не подмешиваются.
 */
export default function OntologyClassTree({ classes, groups, isA, sel, onSelect }: {
  classes: C[]; groups: G[]; isA: Record<string, string>;
  sel: string | null; onSelect: (id: string) => void;
}) {
  const byId = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const groupById = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  const kids = useMemo(() => {
    const m = new Map<string, string[]>();
    const push = (p: string, c: string) => { if (!m.has(p)) m.set(p, []); m.get(p)!.push(c); };
    groups.forEach((g) => { if (g.parent) push(g.parent, g.id); });
    classes.forEach((c) => {
      const p = isA[c.id];
      if (c.id !== 'entity' && p) push(p, c.id);
    });
    return m;
  }, [classes, groups, isA]);

  const leafCount = useMemo(() => {
    const memo = new Map<string, number>();
    const count = (id: string): number => {
      if (memo.has(id)) return memo.get(id)!;
      const ks = kids.get(id) ?? [];
      const n = ks.length === 0 ? 1 : ks.reduce((s, k) => s + count(k), 0);
      memo.set(id, n);
      return n;
    };
    groups.forEach((g) => count(g.id));
    count('entity');
    return memo;
  }, [kids, groups]);

  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['entity']));
  const toggle = (id: string) => setExpanded((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const rows = useMemo(() => {
    const out: { id: string; depth: number; kind: 'class' | 'group' }[] = [];
    const walk = (id: string, depth: number, kind: 'class' | 'group') => {
      out.push({ id, depth, kind });
      if (expanded.has(id)) for (const k of kids.get(id) ?? []) walk(k, depth + 1, groupById.has(k) ? 'group' : 'class');
    };
    walk('entity', 0, 'class');
    return out;
  }, [expanded, kids, groupById]);

  const crumbs = useMemo(() => {
    if (!sel) return [];
    const out: string[] = [];
    let cur: string | undefined = sel;
    const guard = new Set<string>();
    while (cur && !guard.has(cur)) {
      guard.add(cur);
      out.unshift(groupById.get(cur)?.label ?? byId.get(cur)?.label ?? cur);
      cur = isA[cur];
    }
    return out;
  }, [sel, byId, groupById, isA]);

  const expandAll = () => setExpanded(new Set([...groups.map((g) => g.id), 'entity', ...classes.map((c) => c.id)]));
  const collapseAll = () => setExpanded(new Set(['entity']));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" style={{ marginBottom: 8 }}>
        <button type="button" className="btn btn-xs btn-ghost" onClick={expandAll}>развернуть всё</button>
        <button type="button" className="btn btn-xs btn-ghost" onClick={collapseAll}>свернуть</button>
        <span className="small muted" style={{ fontSize: 11 }}>
          таксономия «is-a»: Сущность → BFO/IOF → ветви по ISA-95, ISO 14224, IEC 81346, JORC
        </span>
        {crumbs.length > 0 && (
          <span className="mono" style={{ fontSize: 10, color: '#8d8a83', marginLeft: 'auto' }}>
            {crumbs.join(' → ')}
          </span>
        )}
      </div>

      <div style={{ maxHeight: 660, overflow: 'auto', border: '1px solid var(--color-line)', borderRadius: 12, background: '#fff', padding: '8px 0' }}>
        {rows.map((r) => {
          const c = byId.get(r.id);
          const g = groupById.get(r.id);
          const label = c?.label ?? g?.label ?? r.id;
          const std = c?.std ?? g?.std ?? '';
          const ks = kids.get(r.id) ?? [];
          const open = expanded.has(r.id);
          const active = sel === r.id;
          const n = leafCount.get(r.id) ?? 1;
          return (
            <div key={r.id}
              role="button" tabIndex={0}
              onClick={() => { if (c) onSelect(r.id); if (ks.length) toggle(r.id); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { if (c) onSelect(r.id); if (ks.length) toggle(r.id); } }}
              title={c ? (c.note ?? '') : g?.std ?? ''}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
                padding: '4px 12px 4px ' + (12 + r.depth * 20) + 'px',
                background: active ? '#fff7f2' : 'transparent',
                borderLeft: active ? '3px solid #b8410c' : '3px solid transparent',
              }}>
              <span style={{ width: 14, textAlign: 'center', color: '#8d8a83', fontSize: 11 }}>
                {ks.length ? (open ? '▾' : '▸') : '·'}
              </span>
              {c && <span style={{ width: 6, height: 6, borderRadius: 99, background: LANE_DOT[((c.lane % LANE_DOT.length) + LANE_DOT.length) % LANE_DOT.length], flex: '0 0 auto' }} />}
              <span style={{ fontSize: r.kind === 'group' ? 13 : 12.5, fontWeight: r.kind === 'group' ? 600 : active ? 700 : 400, color: active ? '#b8410c' : '#0b0b0c' }}>
                {label}
              </span>
              {std && (
                <span className="mono" style={{ fontSize: 9.5, color: '#8d8a83', border: '1px solid #e6e2d9', padding: '1px 5px', borderRadius: 4, whiteSpace: 'nowrap' }}>
                  {std}
                </span>
              )}
              {r.kind === 'group' && n > 0 && (
                <span className="mono" style={{ fontSize: 10, color: '#8d8a83', marginLeft: 'auto' }}>{n} кл.</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
