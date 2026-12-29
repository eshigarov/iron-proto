import { useMemo, useState } from "react";

type C = { id: string; label: string; lane: number; std: string; attrs: string; note: string };
type R = { s: string; t: string; rel: string; card: string; std: string };

const DX = 236;
const DY = 32;
const NW = 196;
const NH = 24;

export default function OntologyTree({ classes, rels, sel, onSelect }: {
  classes: C[]; rels: R[]; sel: string | null; onSelect: (id: string) => void;
}) {
  const idx = useMemo(() => new Map(classes.map((c, i) => [c.id, i])), [classes]);
  const byId = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const degree = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rels) { m.set(r.s, (m.get(r.s) ?? 0) + 1); m.set(r.t, (m.get(r.t) ?? 0) + 1); }
    return m;
  }, [rels]);

  const forest = useMemo(() => {
    const ids = new Set(classes.map((c) => c.id));
    const adj = new Map<string, string[]>();
    classes.forEach((c) => adj.set(c.id, []));
    rels.forEach((r) => { if (ids.has(r.s) && ids.has(r.t) && r.s !== r.t) { adj.get(r.s)!.push(r.t); adj.get(r.t)!.push(r.s); } });
    const seen = new Set<string>();
    const par = new Map<string, string | null>();
    const kids = new Map<string, string[]>();
    classes.forEach((c) => kids.set(c.id, []));
    const depth = new Map<string, number>();
    const roots: string[] = [];
    const rootSize = new Map<string, number>();
    const order = classes.map((c) => c.id);
    for (const startOf of order) {
      if (seen.has(startOf)) continue;
      // компонента связности
      const comp: string[] = [];
      const q = [startOf];
      seen.add(startOf);
      for (let i = 0; i < q.length; i++) {
        comp.push(q[i]);
        for (const v of adj.get(q[i]) ?? []) if (!seen.has(v)) { seen.add(v); q.push(v); }
      }
      const root = comp.reduce((best, id) => ((degree.get(id) ?? 0) > (degree.get(best) ?? 0) ? id : best), comp[0]);
      roots.push(root);
      rootSize.set(root, comp.length);
      par.set(root, null);
      depth.set(root, 0);
      const bfs = [root];
      for (let i = 0; i < bfs.length; i++) {
        const u = bfs[i];
        const ns = (adj.get(u) ?? []).slice().sort((a, b) => (idx.get(a) ?? 0) - (idx.get(b) ?? 0));
        for (const v of ns) {
          if (par.has(v)) continue;
          par.set(v, u);
          depth.set(v, (depth.get(u) ?? 0) + 1);
          kids.get(u)!.push(v);
          bfs.push(v);
        }
      }
    }
    const sortedRoots = roots.slice().sort((a, b) => (rootSize.get(b) ?? 0) - (rootSize.get(a) ?? 0));
    return { roots: sortedRoots, kids, depth, par };
  }, [classes, rels, degree, idx]);

  const [expanded, setExpanded] = useState<Set<string>>(() => new Set([forest.roots[0]]));
  const mainRoot = forest.roots[0];
  const others = forest.roots.slice(1);

  const rows = useMemo(() => {
    const out: { id: string; depth: number; parent: string | null }[] = [];
    const walk = (id: string, depth: number, parent: string | null) => {
      out.push({ id, depth, parent });
      if (expanded.has(id)) for (const k of forest.kids.get(id) ?? []) walk(k, depth + 1, id);
    };
    if (mainRoot) walk(mainRoot, 0, null);
    for (const r of others) walk(r, 0, null);
    return out;
  }, [expanded, forest, mainRoot, others]);

  const maxDepth = rows.reduce((m, r) => Math.max(m, r.depth), 0);
  const W = (maxDepth + 1) * DX + 40;
  const H = rows.length * DY + 46;
  const rowY = new Map<string, number>();
  rows.forEach((r, i) => rowY.set(r.id, 28 + i * DY));

  const expandAll = () => setExpanded(new Set(classes.map((c) => c.id)));
  const collapseAll = () => setExpanded(new Set(mainRoot ? [mainRoot] : []));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" style={{ marginBottom: 8 }}>
        <button type="button" className="btn btn-xs btn-ghost" onClick={expandAll}>развернуть всё</button>
        <button type="button" className="btn btn-xs btn-ghost" onClick={collapseAll}>свернуть</button>
        <span className="small muted" style={{ fontSize: 11 }}>клик — раскрыть ветвь и открыть карточку</span>
      </div>
      <div style={{ overflow: "auto", maxHeight: 640, border: "1px solid var(--color-line)", borderRadius: 12, background: "#fff" }}>
        <svg width={W} height={H} viewBox={"0 0 " + W + " " + H} style={{ display: "block", minWidth: W, userSelect: "none" }}>
          {Array.from({ length: maxDepth + 1 }, (_, d) => (
            <text key={"h" + d} x={24 + d * DX} y={16} fontSize={8.6} className="mono" fill="#8d8a83" letterSpacing="0.12em">
              УРОВЕНЬ {d + 1}
            </text>
          ))}
          {rows.map((r) => {
            if (r.parent == null) return null;
            const py = rowY.get(r.parent);
            const cy = rowY.get(r.id);
            if (py == null || cy == null) return null;
            const px = 22 + r.depth * DX;
            const x0 = px - DX + NW;
            const x1 = px;
            const mx = x0 + (x1 - x0) / 2;
            const ay = py + NH / 2;
            const by = cy + NH / 2;
            const on = sel === r.id || sel === r.parent;
            return (
              <path key={"e" + r.id} d={"M " + x0 + " " + ay + " H " + mx + " V " + by + " H " + x1} fill="none"
                stroke={on ? "#b8410c" : "#d8d4cb"} strokeWidth={on ? 1.3 : 1} />
            );
          })}
          {rows.map((r) => {
            const c = byId.get(r.id);
            if (!c) return null;
            const x = 22 + r.depth * DX;
            const y = rowY.get(r.id) ?? 0;
            const hasKids = (forest.kids.get(r.id) ?? []).length > 0;
            const open = expanded.has(r.id);
            const active = sel === r.id;
            const isExtra = others.includes(r.id);
            return (
              <g key={r.id} style={{ cursor: "pointer" }}
                onClick={() => {
                  onSelect(r.id);
                  if (hasKids) setExpanded((s) => { const n = new Set(s); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; });
                }}>
                <title>{c.label + " — " + c.note}</title>
                <rect x={x} y={y} width={NW} height={NH} rx={6}
                  fill={active ? "#fff7f2" : "#fff"}
                  stroke={active ? "#b8410c" : isExtra ? "#e6e2d9" : "#d8d4cb"}
                  strokeWidth={active ? 1.4 : 1} />
                <text x={x + 9} y={y + 16} fontSize={11} fontWeight={active ? 700 : 400} fill={active ? "#b8410c" : "#0b0b0c"}>
                  {c.label}
                </text>
                {hasKids && (
                  <>
                    <circle cx={x + NW - 11} cy={y + NH / 2} r={7.5} fill={open ? "#ff5a1f" : "#f3f1ec"} stroke="#d8d4cb" />
                    <text x={x + NW - 11} y={y + NH / 2 + 3.2} fontSize={9.5} textAnchor="middle" fill={open ? "#140800" : "#6f6c66"}>
                      {open ? "−" : "+"}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      {others.length > 0 && (
        <div className="small muted" style={{ fontSize: 11, marginTop: 6 }}>
          Вне иерархии: {others.map((id) => byId.get(id)?.label ?? id).join(", ")}.
        </div>
      )}
    </div>
  );
}
