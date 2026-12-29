import { useEffect, useMemo, useRef } from "react";

type C = { id: string; label: string; lane: number; std: string; attrs: string; note: string };
type R = { s: string; t: string; rel: string; card: string; std: string };

const LANE_COLORS = [
  "#8a8175", "#5b9dff", "#a78bfa", "#f2a93b", "#22d3ee", "#ef5350", "#38c98f",
  "#8ed6a2", "#e879f9", "#c4b5fd", "#f59e0b", "#6b7079", "#3b82f6", "#84cc16",
];

const clamp = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export default function OntologyLanes({ classes, rels, lanes, sel, onSelect, onFocus, jumpTo }: {
  classes: C[]; rels: R[]; lanes: string[]; sel: string | null;
  onSelect: (id: string | null) => void; onFocus?: (id: string) => void; jumpTo?: number | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  const ids = useMemo(() => new Set(classes.map((c) => c.id)), [classes]);
  const links = useMemo(() => rels.filter((r) => ids.has(r.s) && ids.has(r.t)), [rels, ids]);

  const columns = useMemo(() => lanes.map((_, i) => classes.filter((c) => c.lane === i)), [classes, lanes]);

  const CW = 168;
  const PITCH = 198;
  const CH = 46;
  const GAP = 12;
  const X0 = 36;
  const TOP = 50;
  const W = X0 + columns.length * PITCH;
  const colHeight = (col: C[]) => col.length * (CH + GAP) - GAP;
  const maxH = Math.max(220, ...columns.map(colHeight));
  const H = TOP + maxH + 44;
  const color = (c: C) => LANE_COLORS[((c.lane % LANE_COLORS.length) + LANE_COLORS.length) % LANE_COLORS.length];

  const pos = useMemo(() => {
    const m = new Map<string, { x: number; y: number; col: number }>();
    columns.forEach((col, ci) => {
      const total = colHeight(col);
      let y = TOP + Math.max(0, (maxH - total) / 2);
      for (const c of col) {
        m.set(c.id, { x: X0 + ci * PITCH, y, col: ci });
        y += CH + GAP;
      }
    });
    return m;
  }, [columns, maxH]);

  const edgeGeom = (r: R) => {
    const a = pos.get(r.s), b = pos.get(r.t);
    if (!a || !b) return null;
    const ax = a.x + CW, ay = a.y + CH / 2;
    const bx = b.x, by = b.y + CH / 2;
    if (b.col === a.col) {
      const outX = a.x + CW + 16;
      return { d: `M ${ax} ${ay} H ${outX} V ${by} H ${bx}`, lx: outX + 4, ly: (ay + by) / 2, anchor: "start" as const, vertical: true };
    }
    const gapX = a.x + CW + (PITCH - CW) / 2;
    if (b.col === a.col + 1) {
      return { d: `M ${ax} ${ay} H ${gapX} V ${by} H ${bx}`, lx: gapX, ly: Math.abs(ay - by) < 26 ? ay - 5 : (ay + by) / 2, anchor: "middle" as const, vertical: Math.abs(ay - by) >= 26 };
    }
    const top = (ay + by) / 2 < H / 2;
    const corr = top ? 40 : H - 16;
    const x1 = a.x + CW + 12;
    const x2 = b.x - 12;
    return { d: `M ${ax} ${ay} H ${x1} V ${corr} H ${x2} V ${by} H ${bx}`, lx: (x1 + x2) / 2, ly: top ? corr - 5 : corr + 10, anchor: "middle" as const, vertical: false };
  };

  const jump = (i: number) => {
    box.current?.scrollTo({ left: Math.max(0, X0 + i * PITCH - 36), behavior: "smooth" });
  };
  useEffect(() => {
    if (jumpTo != null && Number.isFinite(jumpTo)) jump(jumpTo);
  }, [jumpTo]);

  return (
    <div style={{ minWidth: 0, maxWidth: "100%" }}>
      <div className="flex flex-wrap gap-1 mb-2" style={{ minWidth: 0 }}>
        {lanes.map((l, i) => (
          <button key={l} className="btn btn-xs btn-ghost" onClick={() => jump(i)} title={"Перейти к слою: " + l}>
            <i style={{ width: 7, height: 7, borderRadius: 4, background: LANE_COLORS[i % LANE_COLORS.length], display: "inline-block" }} />
            {l}
          </button>
        ))}
      </div>
      <div ref={box} style={{ overflowX: "auto", maxWidth: "100%", border: "1px solid var(--color-line)", borderRadius: 12, background: "#fff" }}>
        <svg width={W} height={H} viewBox={"0 0 " + W + " " + H} style={{ display: "block", userSelect: "none", minWidth: W }}>
          {columns.map((col, ci) => (
            <g key={"h" + ci}>
              <text x={X0 + ci * PITCH} y={20} fontSize={8.6} className="mono" fill="#6f6c66" letterSpacing="0.12em">
                {String(ci + 1).padStart(2, "0")} · {col.length} · {clamp(lanes[ci].toUpperCase(), 22)}
              </text>
              <line x1={X0 + ci * PITCH} x2={X0 + ci * PITCH + CW} y1={27} y2={27} stroke="var(--color-line)" strokeWidth={0.9} />
            </g>
          ))}

          {links.map((r) => {
            const g = edgeGeom(r);
            if (!g) return null;
            const on = !!sel && (sel === r.s || sel === r.t);
            return (
              <path key={r.s + "~" + r.t + "~" + r.rel} d={g.d} fill="none"
                stroke={on ? "#b8410c" : "#c9c4b8"}
                strokeWidth={on ? 1.4 : 0.9}
                opacity={sel ? (on ? 1 : 0.18) : 0.7} />
            );
          })}

          {columns.map((col, ci) => col.map((c) => {
            const p = pos.get(c.id)!;
            const active = sel === c.id;
            return (
              <g key={c.id} style={{ cursor: "pointer" }}
                onClick={(e) => { e.stopPropagation(); onSelect(c.id); }}
                onDoubleClick={(e) => { e.stopPropagation(); onSelect(c.id); onFocus?.(c.id); }}>
                <title>{c.label + (c.note ? " — " + c.note : "")}</title>
                <rect x={p.x} y={p.y} width={CW} height={CH} rx={7}
                  fill={active ? "#fff7f2" : "#fff"}
                  stroke={active ? "#b8410c" : "var(--color-line)"}
                  strokeWidth={active ? 1.5 : 1} />
                {active && <rect x={p.x} y={p.y} width={3} height={CH} rx={1.5} fill="var(--color-acid)" />}
                <circle cx={p.x + 14} cy={p.y + 15} r={3} fill={color(c)} />
                <text x={p.x + 23} y={p.y + 19} fontSize={11} fontWeight={500} fill="#0b0b0c">
                  {clamp(c.label, 23)}
                </text>
                <text x={p.x + 12} y={p.y + 35} fontSize={7.6} className="mono" fill="#8a8175" letterSpacing="0.04em">
                  {clamp((c.std || c.attrs || c.id).toUpperCase(), 30)}
                </text>
              </g>
            );
          }))}

          {sel && links.filter((r) => (r.s === sel || r.t === sel) && edgeGeom(r)).map((r) => {
            const g = edgeGeom(r)!;
            return (
              <text key={"lbl" + r.s + r.t + r.rel} x={g.lx} y={g.ly} textAnchor={g.anchor} fontSize={7.6}
                className="mono" fill="#b8410c" stroke="#fff" strokeWidth={2.6} paintOrder="stroke"
                transform={g.vertical ? `rotate(-90 ${g.lx} ${g.ly})` : undefined}>
                {clamp(r.rel + (r.card ? " · " + r.card : ""), 26)}
              </text>
            );
          })}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginTop: 6 }}>
        <span className="small muted" style={{ fontSize: 11 }}>
          клик по классу — карточка справа · прокрутка вправо
        </span>
      </div>
    </div>
  );
}
