import { useEffect, useMemo, useRef, useState } from 'react';
import { Card } from './ui';
import { CLASSES as MINE_CLASSES } from '../data/ontology';

function Panel({ title, extra, children }: { title?: React.ReactNode; extra?: React.ReactNode; children?: React.ReactNode }) {
  return <Card title={title} extra={extra}>{children as React.ReactNode}</Card>;
}
import {
  MEMORY_END, MEMORY_NODES, MEMORY_START, TOPICS, dayMs, fmtDay, fmtLong, memoryScope, topicColor, type MemNode,
} from '../data/memoryData';

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
};

type V3 = { x: number; y: number; z: number };
type Edge = { s: string; t: string; kind: 'tree' | 'cross' };
type Scope = 'sem' | 'epi';

const nodeById = new Map(MEMORY_NODES.map((n) => [n.id, n]));

// Обратная связь памяти к онтологии: префикс записи → класс.
const MEM_PREFIX_CLASS: Record<string, string> = {
  a: 'equipment', ak: 'equipment', e: 'failure', d: 'downtime', w: 'workorder', t: 'ppr', s: 'shift',
  bl: 'blast', h: 'haulcycle', q: 'assay', gb: 'block', gg: 'drillhole', f: 'lossflow', dec: 'decision',
  r: 'standard', fl: 'flow', c: 'contour', g: 'blockmodel',
};
function classOfMem(id: string): string | null {
  if (id.startsWith('g:st')) return 'stratum';
  if (id.startsWith('g:bh')) return 'borehole';
  return MEM_PREFIX_CLASS[id.split(':')[0]] ?? null;
}

function buildEdges(): Edge[] {
  const idx = new Set(MEMORY_NODES.map((n) => n.id));
  const map = new Map<string, Edge>();
  for (const n of MEMORY_NODES) {
    if (n.parent) {
      const k = [n.parent, n.id].sort().join('~');
      map.set(k, { s: n.parent, t: n.id, kind: 'tree' });
    }
  }
  for (const n of MEMORY_NODES) {
    for (const l of n.links) {
      if (!idx.has(l)) continue;
      const k = [n.id, l].sort().join('~');
      if (!map.has(k)) map.set(k, { s: n.id, t: l, kind: 'cross' });
    }
  }
  return [...map.values()];
}

