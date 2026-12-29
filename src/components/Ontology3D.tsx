import { useEffect, useMemo, useRef, useState } from "react";

type N = { id: string; label: string; lane: number; weight: number };
type L = { s: string; t: string; rel?: string };

const LANE_COL = ["#8a8175", "#5b9dff", "#a78bfa", "#f2a93b", "#22d3ee", "#ef5350", "#38c98f", "#8ed6a2", "#e879f9", "#c4b5fd", "#f59e0b", "#6b7079", "#3b82f6", "#84cc16"];

type Pt = { id: string; x: number; y: number; z: number; d: number };
type Q = { x: number; y: number; z: number; s: number; r: number };

export default function Ontology3D({ nodes, links, rels = [], rootId: rootProp, sel, onSelect }: {
  nodes: N[]; links: L[]; rels?: L[]; rootId?: string; lanes?: string[]; sel: string | null; onSelect: (id: string | null) => void;
}) {
  const cv = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const yaw = useRef(0.55), pitch = useRef(0.5), zoom = useRef(1), auto = useRef(true);
  const showAll = useRef(true);
  const showLabels = useRef(true);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const wasAuto = useRef(true);
  const moved = useRef(0);
  const proj = useRef<{ id: string; x: number; y: number; z: number; r: number }[]>([]);
  const selRef = useRef(sel), hover = useRef<string | null>(null);
  const [ui, setUi] = useState({ all: true, labels: true, auto: true });

  const degree = useMemo(() => {
    const m = new Map<string, number>();
    links.forEach((l) => { m.set(l.s, (m.get(l.s) ?? 0) + 1); m.set(l.t, (m.get(l.t) ?? 0) + 1); });
    return m;
  }, [links]);

  // Раскладка как в mining-proto: дерево BFS от корня, ярус = глубина
  const { pts, depth, rootId, treeEdges } = useMemo(() => {
    const ids = new Set(nodes.map((n) => n.id));
    const valid = links.filter((l) => ids.has(l.s) && ids.has(l.t));
    const adj = new Map<string, string[]>();
    nodes.forEach((n) => adj.set(n.id, []));
    valid.forEach((l) => { adj.get(l.s)!.push(l.t); adj.get(l.t)!.push(l.s); });
    const seen = new Set<string>();
    const comps: string[][] = [];
    for (const n of nodes) {
      if (seen.has(n.id)) continue;
      const q = [n.id]; seen.add(n.id);
      for (let i = 0; i < q.length; i++) for (const v of adj.get(q[i]) ?? []) if (!seen.has(v)) { seen.add(v); q.push(v); }
      comps.push(q);
    }
    comps.sort((a, b) => b.length - a.length);
    const root = rootProp && ids.has(rootProp) ? rootProp : (comps[0] ?? [nodes[0]?.id]).reduce((best, id) => ((degree.get(id) ?? 0) > (degree.get(best) ?? 0) ? id : best), comps[0][0]);
    const d = new Map<string, number>([[root, 0]]);
    const par = new Map<string, string | null>([[root, null]]);
    const order = [root];
    for (let i = 0; i < order.length; i++) {
      const u = order[i];
      for (const v of adj.get(u) ?? []) {
        if (!d.has(v)) { d.set(v, (d.get(u) ?? 0) + 1); par.set(v, u); order.push(v); }
      }
    }
    const maxD = Math.max(0, ...Array.from(d.values()));
    nodes.forEach((n) => { if (!d.has(n.id)) { d.set(n.id, maxD + 1); par.set(n.id, null); } });
    const ks = new Map<string, string[]>();
    nodes.forEach((n) => ks.set(n.id, []));
    nodes.forEach((n) => { const p = par.get(n.id); if (p) ks.get(p)!.push(n.id); });
    const leaves = new Map<string, number>();
    const count = (id: string): number => {
      const arr = ks.get(id) ?? [];
      if (!arr.length) { leaves.set(id, 1); return 1; }
      const c = arr.reduce((s, k) => s + count(k), 0);
      leaves.set(id, c);
      return c;
    };
    count(root);
    const R = [0, 135, 285, 415, 510, 590, 660, 720, 775, 825, 870];
    const out = new Map<string, Pt>();
    const place = (id: string, a0: number, a1: number) => {
      const dd = d.get(id) ?? 0;
      const a = (a0 + a1) / 2;
      const r = R[Math.min(dd, R.length - 1)];
      out.set(id, { id, x: Math.cos(a) * r, z: Math.sin(a) * r, y: dd * 102 - (maxD * 102) / 2 + 30, d: dd });
      const arr = ks.get(id) ?? [];
      const total = leaves.get(id) || 1;
      let cur = a0;
      for (const k of arr) {
        const w = ((leaves.get(k) || 1) / total) * (a1 - a0);
        place(k, cur, cur + w);
        cur += w;
      }
    };
    place(root, 0, Math.PI * 2);
    // классы вне основной компоненты — отдельные малые деревья
    const extras = comps.slice(1);
    extras.forEach((comp, ci) => {
      const er = comp.reduce((best, id) => ((degree.get(id) ?? 0) > (degree.get(best) ?? 0) ? id : best), comp[0]);
      const ed = new Map<string, number>([[er, 0]]);
      const epar = new Map<string, string | null>([[er, null]]);
      const eo = [er];
      for (let i = 0; i < eo.length; i++) {
        const u = eo[i];
        for (const v of adj.get(u) ?? []) if (!ed.has(v) && comp.includes(v)) { ed.set(v, (ed.get(u) ?? 0) + 1); epar.set(v, u); eo.push(v); }
      }
      const a = 0.18 * Math.PI + ci * 0.12 * Math.PI;
      comp.forEach((id) => {
        const dd = ed.get(id) ?? 0;
        const r = 760 + dd * 110;
        out.set(id, { id, x: Math.cos(a) * r, z: Math.sin(a) * r, y: -330 + dd * 110 + ci * 120, d: (d.get(id) ?? maxD + 1) });
      });
    });
    const tree = new Set<number>();
    valid.forEach((l, i) => { if (par.get(l.t) === l.s || par.get(l.s) === l.t) tree.add(i); });
    return { pts: out, depth: d, rootId: root, treeEdges: tree };
  }, [nodes, links, degree]);

  useEffect(() => { selRef.current = sel; draw(); }, [sel, nodes, links]);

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
    const D = 1250, F0 = 1000;
    type RawItem = { n: N; q: { x: number; y: number; z: number; s: number } };
    const raw: RawItem[] = [];
    for (const n of nodes) {
      const p = pts.get(n.id);
      if (!p) continue;
      const x1 = p.x * cyw - p.z * syw;
      const z1 = p.x * syw + p.z * cyw;
      const y2 = p.y * cp - z1 * sp;
      const z2 = p.y * sp + z1 * cp;
      const f = F0 / (D + z2);
      raw.push({ n, q: { x: x1 * f, y: y2 * f, z: z2, s: f } });
    }
    g.font = "9.8px Onest, system-ui, sans-serif";
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const it of raw) {
      const wl = g.measureText(it.n.label).width + 14;
      if (it.q.x >= 0) maxX = Math.max(maxX, it.q.x + wl);
      if (it.q.x <= 0) minX = Math.min(minX, it.q.x - wl);
      minY = Math.min(minY, it.q.y - 34);
      maxY = Math.max(maxY, it.q.y + 34);
    }
    if (minX > maxX) return;
    const fit = Math.min((W - 24) / Math.max(1, maxX - minX), (H - 14) / Math.max(1, maxY - minY), 2.8) * zoom.current;
    const cx0 = (minX + maxX) / 2, cy0 = (minY + maxY) / 2;
    const list = raw.map((it) => ({
      n: it.n,
      q: { x: W / 2 + (it.q.x - cx0) * fit, y: H / 2 + (it.q.y - cy0) * fit, z: it.q.z, s: it.q.s * fit, r: 0 },
    })).sort((a, b) => b.q.z - a.q.z);

    const active = hover.current ?? selRef.current;
    const near = new Set<string>();
    if (active) {
      near.add(active);
      links.forEach((l) => { if (l.s === active) near.add(l.t); if (l.t === active) near.add(l.s); });
      rels.forEach((l) => { if (l.s === active) near.add(l.t); if (l.t === active) near.add(l.s); });
    }
    const byId = new Map(list.map((it) => [it.n.id, it.q]));

    // рёбра: таксономия (is-a) — сплошные, смысловые связи — пунктир с дугой
    const edge = (l: L, isTree: boolean) => {
      const a = byId.get(l.s), b = byId.get(l.t);
      if (!a || !b) return;
      const on = !!active && (l.s === active || l.t === active);
      g.beginPath();
      if (isTree) { g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
      else {
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const nx = mx - W / 2, ny = my - H / 2;
        const nl = Math.hypot(nx, ny) || 1;
        const bulge = 40 + Math.min(70, Math.hypot(a.x - b.x, a.y - b.y) * 0.12);
        g.moveTo(a.x, a.y);
        g.quadraticCurveTo(mx + (nx / nl) * bulge, my + (ny / nl) * bulge, b.x, b.y);
      }
      g.strokeStyle = on ? "#ff5a1f" : isTree ? "rgba(110,125,140,0.62)" : "rgba(150,160,170,0.42)";
      g.globalAlpha = active ? (on ? 0.95 : 0.22) : isTree ? 0.85 : 0.6;
      g.lineWidth = on ? 1.6 : isTree ? 1.1 : 0.75;
      g.setLineDash(isTree ? [] : [3, 3]);
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    };
    links.forEach((l) => edge(l, true));
    if (showAll.current) rels.forEach((l) => edge(l, false));

    // узлы: дальние раньше
    proj.current = [];
    for (const it of list) {
      const n = it.n, q = it.q;
      const rad = Math.max(3.2, (3.2 + (degree.get(n.id) ?? 1) * 0.62) * q.s * 1.1);
      q.r = rad;
      const isSel = selRef.current === n.id, isHov = hover.current === n.id;
      const dim = !!active && !near.has(n.id);
      g.globalAlpha = dim ? 0.28 : 1;
      if (isSel) {
        g.beginPath(); g.arc(q.x, q.y, rad + 5.5, 0, Math.PI * 2);
        g.strokeStyle = "#ff5a1f"; g.lineWidth = 1.5; g.stroke();
      }
      g.beginPath(); g.arc(q.x, q.y, rad, 0, Math.PI * 2);
      g.fillStyle = isSel ? "#ff5a1f" : LANE_COL[n.lane % LANE_COL.length];
      g.fill();
      g.lineWidth = 1; g.strokeStyle = "#fff"; g.stroke();
      if (isHov && !isSel) {
        g.beginPath(); g.arc(q.x, q.y, rad + 3, 0, Math.PI * 2);
        g.strokeStyle = "rgba(11,11,12,0.55)"; g.lineWidth = 1.1; g.globalAlpha = 0.7; g.stroke(); g.globalAlpha = 1;
      }
      g.globalAlpha = 1;
      proj.current.push({ id: n.id, x: q.x, y: q.y, z: q.z, r: rad });
    }

    // подписи: радиально наружу от центра, с разведением коллизий (как в mining-proto)
    g.font = "9.8px Onest, system-ui, sans-serif";
    g.textBaseline = "middle";
    const placed: { x: number; y: number; w: number; h: number; own?: string }[] = [];
    for (const it of list) placed.push({ x: it.q.x - it.q.r - 3, y: it.q.y - it.q.r - 3, w: it.q.r * 2 + 6, h: it.q.r * 2 + 6, own: it.n.id });
    const labelList = list.slice().sort((a, b) => {
      const pa = (a.n.id === selRef.current ? 3 : a.n.id === hover.current ? 2 : 0) + (a.n.id === rootId ? 1 : 0);
      const pb = (b.n.id === selRef.current ? 3 : b.n.id === hover.current ? 2 : 0) + (b.n.id === rootId ? 1 : 0);
      return pb - pa || (depth.get(a.n.id) ?? 0) - (depth.get(b.n.id) ?? 0);
    });
    for (const it of labelList) {
      const { n, q } = it;
      const isAct = n.id === selRef.current || n.id === hover.current;
      if (!showLabels.current && !isAct && !near.has(n.id)) continue;
      const dim = !!active && !near.has(n.id);
      let dx = q.x - W / 2, dy = q.y - H / 2;
      const dl = Math.hypot(dx, dy) || 1;
      dx /= dl; dy /= dl;
      if (n.id === rootId) { dx = 0; dy = -1; }
      const tw = g.measureText(n.label).width;
      const th = 12;
      let pickC: { ox: number; oy: number; align: CanvasTextAlign; rect: { x: number; y: number; w: number; h: number } | null } | null = null;
      for (const gap of [7, 15, 25, 37]) {
        for (const shift of [0, 12, -12, 24, -24, 36, -36, 48, -48]) {
          const ox = q.x + dx * (q.r + gap) - dy * shift;
          const oy = q.y + dy * (q.r + gap) + dx * shift;
          const align: CanvasTextAlign = dx > 0.25 ? "left" : dx < -0.25 ? "right" : "center";
          const bx = align === "left" ? ox : align === "right" ? ox - tw : ox - tw / 2;
          const rc = { x: bx - 2, y: oy - th / 2, w: tw + 4, h: th };
          const hit = placed.some((pt) => pt.own !== n.id && !(rc.x + rc.w < pt.x || pt.x + pt.w < rc.x || rc.y + rc.h < pt.y || pt.y + pt.h < rc.y));
          if (!hit) { pickC = { ox, oy, align, rect: rc }; break; }
        }
        if (pickC) break;
      }
      if (!pickC) pickC = { ox: q.x + dx * (q.r + 34), oy: q.y + dy * (q.r + 34), align: dx > 0.25 ? "left" : dx < -0.25 ? "right" : "center", rect: null };
      if (pickC.rect) placed.push({ ...pickC.rect, own: n.id });
      g.globalAlpha = dim ? 0.2 : isAct ? 1 : 0.9;
      g.textAlign = pickC.align;
      g.textBaseline = "middle";
      g.lineWidth = 3.5;
      g.strokeStyle = "#fafaf9";
      g.strokeText(n.label, pickC.ox, pickC.oy);
      g.fillStyle = isAct ? "#0b0b0c" : "#57534c";
      g.fillText(n.label, pickC.ox, pickC.oy);
    }
    g.globalAlpha = 1;
    (window as any).__onto3d = proj.current;
  }

  useEffect(() => {
    draw();
    let raf = 0;
    const loop = () => {
      if (auto.current) { yaw.current += 0.0022; draw(); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); };
  }, []);

  // Колесо мыши — только масштаб сцены, без прокрутки страницы
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      zoom.current = Math.max(0.5, Math.min(2.6, zoom.current * (e.deltaY < 0 ? 1.08 : 0.93)));
      draw();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const pick = (e: React.MouseEvent) => {
    const r = cv.current!.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (moved.current > 6) return; // это было перетаскивание, не клик
    const hit = proj.current.filter((p) => Math.hypot(p.x - x, p.y - y) <= p.r + 7).sort((a, b) => b.z - a.z)[0];
    if (hit) { onSelect(hit.id); return; }
    auto.current = !auto.current; // клик по пустому полю — пауза / снова вращение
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
            pitch.current = Math.max(-0.2, Math.min(1.15, pitch.current + (e.clientY - d.y) * 0.004));
            drag.current = { x: e.clientX, y: e.clientY };
            draw();
            return;
          }
          const r = cv.current!.getBoundingClientRect();
          const x = e.clientX - r.left, y = e.clientY - r.top;
          const hit = proj.current.filter((p) => Math.hypot(p.x - x, p.y - y) <= p.r + 4).sort((a, b) => b.z - a.z)[0];
          if ((hit?.id || null) !== (hover.current || null)) { hover.current = hit?.id || null; draw(); }
        }}
      >
        <canvas ref={cv} style={{ display: "block" }} />
        <div onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}
          style={{ position: "absolute", top: 10, left: 10, right: 10, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 3, padding: "3px 5px", borderRadius: 10, background: "rgba(250,250,249,0.88)", border: "1px solid #d8d4cb" }}>
            <button type="button" className="btn btn-ghost btn-xs" title="вращать" aria-label="play"
              onClick={() => autoOn(true)}
              style={{ padding: "2px 8px", lineHeight: 1.1, background: ui.auto ? "#ff5a1f" : "transparent", color: ui.auto ? "#140800" : "#57534c" }}>▶</button>
            <button type="button" className="btn btn-ghost btn-xs" title="пауза" aria-label="pause"
              onClick={() => autoOn(false)}
              style={{ padding: "2px 8px", lineHeight: 1.1, background: !ui.auto ? "#ff5a1f" : "transparent", color: !ui.auto ? "#140800" : "#57534c" }}>⏸</button>
            <span className="mono" style={{ fontSize: 10, color: "#8d8a83", marginLeft: 3 }}>вращение: {ui.auto ? "авто" : "выкл"}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 3, padding: "3px 5px", borderRadius: 10, background: "rgba(250,250,249,0.88)", border: "1px solid #d8d4cb" }}>
            <button className="btn btn-ghost btn-xs" onClick={() => { yaw.current = 0.55; pitch.current = 0.5; zoom.current = 1; draw(); }}>сбросить вид</button>
            <button className="btn btn-ghost btn-xs" onClick={() => { showAll.current = !showAll.current; setUi((u) => ({ ...u, all: showAll.current })); draw(); }}>связи: {ui.all ? "все · " + rels.length : "дерево · " + links.length}</button>
            <button className="btn btn-ghost btn-xs" onClick={() => { showLabels.current = !showLabels.current; setUi((u) => ({ ...u, labels: showLabels.current })); draw(); }}>подписи: {ui.labels ? "все" : "при наведении"}</button>
          </div>
          <span className="small muted" style={{ marginLeft: "auto", fontSize: 11, background: "rgba(250,250,249,0.7)", padding: "2px 6px", borderRadius: 8 }}>корень: {nodes.find((n) => n.id === rootId)?.label ?? "—"}</span>
        </div>
      </div>
    </div>
  );
}
