import { useEffect, useMemo, useRef, useState } from "react";
import { relKind, type RelKind } from "../data/ontology";

type C = { id: string; label: string; lane: number; std?: string; note?: string };
type G = { id: string; label: string; parent: string | null; std: string; note?: string };
type R = { s: string; t: string; rel: string };

const BRANCH_COL: Record<string, string> = {
  g_material: "#5b9dff", g_quality: "#e879f9", g_process: "#f2a93b", g_event: "#ef5350",
  g_cycle: "#a78bfa", g_stream: "#22d3ee", g_info: "#38c98f", g_org: "#c4b5fd", g_spacetime: "#8a8175",
};

type Nd = { id: string; label: string; kind: "class" | "group"; branch: string; deg: number };
type Lk = { s: string; t: string; kind: "isa" | "rel"; rel?: string };

export default function OntologyCloud({ classes, groups, isA, rels, sel, onSelect, kinds }: {
  classes: C[]; groups: G[]; isA: Record<string, string>; rels: R[]; sel: string | null; onSelect: (id: string | null) => void; kinds: Set<RelKind>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [labels, setLabels] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [groupsOn, setGroupsOn] = useState(true);

  const parentOf = useMemo(() => {
    const m: Record<string, string> = {};
    groups.forEach((g) => { if (g.parent) m[g.id] = g.parent; });
    Object.assign(m, isA);
    return m;
  }, [groups, isA]);

  const branchOf = (id: string) => {
    let cur = id;
    const seen = new Set<string>();
    while (true) {
      const p = parentOf[cur];
      if (!p || p === "entity") return cur;
      if (seen.has(cur)) return cur;
      seen.add(cur);
      cur = p;
    }
  };

  const deg = useMemo(() => {
    const m = new Map<string, number>();
    rels.forEach((r) => { m.set(r.s, (m.get(r.s) ?? 0) + 1); m.set(r.t, (m.get(r.t) ?? 0) + 1); });
    return m;
  }, [rels]);

  const nodes: Nd[] = useMemo(() => {
    const out: Nd[] = [];
    classes.forEach((c) => out.push({ id: c.id, label: c.label, kind: "class", branch: branchOf(c.id), deg: deg.get(c.id) ?? 0 }));
    if (groupsOn) groups.forEach((g) => out.push({ id: g.id, label: g.label, kind: "group", branch: branchOf(g.id), deg: 3 }));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classes, groups, groupsOn, deg]);

  const links: Lk[] = useMemo(() => {
    const out: Lk[] = [];
    rels.forEach((r) => out.push({ s: r.s, t: r.t, kind: "rel", rel: r.rel }));
    if (groupsOn) {
      (Object.entries(isA) as [string, string][]).forEach(([c, p]) => out.push({ s: p, t: c, kind: "isa" }));
      groups.forEach((g) => { if (g.parent) out.push({ s: g.parent, t: g.id, kind: "isa" }); });
    }
    return out;
  }, [rels, isA, groups, groupsOn]);

  const pos = useMemo(() => {
    const N = nodes.length;
    const idx = new Map(nodes.map((n, i) => [n.id, i]));
    const x = new Float64Array(N), y = new Float64Array(N), vx = new Float64Array(N), vy = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const a = i * 2.399963;
      const r = 40 + Math.sqrt(i) * 26;
      x[i] = Math.cos(a) * r;
      y[i] = Math.sin(a) * r;
    }
    const E = links
      .map((l) => ({ a: idx.get(l.s), b: idx.get(l.t), w: l.kind === "rel" ? 1 : 0.55 }))
      .filter((e): e is { a: number; b: number; w: number } => e.a !== undefined && e.b !== undefined);
    const K = 54;
    const ITER = 260;
    for (let it = 0; it < ITER; it++) {
      const cool = 1 - it / ITER;
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          let dx = x[j] - x[i], dy = y[j] - y[i];
          let d2 = dx * dx + dy * dy;
          if (d2 < 9) { dx += (i % 3) - 1 + 0.13; dy += (j % 3) - 1 + 0.17; d2 = dx * dx + dy * dy + 9; }
          const f = 3400 / d2;
          const fx = (dx * f) / Math.sqrt(d2), fy = (dy * f) / Math.sqrt(d2);
          vx[i] -= fx; vy[i] -= fy; vx[j] += fx; vy[j] += fy;
        }
      }
      for (const e of E) {
        const dx = x[e.b] - x[e.a], dy = y[e.b] - y[e.a];
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = (d - K * e.w) * 0.045 / d;
        vx[e.a] += dx * f; vy[e.a] += dy * f; vx[e.b] -= dx * f; vy[e.b] -= dy * f;
      }
      for (let i = 0; i < N; i++) {
        vx[i] -= x[i] * 0.0035;
        vy[i] -= y[i] * 0.0035;
        vx[i] *= 0.72; vy[i] *= 0.72;
        x[i] += vx[i] * cool;
        y[i] += vy[i] * cool;
      }
    }
    const m = new Map<string, { x: number; y: number }>();
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let i = 0; i < N; i++) {
      m.set(nodes[i].id, { x: x[i], y: y[i] });
      minX = Math.min(minX, x[i]); maxX = Math.max(maxX, x[i]);
      minY = Math.min(minY, y[i]); maxY = Math.max(maxY, y[i]);
    }
    return { m, minX, maxX, minY, maxY };
  }, [nodes, links]);

  const W = 1000;
  const H = 620;
  const vbW = W / zoom, vbH = H / zoom;
  const cx = (pos.minX + pos.maxX) / 2, cy = (pos.minY + pos.maxY) / 2;
  const vb = (cx - vbW / 2) + " " + (cy - vbH / 2) + " " + vbW + " " + vbH;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => Math.max(0.6, Math.min(3.2, z * (e.deltaY < 0 ? 1.1 : 0.91))));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const active = hover ?? sel;
  const near = useMemo(() => {
    const s = new Set<string>();
    if (!active) return s;
    s.add(active);
    links.forEach((l) => { if (l.s === active) s.add(l.t); else if (l.t === active) s.add(l.s); });
    return s;
  }, [active, links]);

  const idx = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  return (
    <div>
      <div ref={box} style={{ position: "relative", height: H, background: "#fafaf9", border: "1px solid var(--color-line)", borderRadius: 12, overflow: "hidden" }}>
        <svg viewBox={vb} style={{ width: "100%", height: "100%", display: "block" }} onClick={(e) => { if (e.target === e.currentTarget) onSelect(null); }}>
          {links.map((l, i) => {
            if (l.kind === "rel" && l.rel && !kinds.has(relKind(l.rel))) return null;
            const a = pos.m.get(l.s), b = pos.m.get(l.t);
            if (!a || !b) return null;
            const on = !!active && (l.s === active || l.t === active);
            const isa = l.kind === "isa";
            return (
              <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                stroke={on ? "#ff5a1f" : isa ? "rgba(110,125,140,0.35)" : "rgba(140,145,150,0.55)"}
                strokeWidth={on ? 1.6 : isa ? 0.6 : 0.8}
                strokeDasharray={isa ? "3 3" : undefined}
                opacity={active && !on ? 0.18 : 1} />
            );
          })}
          {nodes.map((n) => {
            const p = pos.m.get(n.id);
            if (!p) return null;
            const r = n.kind === "group" ? 9 : Math.min(8, 3.4 + n.deg * 0.5);
            const isAct = active === n.id;
            const dim = !!active && !near.has(n.id);
            const col = n.id === "entity" ? "#0b0b0c" : BRANCH_COL[n.branch] ?? "#8a8175";
            return (
              <g key={n.id} style={{ cursor: "pointer" }} opacity={dim ? 0.25 : 1}
                onMouseEnter={() => setHover(n.id)} onMouseLeave={() => setHover((h) => (h === n.id ? null : h))}
                onClick={() => onSelect(n.id)}>
                <title>{n.label + (n.kind === "group" ? " · ветвь" : "")}</title>
                {n.kind === "group" && <circle cx={p.x} cy={p.y} r={r + 4} fill="none" stroke={col} strokeWidth={0.8} opacity={0.55} />}
                <circle cx={p.x} cy={p.y} r={r} fill={isAct ? "#ff5a1f" : col} stroke="#fff" strokeWidth={n.kind === "group" ? 1.6 : 0.9} />
              </g>
            );
          })}
          {nodes.map((n) => {
            const p = pos.m.get(n.id);
            if (!p) return null;
            if (!labels && n.kind !== "group" && !near.has(n.id) && n.id !== "entity") return null;
            const isAct = active === n.id;
            const r = n.kind === "group" ? 9 : Math.min(8, 3.4 + n.deg * 0.5);
            return (
              <text key={"t" + n.id} x={p.x + r + 4} y={p.y + 3.2}
                fontSize={n.kind === "group" ? 11 : 9.4}
                fontWeight={n.kind === "group" || isAct ? 600 : 400}
                fill={isAct ? "#b8410c" : n.kind === "group" ? "#0b0b0c" : "#57534c"}
                style={{ pointerEvents: "none", paintOrder: "stroke", stroke: "#fafaf9", strokeWidth: 3, strokeLinejoin: "round" }}>
                {n.label}
              </text>
            );
          })}
        </svg>

        <div style={{ position: "absolute", top: 10, left: 10, right: 10, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, pointerEvents: "none" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 3, padding: "3px 5px", borderRadius: 10, background: "rgba(250,250,249,0.9)", border: "1px solid #d8d4cb", pointerEvents: "auto" }}>
            <button className="btn btn-ghost btn-xs" onClick={() => setZoom(1)}>сбросить вид</button>
            <button className="btn btn-ghost btn-xs" onClick={() => setLabels((v) => !v)}>подписи: {labels ? "все" : "при наведении"}</button>
            <button className="btn btn-ghost btn-xs" onClick={() => setGroupsOn((v) => !v)}>группы: {groupsOn ? "вкл" : "выкл"}</button>
          </div>
          <span className="mono" style={{ fontSize: 10, color: "#8d8a83", background: "rgba(250,250,249,0.75)", padding: "2px 6px", borderRadius: 8 }}>
            цвет — ветвь верхнего уровня · {classes.length} классов · {rels.length} связей{groupsOn ? " · " + groups.length + " групп" : ""}
          </span>
        </div>
      </div>
    </div>
  );
}