function simulate(nodes: MemNode[], edges: Edge[], dim: 2 | 3): Map<string, V3> {
  const N = nodes.length;
  if (N > 320) {
    // Быстрая радиальная раскладка по темам (для больших графов памяти)
    const out = new Map<string, V3>();
    const topics = Array.from(new Set(nodes.filter((n) => n.id !== 'root').map((n) => n.topic)));
    const groups = new Map<string, MemNode[]>();
    topics.forEach((t) => groups.set(t, []));
    nodes.forEach((n) => { if (n.id !== 'root') groups.get(n.topic)!.push(n); });
    out.set('root', { x: 0, y: 0, z: 0 });
    topics.forEach((t, ti) => {
      const arr = groups.get(t)!;
      const center = (ti / topics.length) * Math.PI * 2 + 0.3;
      const span = (Math.PI * 2 / topics.length) * 0.82;
      arr.forEach((n, i) => {
        const frac = (i + 0.5) / arr.length;
        const ang = center + (frac - 0.5) * span;
        const r = 70 + 46 * Math.sqrt(i + 1);
        const jitter = (hash(n.id) - 0.5) * 22;
        out.set(n.id, {
          x: Math.cos(ang) * (r + jitter),
          y: Math.sin(ang) * (r + jitter),
          z: dim === 3 ? (hash(n.id + 'z') - 0.5) * 160 : 0,
        });
      });
    });
    return out;
  }
  const index = new Map(nodes.map((n, i) => [n.id, i]));
  const pos: V3[] = nodes.map((n) => {
    const a = hash(n.id) * Math.PI * 2;
    const r = 40 + hash(n.id + 'a') * 140;
    return {
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      z: dim === 3 ? (hash(n.id + 'b') - 0.5) * 180 : 0,
    };
  });
  const vel: V3[] = nodes.map(() => ({ x: 0, y: 0, z: 0 }));
  const eIdx = edges.map((e) => ({ a: index.get(e.s)!, b: index.get(e.t)!, kind: e.kind })).filter((e) => e.a != null && e.b != null);
  const ITER = N > 900 ? 22 : N > 350 ? 55 : 480;
  for (let it = 0; it < ITER; it++) {
    const cool = 1 - (it / ITER) * 0.9;
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        let dx = pos[i].x - pos[j].x;
        let dy = pos[i].y - pos[j].y;
        let dz = dim === 3 ? pos[i].z - pos[j].z : 0;
        let d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 4) { d2 = 4; dx += 0.3; dy += 0.2; }
        const d = Math.sqrt(d2);
        const f = 3200 / d2;
        const ux = dx / d, uy = dy / d, uz = dz / d;
        vel[i].x += ux * f; vel[i].y += uy * f; if (dim === 3) vel[i].z += uz * f;
        vel[j].x -= ux * f; vel[j].y -= uy * f; if (dim === 3) vel[j].z -= uz * f;
      }
    }
    for (const e of eIdx) {
      const a = pos[e.a], b = pos[e.b];
      const dx = b.x - a.x, dy = b.y - a.y, dz = dim === 3 ? b.z - a.z : 0;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.01;
      const target = e.kind === 'tree' ? 64 : 130;
      const k = e.kind === 'tree' ? 0.022 : 0.0065;
      const f = (d - target) * k;
      const ux = dx / d, uy = dy / d, uz = dz / d;
      vel[e.a].x += ux * f; vel[e.a].y += uy * f; if (dim === 3) vel[e.a].z += uz * f;
      vel[e.b].x -= ux * f; vel[e.b].y -= uy * f; if (dim === 3) vel[e.b].z -= uz * f;
    }
    for (let i = 0; i < N; i++) {
      vel[i].x -= pos[i].x * 0.0045;
      vel[i].y -= pos[i].y * 0.0045;
      if (dim === 3) vel[i].z -= pos[i].z * 0.0045;
    }
    for (let i = 0; i < N; i++) {
      vel[i].x *= 0.78; vel[i].y *= 0.78; if (dim === 3) vel[i].z *= 0.78;
      pos[i].x += vel[i].x * cool;
      pos[i].y += vel[i].y * cool;
      if (dim === 3) pos[i].z += vel[i].z * cool;
    }
  }
  const out = new Map<string, V3>();
  nodes.forEach((n, i) => out.set(n.id, { x: pos[i].x, y: pos[i].y, z: pos[i].z }));
  return out;
}

const SCOPE_TEXT: Record<Scope, { label: string; hint: string }> = {
  sem: { label: 'Семантическая', hint: 'устойчивые факты домена: агрегаты, уставки, запасы, регламенты' },
  epi: { label: 'Эпизодическая', hint: 'что происходило и что решили: отказы, RCA, наряды, поручения' },
};

