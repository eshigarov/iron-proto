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

export default function OntologyCloud3D({ classes, groups, isA, rels, sel, onSelect, kinds }: {
  classes: C[]; groups: G[]; isA: Record<string, string>; rels: R[]; sel: string | null;
  onSelect: (id: string | null) => void; kinds: Set<RelKind>;
}) {
  const cv = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const yaw = useRef(0.6), pitch = useRef(0.32), zoom = useRef(1), auto = useRef(true);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(0);
  const wasAuto = useRef(true);
  const showLabels = useRef(false);
  const proj = useRef<{ id: string; x: number; y: number; z: number; r: number }[]>([]);
  const drawRef = useRef<() => void>(() => {});
  const selRef = useRef(sel), hover = useRef<string | null>(null);
  const [ui, setUi] = useState({ labels: false, auto: true });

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
    groups.forEach((g) => out.push({ id: g.id, label: g.label, kind: "group", branch: branchOf(g.id), deg: 2 }));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classes, groups, deg]);

  const links: Lk[] = useMemo(() => {
    const out: Lk[] = [];
    rels.forEach((r) => out.push({ s: r.s, t: r.t, kind: "rel", rel: r.rel }));
    (Object.entries(isA) as [string, string][]).forEach(([c, p]) => out.push({ s: p, t: c, kind: "isa" }));
    groups.forEach((g) => { if (g.parent) out.push({ s: g.parent, t: g.id, kind: "isa" }); });
    return out;
  }, [rels, isA, groups]);

  const pos = useMemo(() => {
    const N = nodes.length;
    const idx = new Map(nodes.map((n, i) => [n.id, i]));
    const x = new Float64Array(N), y = new Float64Array(N), z = new Float64Array(N);
    const vx = new Float64Array(N), vy = new Float64Array(N), vz = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const a = i * 2.399963;
      const rr = 40 + Math.sqrt(i) * 22;
      x[i] = Math.cos(a) * rr;
      z[i] = Math.sin(a) * rr;
      y[i] = ((i * 37) % 61 - 30) * 1.6;
    }
    const E = links
      .map((l) => ({ a: idx.get(l.s), b: idx.get(l.t), w: l.kind === "rel" ? 1 : 0.55 }))
      .filter((e): e is { a: number; b: number; w: number } => e.a !== undefined && e.b !== undefined);
    const K = 62;
    const ITER = 230;
    for (let it = 0; it < ITER; it++) {
      const cool = 1 - it / ITER;
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          let dx = x[j] - x[i], dy = y[j] - y[i], dz = z[j] - z[i];
          let d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < 16) { dx += 0.3; dy += 0.2; dz += 0.25; d2 += 16; }
          const f = 5200 / d2;
          const inv = f / Math.sqrt(d2);
          vx[i] -= dx * inv; vy[i] -= dy * inv; vz[i] -= dz * inv;
          vx[j] += dx * inv; vy[j] += dy * inv; vz[j] += dz * inv;
        }
      }
      for (const e of E) {
        const dx = x[e.b] - x[e.a], dy = y[e.b] - y[e.a], dz = z[e.b] - z[e.a];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        const f = ((d - K * e.w) * 0.04) / d;
        vx[e.a] += dx * f; vy[e.a] += dy * f; vz[e.a] += dz * f;
        vx[e.b] -= dx * f; vy[e.b] -= dy * f; vz[e.b] -= dz * f;
      }
      for (let i = 0; i < N; i++) {
        vx[i] -= x[i] * 0.004; vy[i] -= y[i] * 0.004; vz[i] -= z[i] * 0.004;
        vx[i] *= 0.7; vy[i] *= 0.7; vz[i] *= 0.7;
        x[i] += vx[i] * cool; y[i] += vy[i] * cool; z[i] += vz[i] * cool;
      }
    }
    const m = new Map<string, { x: number; y: number; z: number }>();
    for (let i = 0; i < N; i++) m.set(nodes[i].id, { x: x[i], y: y[i], z: z[i] });
    return m;
  }, [nodes, links]);

  drawRef.current = draw;
  useEffect(() => { selRef.current = sel; draw(); }, [sel, nodes, links, kinds, ui]);

  function draw() {
    const c = cv.current, el = box.current;
    if (!c || !el) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = el.clientWidth, H = el.clientHeight || 560;
    c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px";
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    const cyw = Math.cos(yaw.current), syw = Math.sin(yaw.current);
    const cp = Math.cos(pitch.current), sp = Math.sin(pitch.current);
    const D = 1500, F0 = 1150;
    type It = { n: Nd; q: { x: number; y: number; z: number; s: number } };
    const raw: It[] = [];
    for (const n of nodes) {
      const p = pos.get(n.id);
      if (!p) continue;
      const x1 = p.x * cyw - p.z * syw;
      const z1 = p.x * syw + p.z * cyw;
      const y2 = p.y * cp - z1 * sp;
      const z2 = p.y * sp + z1 * cp;
      const f = F0 / (D + z2);
      raw.push({ n, q: { x: x1 * f, y: y2 * f, z: z2, s: f } });
    }
    if (!raw.length) return;
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const it of raw) {
      minX = Math.min(minX, it.q.x); maxX = Math.max(maxX, it.q.x);
      minY = Math.min(minY, it.q.y); maxY = Math.max(maxY, it.q.y);
    }
    const fit = Math.min((W - 80) / Math.max(1, maxX - minX), (H - 80) / Math.max(1, maxY - minY)) * zoom.current;
    const cx0 = (minX + maxX) / 2, cy0 = (minY + maxY) / 2;
    const list = raw.map((it) => ({
      n: it.n,
      q: { x: W / 2 + (it.q.x - cx0) * fit, y: H / 2 + (it.q.y - cy0) * fit, z: it.q.z, s: it.q.s * fit, r: 0 },
    })).sort((a, b) => b.q.z - a.q.z);
    const byId = new Map(list.map((it) => [it.n.id, it.q]));

    const active = hover.current ?? selRef.current;
    const near = new Set<string>();
    if (active) {
      near.add(active);
      links.forEach((l) => { if (l.s === active) near.add(l.t); else if (l.t === active) near.add(l.s); });
    }

    for (const l of links) {
      const isa = l.kind === "isa";
      if (!isa && l.rel && !kinds.has(relKind(l.rel))) continue;
      const a = byId.get(l.s), b = byId.get(l.t);
      if (!a || !b) continue;
      const on = !!active && (l.s === active || l.t === active);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.strokeStyle = on ? "#ff5a1f" : isa ? "rgba(120,130,140,0.30)" : "rgba(110,120,130,0.55)";
      g.globalAlpha = active ? (on ? 0.95 : 0.14) : isa ? 0.7 : 0.85;
      g.lineWidth = on ? 1.6 : isa ? 0.6 : 0.85;
      g.setLineDash(isa ? [2, 3] : []);
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    }

    proj.current = [];
    for (const it of list) {
      const n = it.n, q = it.q;
      const rad = Math.max(2.6, (n.kind === "group" ? 7.5 : 3 + n.deg * 0.45) * q.s * 1.05);
      q.r = rad;
      const isSel = selRef.current === n.id, isHov = hover.current === n.id;
      const dim = !!active && !near.has(n.id);
      g.globalAlpha = dim ? 0.25 : 1;
      if (isSel) {
        g.beginPath(); g.arc(q.x, q.y, rad + 5, 0, Math.PI * 2);
        g.strokeStyle = "#ff5a1f"; g.lineWidth = 1.5; g.stroke();
      }
      g.beginPath(); g.arc(q.x, q.y, rad, 0, Math.PI * 2);
      g.fillStyle = isSel ? "#ff5a1f" : n.id === "entity" ? "#0b0b0c" : BRANCH_COL[n.branch] ?? "#8a8175";
      g.fill();
      g.lineWidth = n.kind === "group" ? 1.6 : 0.9; g.strokeStyle = "#fff"; g.stroke();
      g.globalAlpha = 1;
      proj.current.push({ id: n.id, x: q.x, y: q.y, z: q.z, r: rad });
    }

    // подписи
    g.font = "9.6px Onest, system-ui, sans-serif";
    g.textBaseline = "middle";
    const placed: { x: number; y: number; w: number; h: number; own?: string }[] = [];
    for (const it of list) placed.push({ x: it.q.x - it.q.r - 2, y: it.q.y - it.q.r - 2, w: it.q.r * 2 + 4, h: it.q.r * 2 + 4, own: it.n.id });
    for (const it of list) {
      const { n, q } = it;
      const isAct = n.id === selRef.current || n.id === hover.current;
      const isGrp = n.kind === "group";
      if (!showLabels.current && !isAct && !near.has(n.id) && !isGrp) continue;
      if (isGrp && !showLabels.current && !isAct && !!active && !near.has(n.id)) continue;
      const dim = !!active && !near.has(n.id);
      let dx = q.x - W / 2, dy = q.y - H / 2;
      const dl = Math.hypot(dx, dy) || 1;
      dx /= dl; dy /= dl;
      const tw = g.measureText(n.label).width;
      let px = q.x + dx * (q.r + 6), py = q.y + dy * (q.r + 6);
      const align: CanvasTextAlign = dx > 0.25 ? "left" : dx < -0.25 ? "right" : "center";
      const bx = align === "left" ? px : align === "right" ? px - tw : px - tw / 2;
      const hit = placed.some((pt) => pt.own !== n.id && !(bx + tw < pt.x || pt.x + pt.w < bx || py - 6 < pt.y || pt.y + pt.h < py - 6));
      if (hit && !isAct && !isGrp) continue;
      placed.push({ x: bx, y: py - 6, w: tw, h: 12, own: n.id });
      g.globalAlpha = dim ? 0.2 : isAct ? 1 : 0.88;
      g.textAlign = align;
      g.lineWidth = 3.4; g.strokeStyle = "#fafaf9";
      g.strokeText(n.label, px, py);
      g.fillStyle = isAct ? "#0b0b0c" : n.kind === "group" ? "#1c1917" : "#57534c";
      g.fillText(n.label, px, py);
    }
    g.globalAlpha = 1;
    (window as any).__onto3d = proj.current;
  }

  useEffect(() => {
    draw();
    let raf = 0;
    const loop = () => {
      if (auto.current) { yaw.current += 0.0022; drawRef.current(); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); };
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom.current = Math.max(0.5, Math.min(2.8, zoom.current * (e.deltaY < 0 ? 1.08 : 0.93)));
      draw();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const pick = (e: React.MouseEvent) => {
    const r = cv.current!.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (moved.current > 6) return;
    const hit = proj.current.filter((p) => Math.hypot(p.x - x, p.y - y) <= p.r + 6).sort((a, b) => b.z - a.z)[0];
    if (hit) { onSelect(hit.id); return; }
    auto.current = !auto.current;
    setUi((u) => ({ ...u, auto: auto.current }));
  };

  const autoOn = (v: boolean) => { auto.current = v; setUi((u) => ({ ...u, auto: v })); };

  return (
    <div>
      <div ref={box} style={{ position: "relative", height: 620, cursor: "grab", userSelect: "none", overflow: "hidden", background: "#fafaf9", borderRadius: 12, border: "1px solid var(--color-line)" }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; moved.current = 0; wasAuto.current = auto.current; auto.current = false; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerUp={() => { drag.current = null; auto.current = wasAuto.current; }}
        onClick={(e) => pick(e)}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d) {
            moved.current += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y);
            yaw.current += (e.clientX - d.x) * 0.006;
            pitch.current = Math.max(-1.2, Math.min(1.2, pitch.current + (e.clientY - d.y) * 0.004));
            drag.current = { x: e.clientX, y: e.clientY };
            draw();
            return;
          }
          const r = cv.current!.getBoundingClientRect();
          const x = e.clientX - r.left, y = e.clientY - r.top;
          const hit = proj.current.filter((p) => Math.hypot(p.x - x, p.y - y) <= p.r + 5).sort((a, b) => b.z - a.z)[0];
          if ((hit?.id || null) !== (hover.current || null)) { hover.current = hit?.id || null; draw(); }
        }}
      >
        <canvas ref={cv} style={{ display: "block" }} />
        <div onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}
          style={{ position: "absolute", top: 10, left: 10, right: 10, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 2, padding: "3px 4px", borderRadius: 10, background: "rgba(250,250,249,0.9)", border: "1px solid #d8d4cb" }}>
            <button type="button" className="btn btn-ghost btn-xs" title="вращать" aria-label="play"
              onClick={() => autoOn(true)}
              style={{ padding: "2px 7px", lineHeight: 1.1, background: ui.auto ? "#ff5a1f" : "transparent", color: ui.auto ? "#140800" : "#57534c" }}>▶</button>
            <button type="button" className="btn btn-ghost btn-xs" title="пауза (или клик по полю)" aria-label="pause"
              onClick={() => autoOn(false)}
              style={{ padding: "2px 7px", lineHeight: 1.1, background: !ui.auto ? "#ff5a1f" : "transparent", color: !ui.auto ? "#140800" : "#57534c" }}>⏸</button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 2, padding: "3px 4px", borderRadius: 10, background: "rgba(250,250,249,0.9)", border: "1px solid #d8d4cb" }}>
            <button type="button" className="btn btn-ghost btn-xs" title="сбросить вид" aria-label="reset view"
              onClick={() => { yaw.current = 0.6; pitch.current = 0.32; zoom.current = 1; hover.current = null; onSelect(null); draw(); }} style={{ padding: "2px 7px" }}>↺</button>
            <button type="button" className="btn btn-ghost btn-xs" title="подписи: все / при наведении"
              onClick={() => { showLabels.current = !showLabels.current; setUi((u) => ({ ...u, labels: showLabels.current })); draw(); }}
              style={{ padding: "2px 8px", background: ui.labels ? "#fff1e8" : "transparent", color: ui.labels ? "#b8410c" : "#57534c" }}>Aa</button>
          </div>
        </div>
      </div>
    </div>
  );
}
