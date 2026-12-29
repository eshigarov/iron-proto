import { useMemo, useState } from "react";

type C = { id: string; label: string; lane: number; std: string; attrs: string; note: string };
type R = { s: string; t: string; rel: string; card: string; std: string };

const CHAIN_DEF = [2, 3, 4, 5, 6, 7];
const SUPPORT_DEF = [8, 9, 11, 10, 12, 13];
const CORE_DEF = [0, 1];

export default function OntologyMap({ classes, rels, lanes, sel, onSelect, chain = CHAIN_DEF, support = SUPPORT_DEF, core = CORE_DEF }: {
  classes: C[]; rels: R[]; lanes: string[]; sel: string | null; onSelect: (id: string) => void; chain?: number[]; support?: number[]; core?: number[];
}) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const byLane = useMemo(() => {
    const m = new Map<number, C[]>();
    classes.forEach((c) => { const a = m.get(c.lane) ?? []; a.push(c); m.set(c.lane, a); });
    return m;
  }, [classes]);
  const laneOf = useMemo(() => new Map(classes.map((c) => [c.id, c.lane])), [classes]);
  const laneLinks = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rels) {
      const a = laneOf.get(r.s), b = laneOf.get(r.t);
      if (a == null || b == null || a === b) continue;
      const k = a < b ? a + "~" + b : b + "~" + a;
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [rels, laneOf]);
  const lc = (a: number, b: number) => laneLinks.get(a < b ? a + "~" + b : b + "~" + a) ?? 0;

  const toggle = (lane: number) => setOpen((s) => { const n = new Set(s); if (n.has(lane)) n.delete(lane); else n.add(lane); return n; });

  const card = (lane: number, tint?: string) => {
    const list = byLane.get(lane) ?? [];
    const isOpen = open.has(lane);
    const shown = isOpen ? list : list.slice(0, 4);
    return (
      <div key={lane} className="card" style={{ padding: "9px 10px", flex: "1 1 148px", minWidth: 140, borderTop: "2px solid " + (tint || "#c9c4b9"), background: "#fff" }}>
        <div className="flex items-baseline justify-between gap-2">
          <b style={{ fontSize: 11.5, lineHeight: 1.2 }}>{lanes[lane]}</b>
          <span className="mono" style={{ fontSize: 9.5 }}>{list.length}</span>
        </div>
        <div className="flex flex-col" style={{ marginTop: 6, gap: 2 }}>
          {shown.map((c) => (
            <button key={c.id} type="button" title={c.note}
              onClick={() => onSelect(c.id)}
              style={{ textAlign: "left", fontSize: 11.5, lineHeight: 1.35, padding: "1px 0", fontWeight: sel === c.id ? 700 : 400, color: sel === c.id ? "#b8410c" : "var(--color-ink)" }}>
              {c.label}
            </button>
          ))}
        </div>
        {list.length > 4 && (
          <button type="button" onClick={() => toggle(lane)} className="mono" style={{ fontSize: 10, marginTop: 4, color: "#8d8a83" }}>
            {isOpen ? "свернуть" : "+" + (list.length - 4) + " ещё"}
          </button>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="small muted" style={{ marginBottom: 8, fontSize: 11 }}>
        Клик по классу — карточка справа; цифра на стрелке — связи между слоями.
      </div>

      <div className="flex flex-wrap items-stretch" style={{ gap: 6 }}>
        {chain.map((lane, i) => (
          <div key={lane} className="flex items-stretch" style={{ flex: "1 1 148px", minWidth: 140, gap: 5 }}>
            {card(lane, "#ff5a1f")}
            {i < chain.length - 1 && (
              <div className="flex flex-col items-center justify-center" style={{ flex: "0 0 22px", color: "#8d8a83" }} title={"связей между слоями: " + lc(lane, chain[i + 1])}>
                <span style={{ fontSize: 15, lineHeight: 1 }}>→</span>
                <span className="mono" style={{ fontSize: 9 }}>{lc(lane, chain[i + 1])}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mono" style={{ fontSize: 9.5, textTransform: "uppercase", letterSpacing: "0.08em", margin: "14px 0 5px" }}>служебные дорожки</div>
      <div className="flex flex-wrap items-stretch" style={{ gap: 8 }}>
        {support.map((lane) => <div key={lane} style={{ flex: "1 1 176px", minWidth: 166, display: "flex" }}>{card(lane, "#8d8a83")}</div>)}
      </div>

      <div className="mono" style={{ fontSize: 9.5, textTransform: "uppercase", letterSpacing: "0.08em", margin: "14px 0 5px" }}>ядро модели и активы</div>
      <div className="flex flex-wrap items-stretch" style={{ gap: 8 }}>
        {core.map((lane) => <div key={lane} style={{ flex: "1 1 220px", maxWidth: 420, display: "flex" }}>{card(lane, "#c9c4b9")}</div>)}
      </div>
    </div>
  );
}