export function MemoryTree() {
  const light = true;
  const allEdges = useMemo(buildEdges, []);
  const [scope, setScope] = useState<Scope>(() => { const m = new URLSearchParams(window.location.search).get('mem'); const n = m ? nodeById.get(m) : null; return n && memoryScope(n) === 'epi' ? 'epi' : 'sem'; });

  const pool = useMemo(() => MEMORY_NODES.filter((n) => n.id === 'root' || memoryScope(n) === scope), [scope]);
  const poolIds = useMemo(() => new Set(pool.map((n) => n.id)), [pool]);
  const edges = useMemo(() => allEdges.filter((e) => poolIds.has(e.s) && poolIds.has(e.t)), [allEdges, poolIds]);
  const degree = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of edges) {
      m.set(e.s, (m.get(e.s) ?? 0) + 1);
      m.set(e.t, (m.get(e.t) ?? 0) + 1);
    }
    return m;
  }, [edges]);
  const [mode, setMode] = useState<'2d' | '3d'>('2d');
  const sim2d = useMemo(() => (mode === '2d' ? simulate(pool, edges, 2) : new Map<string, V3>()), [pool, edges, mode]);
  const sim3d = useMemo(() => (mode === '3d' ? simulate(pool, edges, 3) : new Map<string, V3>()), [pool, edges, mode]);
  const order = useMemo(
    () => [...pool].sort((a, b) => (a.id === 'root' ? -1 : b.id === 'root' ? 1 : dayMs(a.at) - dayMs(b.at))).map((n) => n.id),
    [pool],
  );
  const counts = useMemo(() => ({
    sem: MEMORY_NODES.filter((n) => n.id === 'root' || memoryScope(n) === 'sem').length,
    epi: MEMORY_NODES.filter((n) => n.id === 'root' || memoryScope(n) === 'epi').length,
  }), []);

  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<'2d' | '3d'>('2d');
  const yaw = useRef(0.62);
  const pitch = useRef(0.28);
  const zoom3 = useRef(1);
  const zoom2 = useRef(1);
  const pan = useRef({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const initMem = useRef<string | null>(typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('mem') : null);
  const [sel, setSel] = useState<string | null>(() => (initMem.current && nodeById.has(initMem.current) ? initMem.current : null));
  const selRef = useRef<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const hoverRef = useRef<string | null>(null);
  const lightRef = useRef(false);
  const [labelsAll, setLabelsAll] = useState(false);
  const labelsRef = useRef(false);
  const [auto, setAuto] = useState(true);
  const autoRef = useRef(true);
  const [playing, setPlaying] = useState(false);
  const [reveal, setReveal] = useState(MEMORY_NODES.length);
  const revealRef = useRef(MEMORY_NODES.length);
  const bornRef = useRef<Map<string, number>>(new Map());
  const pulseUntil = useRef(0);
  const projected = useRef<{ id: string; x: number; y: number; r: number }[]>([]);
  const drawRef = useRef<() => void>(() => {});

  modeRef.current = mode;
  selRef.current = sel;
  hoverRef.current = hover;
  lightRef.current = light;
  labelsRef.current = labelsAll;
  autoRef.current = auto;
  revealRef.current = reveal;

  useEffect(() => {
    setPlaying(false);
    if (initMem.current && nodeById.has(initMem.current)) { setSel(initMem.current); initMem.current = null; } else setSel(null);
    bornRef.current = new Map();
    pulseUntil.current = 0;
    zoom2.current = 1; pan.current = { x: 0, y: 0 };
    zoom3.current = 1; yaw.current = 0.62; pitch.current = 0.28;
    setReveal(pool.length);
  }, [scope, pool.length]);

  const visibleIds = useMemo(() => new Set(order.slice(0, reveal)), [order, reveal]);

  const draw = () => {
    const cv = canvas.current, st = stage.current;
    if (!cv || !st) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = st.getBoundingClientRect();
    const W = Math.max(10, Math.round(rect.width * dpr));
    const H = Math.max(10, Math.round(rect.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.scale(dpr, dpr);
    const w = W / dpr, h = H / dpr;
    const isLight = lightRef.current;
    const cs = getComputedStyle(document.documentElement);
    const col = (v: string) => cs.getPropertyValue(v).trim() || '#888';
    const dim = modeRef.current;
    const vis = visibleIds;
    const active = hoverRef.current ?? selRef.current;
    const near = new Set<string>();
    if (active) {
      near.add(active);
      for (const e of edges) {
        if (e.s === active) near.add(e.t);
        if (e.t === active) near.add(e.s);
      }
    }
    const now = performance.now();
    let anyBirth = false;
    for (const id of vis) {
      if (!bornRef.current.has(id)) { bornRef.current.set(id, now); anyBirth = true; }
    }
    if (anyBirth) pulseUntil.current = Math.max(pulseUntil.current, now + 760);
    const posAll = dim === '2d' ? sim2d : sim3d;
    type Q = { x: number; y: number; z: number; f: number };
    const proj = new Map<string, Q>();
    if (dim === '2d') {
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (const id of vis) {
        const p = posAll.get(id)!;
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      }
      const bw = Math.max(80, maxX - minX), bh = Math.max(80, maxY - minY);
      const fit = Math.min((w - 120) / bw, (h - 90) / bh);
      const sc = fit * zoom2.current;
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
      for (const id of vis) {
        const p = posAll.get(id)!;
        proj.set(id, {
          x: w / 2 + (p.x - cx) * sc + pan.current.x,
          y: h / 2 - (p.y - cy) * sc + pan.current.y,
          z: 0, f: sc,
        });
      }
    } else {
      const cy = Math.cos(yaw.current), sy = Math.sin(yaw.current);
      const cp = Math.cos(pitch.current), sp = Math.sin(pitch.current);
      const D = 1500, F0 = 1250;
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      const raw = new Map<string, Q>();
      for (const id of vis) {
        const p = posAll.get(id)!;
        const x1 = p.x * cy - p.z * sy;
        const z1 = p.x * sy + p.z * cy;
        const y2 = p.y * cp - z1 * sp;
        const z2 = p.y * sp + z1 * cp;
        const f = F0 / (D + z2);
        const q = { x: x1 * f, y: -y2 * f, z: z2, f };
        raw.set(id, q);
        minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x);
        minY = Math.min(minY, q.y); maxY = Math.max(maxY, q.y);
      }
      const bw = Math.max(80, maxX - minX), bh = Math.max(80, maxY - minY);
      const fit = Math.min((w - 100) / bw, (h - 80) / bh) * zoom3.current;
      const cx = (minX + maxX) / 2, cyy = (minY + maxY) / 2;
      for (const [id, q] of raw) {
        proj.set(id, { x: w / 2 + (q.x - cx) * fit, y: h / 2 + (q.y - cyy) * fit, z: q.z, f: q.f * fit });
      }
    }

    const bg = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, Math.max(w, h) * 0.7);
    bg.addColorStop(0, isLight ? 'rgba(91,157,255,0.05)' : 'rgba(120,150,190,0.07)');
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const edgeGrey = isLight ? 'rgba(70,90,110,0.34)' : 'rgba(170,185,200,0.24)';
    const edgeGreyDim = isLight ? 'rgba(70,90,110,0.10)' : 'rgba(170,185,200,0.07)';

    for (const e of edges) {
      if (pool.length > 600 && !active) continue;
      const a = proj.get(e.s), b = proj.get(e.t);
      if (!a || !b) continue;
      const on = active ? (e.s === active || e.t === active) : false;
      if (active) {
        ctx.strokeStyle = on ? col('--color-acid') : edgeGreyDim;
        ctx.lineWidth = on ? 1.35 : 0.7;
      } else {
        ctx.strokeStyle = edgeGrey;
        ctx.lineWidth = e.kind === 'tree' ? 0.9 : 0.7;
      }
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const list = pool.filter((n) => vis.has(n.id)).map((n) => ({ n, q: proj.get(n.id)! })).sort((a, b) => b.q.z - a.q.z);
    const out: { id: string; x: number; y: number; r: number }[] = [];
    for (const { n, q } of list) {
      const degN = degree.get(n.id) ?? 1;
      const base = 2.2 + Math.min(7.5, Math.sqrt(degN) * 1.25);
      const r = Math.max(2.2, base * (dim === '3d' ? q.f * 2.1 : 1.12));
      const isSel = selRef.current === n.id, isHov = hoverRef.current === n.id;
      const isNear = active ? near.has(n.id) : false;
      const dimmed = active ? !isNear : false;
      const color = n.id === 'root' ? (isLight ? '#4a3b24' : '#e5c78c') : topicColor(n.topic);
      const age = now - (bornRef.current.get(n.id) ?? -10000);
      const birth = age < 650 ? 1 - age / 650 : 0;
      ctx.globalAlpha = dimmed ? 0.2 : 1;
      if (birth > 0 || isSel || isHov) {
        const glowR = r * (isSel || isHov ? 4.2 : 1 + birth * 3.2);
        const g = ctx.createRadialGradient(q.x, q.y, r * 0.4, q.x, q.y, glowR);
        const c = isSel ? col('--color-acid') : color;
        g.addColorStop(0, c + (isSel ? '99' : '77'));
        g.addColorStop(1, c + '00');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(q.x, q.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = isSel ? 2 : 0.9;
      ctx.strokeStyle = isSel ? col('--color-acid') : (isLight ? 'rgba(255,255,255,0.9)' : 'rgba(8,12,18,0.85)');
      ctx.stroke();
      if (isHov && !isSel) {
        ctx.beginPath();
        ctx.arc(q.x, q.y, r + 3.2, 0, Math.PI * 2);
        ctx.strokeStyle = col('--color-ink');
        ctx.globalAlpha = 0.55;
        ctx.stroke();
      }
      out.push({ id: n.id, x: q.x, y: q.y, r });
    }
    ctx.globalAlpha = 1;
    projected.current = out;

    ctx.font = '10.5px Onest, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const byProj = new Map(out.map((o) => [o.id, o]));
    const labelIds: string[] = [];
    for (const o of out) {
      const isAct = o.id === selRef.current || o.id === hoverRef.current;
      if (isAct || labelsRef.current || (active && near.has(o.id))) labelIds.push(o.id);
    }
    labelIds.sort((a, b) => {
      const sc = (id: string) => (id === selRef.current ? 3 : id === hoverRef.current ? 2 : (degree.get(id) ?? 0));
      return sc(b) - sc(a);
    });
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    for (const id of labelIds) {
      const n = nodeById.get(id)!;
      const o = byProj.get(id)!;
      const full = n.label;
      const label = full.length > 30 ? full.slice(0, 28) + '…' : full;
      const tw = ctx.measureText(label).width;
      const isAct = id === selRef.current || id === hoverRef.current;
      let ok = false;
      for (const off of [8, 16, 26]) {
        for (const sh of [0, -12, 12, -22, 22]) {
          const onRight = o.x < w - 180;
          const tx = onRight ? o.x + o.r + off : o.x - o.r - off - tw;
          const ty = o.y + sh;
          const rc = { x: tx - 2, y: ty - 6, w: tw + 4, h: 12 };
          const hit = placed.some((p) => !(rc.x + rc.w < p.x || p.x + p.w < rc.x || rc.y + rc.h < p.y || p.y + p.h < rc.y));
          if (hit) continue;
          placed.push(rc);
          ctx.globalAlpha = active && !isAct && !near.has(id) ? 0.25 : 1;
          ctx.textAlign = 'left';
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = col('--color-paper');
          ctx.strokeText(label, tx, ty);
          ctx.fillStyle = isAct ? col('--color-ink') : col('--color-mute');
          ctx.fillText(label, tx, ty);
          ok = true;
          break;
        }
        if (ok) break;
      }
    }
    ctx.globalAlpha = 1;
    (window as unknown as { __memTree?: unknown }).__memTree = out.map((p) => ({ id: p.id, x: p.x, y: p.y, r: p.r }));
  };
  drawRef.current = draw;

  useEffect(() => {
    draw();
    const ro = new ResizeObserver(() => draw());
    if (stage.current) ro.observe(stage.current);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { draw(); }, [mode, sel, hover, light, labelsAll, reveal, scope]);

  useEffect(() => {
    const t = window.setInterval(() => {
      const now = performance.now();
      if (modeRef.current === '3d' && autoRef.current && !drag.current) {
        yaw.current += 0.0021;
        drawRef.current();
      } else if (pulseUntil.current > now) {
        drawRef.current();
      }
    }, 40);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const N = pool.length;
    const t = window.setInterval(() => {
      const cur = revealRef.current;
      if (cur >= N) { setPlaying(false); return; }
      const step = Math.max(1, Math.ceil(N / 90));
      const next = Math.min(N, cur + step);
      pulseUntil.current = performance.now() + 700;
      if (next >= N) setPlaying(false);
      setReveal(next);
    }, 105);
    return () => window.clearInterval(t);
  }, [playing, pool.length]);

  const startGrowth = () => {
    if (playing) { setPlaying(false); return; }
    if (revealRef.current >= pool.length) {
      bornRef.current = new Map();
      setReveal(1);
      setSel(null);
    }
    setPlaying(true);
  };

  const local = (e: React.PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const pick = (mx: number, my: number) => {
    let best: { id: string; r: number } | null = null, bd = 1e9;
    for (const it of projected.current) {
      const d = Math.hypot(it.x - mx, it.y - my);
      if (d <= it.r + 8 && d < bd) { best = it; bd = d; }
    }
    return best?.id ?? null;
  };

  const shown = pool.filter((n) => visibleIds.has(n.id));
  const edgeCount = edges.filter((e) => visibleIds.has(e.s) && visibleIds.has(e.t)).length;
  const shownDates = shown.map((n) => dayMs(n.at));
  const minMs = shownDates.length ? Math.min(...shownDates) : dayMs(MEMORY_START);
  const maxMs = shownDates.length ? Math.max(...shownDates) : dayMs(MEMORY_END);
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const fresh = shown.filter((n) => dayMs(n.at) > maxMs - 30 * 86400000 && n.id !== 'root').length;
  const topicCount = new Set(shown.filter((n) => n.id !== 'root').map((n) => n.topic)).size;
  const lastNode = shown.filter((n) => n.id !== 'root').sort((a, b) => dayMs(b.at) - dayMs(a.at))[0];
  const selNode: MemNode | null = sel ? nodeById.get(sel) ?? null : null;
  const selLinks = selNode ? selNode.links.map((l) => nodeById.get(l)).filter((x): x is MemNode => !!x && poolIds.has(x.id)) : [];
  const selPeers = selNode && selNode.parent && poolIds.has(selNode.parent) ? [nodeById.get(selNode.parent)!] : [];
  const topicFresh = TOPICS.map((t) => ({
    ...t,
    shown: shown.filter((n) => n.topic === t.id && n.id !== 'root').length,
    total: pool.filter((n) => n.topic === t.id && n.id !== 'root').length,
  })).filter((t) => t.total > 0);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-6">
        {[
          { l: scope === 'sem' ? 'семантических узлов' : 'эпизодических узлов', v: shown.length + ' / ' + pool.length, n: SCOPE_TEXT[scope].hint, t: '' },
          { l: 'связей', v: String(edgeCount), n: 'структурные + перекрёстные', t: '' },
          { l: 'тем', v: String(topicCount), n: 'оборудование, отказы, ТОиР…', t: '' },
          { l: 'период', v: fmtDay(iso(minMs)) + '.26 — ' + fmtDay(iso(maxMs)) + '.26', n: 'память растёт по времени', t: '' },
          { l: 'выросло за 30 дней', v: '+' + fresh, n: 'новые узлы и связи', t: 'ok' },
          { l: 'последняя запись', v: lastNode ? fmtDay(lastNode.at) : '—', n: lastNode ? lastNode.label : '', t: '' },
        ].map((k) => (
          <div key={k.l} className="panel px-3 py-2">
            <div className="text-[10px] uppercase tracking-[0.09em] text-dim">{k.l}</div>
            <div className={'mono mt-0.5 text-[17px] ' + (k.t === 'ok' ? 'text-[var(--color-ok)]' : '')}>{k.v}</div>
            <div className="mt-0.5 line-clamp-1 text-[10px] text-dim">{k.n}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-2.5 xl:grid-cols-[1fr_320px]">
        <div className="border border-line" style={{ background: 'var(--color-paper2)' }}>
          <div className="flex flex-wrap items-center gap-1.5 px-2 pt-2 pb-1.5">
            <span className="inline-flex overflow-hidden border border-line2">
              {(['sem', 'epi'] as Scope[]).map((s) => (
                <button key={s} type="button"
                  title={SCOPE_TEXT[s].hint}
                  className={'cursor-pointer px-2 py-1 text-[11px] ' + (s === 'epi' ? 'border-l border-line2 ' : '') + (scope === s ? 'bg-[var(--color-acid)] text-black' : 'text-fg')}
                  onClick={() => setScope(s)}>
                  {SCOPE_TEXT[s].label} · {counts[s]}
                </button>
              ))}
            </span>
            <span className="inline-flex overflow-hidden border border-line2">
              <button type="button"
                className={'cursor-pointer px-2 py-1 text-[11px] ' + (mode === '2d' ? 'bg-[var(--color-acid)] text-black' : 'text-fg')}
                onClick={() => setMode('2d')}>2D</button>
              <button type="button"
                className={'cursor-pointer border-l border-line2 px-2 py-1 text-[11px] ' + (mode === '3d' ? 'bg-[var(--color-acid)] text-black' : 'text-fg')}
                onClick={() => setMode('3d')}>3D</button>
            </span>
            <button type="button"
              className="cursor-pointer border border-line2 px-2 py-1 text-[11px] text-fg hover:border-[var(--color-acid)] hover:text-[var(--color-acid)]"
              onClick={startGrowth}>
              {playing ? '⏸ остановить' : reveal >= pool.length ? '▶ проиграть рост' : '▶ продолжить рост'}
            </button>
            <button type="button"
              className={'cursor-pointer border px-2 py-1 text-[11px] ' + (labelsAll ? 'border-line2 text-fg' : 'border-line text-dim')}
              onClick={() => setLabelsAll((v) => !v)}>подписи: {labelsAll ? 'все' : 'при наведении'}</button>
            {mode === '3d' && (
              <button type="button"
                className={'cursor-pointer border px-2 py-1 text-[11px] ' + (auto ? 'border-line2 text-fg' : 'border-line text-dim')}
                onClick={() => setAuto((v) => !v)}>вращение: {auto ? 'авто' : 'выкл'}</button>
            )}
            <button type="button"
              className="cursor-pointer border border-line2 px-2 py-1 text-[11px] text-fg hover:border-[var(--color-acid)] hover:text-[var(--color-acid)]"
              onClick={() => {
                if (mode === '3d') { yaw.current = 0.62; pitch.current = 0.28; zoom3.current = 1; }
                else { zoom2.current = 1; pan.current = { x: 0, y: 0 }; }
                draw();
              }}>сбросить вид</button>
            <span className="ml-auto text-[10px] text-dim">{mode === '2d' ? 'тяните — сдвиг · колесо — масштаб' : 'тяните — поворот · колесо — масштаб'}</span>
          </div>
          <div
            ref={stage}
            className="relative cursor-grab select-none overflow-hidden"
            style={{ height: 620, touchAction: 'none' }}
            onPointerDown={(e) => {
              drag.current = { x: e.clientX, y: e.clientY, moved: false };
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current) {
                const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
                if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true;
                if (modeRef.current === '2d') {
                  pan.current.x += dx; pan.current.y += dy;
                } else {
                  yaw.current += dx * 0.008;
                  pitch.current = Math.max(-0.6, Math.min(0.95, pitch.current + dy * 0.004));
                }
                drag.current.x = e.clientX; drag.current.y = e.clientY;
                draw();
              } else {
                const p = local(e);
                const id = pick(p.x, p.y);
                if (id !== hoverRef.current) setHover(id);
              }
            }}
            onPointerUp={(e) => {
              const moved = drag.current?.moved;
              drag.current = null;
              if (!moved) {
                const p = local(e);
                const id = pick(p.x, p.y);
                if (id) setSel(id);
              }
            }}
            onPointerLeave={() => { if (!drag.current && hoverRef.current) setHover(null); }}
            onWheel={(e) => {
              e.preventDefault();
              if (modeRef.current === '2d') zoom2.current = Math.max(0.5, Math.min(4, zoom2.current * (e.deltaY < 0 ? 1.09 : 0.92)));
              else zoom3.current = Math.max(0.55, Math.min(2.6, zoom3.current * (e.deltaY < 0 ? 1.09 : 0.92)));
              draw();
            }}
          >
            <canvas ref={canvas} className="block h-full w-full" />
            <div className="pointer-events-none absolute left-3 top-2 max-w-[250px]">
              <div className="text-[10px] uppercase tracking-[0.14em] text-dim">
                {scope === 'sem' ? 'семантическая память' : 'эпизодическая память'}
              </div>
              <div className="text-[11px] text-muted">{SCOPE_TEXT[scope].hint}</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <Panel title={scope === 'sem' ? 'Семантическая память' : 'Эпизодическая память'} extra={<span className="text-[10px] text-dim">{shown.length} узлов</span>}>
            <div className="flex flex-col gap-1.5">
              {topicFresh.map((t) => (
                <div key={t.id} className="flex items-center gap-2">
                  <i className="inline-block h-[8px] w-[8px] rounded-full" style={{ background: t.color }} />
                  <span className="w-[86px] text-[11px] text-fg">{t.label}</span>
                  <div className="h-[5px] flex-1 overflow-hidden rounded-full" style={{ background: 'var(--color-line)' }}>
                    <div className="h-full rounded-full" style={{ width: (t.total ? (t.shown / t.total) * 100 : 0) + '%', background: t.color }} />
                  </div>
                  <span className="mono w-[42px] text-right text-[10px] text-muted">{t.shown}/{t.total}</span>
                </div>
              ))}
            </div>
            <div className="mt-2 text-[10px] leading-relaxed text-dim">
              {scope === 'sem'
                ? 'Устойчивые факты домена: агрегаты, уставки, запасы, показатели, регламенты. Каждый узел — с датой и источником, привязан к агрегату или правилу, а не к диалогу.'
                : 'Что происходило и что решили: отказы, RCA-разборы, наряды, поручения с владельцем и сроком. Эпизоды привязаны к тем же агрегатам, что и семантические факты.'}
            </div>
          </Panel>

          {selNode ? (
            <Panel title="Запись памяти" extra={<span className={'chip ' + (selNode.kind === 'решение' || selNode.kind === 'событие' ? 'ok' : selNode.kind === 'правило' ? 'acc' : selNode.kind === 'факт' ? 'warn' : 'dim')}>{selNode.kind}</span>}>
              <div className="text-[14px] font-semibold text-fg">{selNode.label}</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-dim">
                <i className="inline-block h-[7px] w-[7px] rounded-full" style={{ background: topicColor(selNode.topic) }} />
                {TOPICS.find((t) => t.id === selNode.topic)?.label} · {fmtLong(selNode.at)} 2026
                <span className={'chip ' + (memoryScope(selNode) === 'sem' ? 'acc' : 'warn')}>{memoryScope(selNode) === 'sem' ? 'семантика' : 'эпизод'}</span>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-muted">{selNode.note}</p>
              <div className="mt-2 flex items-center gap-1.5 text-[10px] text-dim">
                <span className="uppercase tracking-[0.08em]">источник</span>
                <span className="border border-line px-1.5 py-0.5 text-[10px] text-fg">{selNode.src}</span>
              </div>
              {(() => {
                const cid = selNode.cls ?? classOfMem(selNode.id);
                const cl = cid ? MINE_CLASSES.find((x) => x.id === cid) : null;
                return cl ? (
                  <a className="mt-2 inline-flex items-center gap-1 border border-line px-1.5 py-0.5 text-[10px] text-muted hover:border-[var(--color-acid)] hover:text-[var(--color-acid)]"
                    href={'?part=onto&tab=ontology'}>Класс онтологии · {cl.label} →</a>
                ) : null;
              })()}
              {(selLinks.length > 0 || selPeers.length > 0) && (
                <div className="mt-2.5">
                  <div className="text-[10px] uppercase tracking-[0.08em] text-dim">связано</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {[...selPeers, ...selLinks].filter((v, i, arr) => arr.findIndex((x) => x.id === v.id) === i && v.id !== selNode.id).map((l) => (
                      <button key={l.id} type="button"
                        className="cursor-pointer border border-line px-1.5 py-0.5 text-[10px] text-muted hover:border-[var(--color-acid)] hover:text-[var(--color-acid)]"
                        onClick={() => setSel(l.id)}>{l.label}</button>
                    ))}
                  </div>
                </div>
              )}
            </Panel>
          ) : (
            <Panel title="Запись памяти">
              <div className="text-[11px] text-dim">Нажмите на любой узел графа — покажу факт, дату, источник и с чем он связан.</div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

export default MemoryTree;
