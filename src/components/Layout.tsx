import { useEffect, useState, type ReactNode } from 'react';
import { ASSETS, FLEET_TOTAL, META, PLAN } from '../data/ore';
import { nf } from '../lib/metrics';
import { version as APP_VERSION } from '../../package.json';

export type Part = 'toir' | 'plan' | 'ops' | 'onto' | 'mem' | 'plan2';
export type Tab = 'overview' | 'fleet' | 'risks' | 'ppr' | 'plan' | 'pit3d' | 'fact' | 'scenarios' | 'blend' | 'dispatch' | 'flow' | 'losses' | 'ontology' | 'memory' | 'cascade' | 'pmonth' | 'pshift';

export const PARTS: { id: Part; num: string; label: string }[] = [
  { id: 'toir', num: '2.1', label: 'Предиктивный ТОиР' },
  { id: 'plan', num: '2.2', label: 'Планирование горных работ' },
  { id: 'ops', num: '2.3', label: 'Оперативное управление' },
  { id: 'onto', num: '2.4', label: 'Онтология mine-to-mill' },
  { id: 'mem', num: '2.5', label: 'Память компании' },
  { id: 'plan2', num: '2.6', label: 'Планирование (Alastri)' },
];

type TabDef = { id: Tab; label: string; count?: number; group: string };
const TOIR_TABS: TabDef[] = [
  { id: 'overview', label: 'Обзор парка', group: 'Эксплуатация' },
  { id: 'fleet', label: 'Оборудование', count: ASSETS.length, group: 'Эксплуатация' },
  { id: 'risks', label: 'Риски и прогноз', count: ASSETS.filter((a) => a.status !== 'ok').length, group: 'Эксплуатация' },
  { id: 'ppr', label: 'ППР и наряды', group: 'Эксплуатация' },
];
const PLAN_TABS: TabDef[] = [
  { id: 'plan', label: 'План месяца', group: 'Планирование' },
  { id: 'pit3d', label: 'Карьер 3D', group: 'Планирование' },
  { id: 'fact', label: 'План по суткам', group: 'Анализ' },
  { id: 'scenarios', label: 'Сценарии', group: 'Анализ' },
  { id: 'blend', label: 'Шихтовка Fe', group: 'Анализ' },
];
const OPS_TABS: TabDef[] = [
  { id: 'dispatch', label: 'Смена и диспетчер', group: 'Исполнение' },
  { id: 'flow', label: 'Цепочка и баланс', group: 'Контур' },
  { id: 'losses', label: 'Узкие места и потери', group: 'Контур' },
];
const ONTO_TABS: TabDef[] = [
  { id: 'ontology', label: 'Онтология mine-to-mill', group: 'Знания' },
];
const MEM_TABS: TabDef[] = [
  { id: 'memory', label: 'Память компании', group: 'Знания' },
];
const PLAN2_TABS: TabDef[] = [
  { id: 'cascade', label: 'Каскад планов', group: 'Каскад' },
  { id: 'pmonth', label: 'Месячный план', group: 'Каскад' },
  { id: 'pshift', label: 'Смена и наряд', group: 'Исполнение' },
];
const GROUPS: Record<Part, string[]> = { toir: ['Эксплуатация'], plan: ['Планирование', 'Анализ'], ops: ['Исполнение', 'Контур'], onto: ['Знания'], mem: ['Знания'], plan2: ['Каскад', 'Исполнение'] };
export const ALL_TABS: TabDef[] = [...TOIR_TABS, ...PLAN_TABS, ...OPS_TABS, ...ONTO_TABS, ...MEM_TABS, ...PLAN2_TABS];
const TABS_OF: Record<Part, TabDef[]> = { toir: TOIR_TABS, plan: PLAN_TABS, ops: OPS_TABS, onto: ONTO_TABS, mem: MEM_TABS, plan2: PLAN2_TABS };

const ico = (children: ReactNode) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);
const ICONS: Record<string, ReactNode> = {
  overview: ico(<><rect x="3.5" y="3.5" width="7" height="7" /><rect x="13.5" y="3.5" width="7" height="7" /><rect x="3.5" y="13.5" width="7" height="7" /><rect x="13.5" y="13.5" width="7" height="7" /></>),
  fleet: ico(<><path d="M3 8l9-5 9 5v8l-9 5-9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></>),
  risks: ico(<><path d="M12 3.5l9 16H3z" /><path d="M12 9.5v4.5M12 16.8v.2" /></>),
  ppr: ico(<><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M4 10h16M9 3v4M15 3v4M8 14h3M13 14h3M8 17h3" /></>),
  plan: ico(<><path d="M4 19V9M10 19V5M16 19v-8M22 19H2" /></>),
  pit3d: ico(<><path d="M3 18l6-3 6 3 6-3M3 13l6-3 6 3 6-3M3 8l6-3 6 3 6-3" /></>),
  fact: ico(<><path d="M4 18l5-6 4 4 7-9" /><path d="M4 6v14h16" /></>),
  scenarios: ico(<><path d="M4 17l5-9 4 5 7-8" /><circle cx="9" cy="8" r="1.6" /><circle cx="20" cy="5" r="1.6" /></>),
  dispatch: ico(<><path d="M4 12h4l3-7 4 14 3-7h2" /></>),
  flow: ico(<><circle cx="5" cy="12" r="2.4" /><circle cx="12" cy="12" r="2.4" /><circle cx="19" cy="12" r="2.4" /><path d="M7.4 12h2.2M14.4 12h2.2" /></>),
  blend: ico(<><path d="M4 8h16M4 12h10M4 16h6" /><path d="M17 15l3 3-3 3" /></>),
  losses: ico(<><path d="M4 7h16M7 12h10M10 17h4" /><path d="M18 12v6" /></>),
  ontology: ico(<><circle cx="12" cy="5" r="2" /><circle cx="5" cy="19" r="2" /><circle cx="19" cy="19" r="2" /><path d="M12 7v6M12 13l-7 4M12 13l7 4" /></>),
  memory: ico(<><path d="M4 6c0-1.1 3.6-2 8-2s8 .9 8 2-3.6 2-8 2-8-.9-8-2z" /><path d="M4 6v6c0 1.1 3.6 2 8 2s8-.9 8-2V6" /><path d="M4 12v6c0 1.1 3.6 2 8 2s8-.9 8-2v-6" /></>),
  cascade: ico(<><path d="M4 5h16M7 9h10M10 13h4M4 17h6M14 17h6" /></>),
  pmonth: ico(<><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4M7 14h3M12 14h3M7 17h3" /></>),
  pshift: ico(<><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></>),
};

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return <span className="head-v">{now.toISOString().slice(11, 19)}</span>;
}

const MENU_KEY = 'iron.menu';
export function useMenuCollapsed() {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { const s = localStorage.getItem(MENU_KEY); if (s === '1') return true; if (s === '0') return false; } catch { /* */ }
    return window.innerWidth < 900;
  });
  useEffect(() => { try { localStorage.setItem(MENU_KEY, collapsed ? '1' : '0'); } catch { /* */ } }, [collapsed]);
  return [collapsed, setCollapsed] as const;
}

export function Sidebar({ part, onPart, tab, onTab, collapsed, onToggle }: { part: Part; onPart: (p: Part) => void; tab: Tab; onTab: (t: Tab) => void; collapsed: boolean; onToggle: () => void; }) {
  const tabs = TABS_OF[part];
  const groups = GROUPS[part];
  return (
    <aside className={'side' + (collapsed ? ' collapsed' : '')} aria-label="Разделы">
      <div className="side-head">
        <div className="mark" aria-hidden>C</div>
        {!collapsed && (
          <div className="side-brand">
            <div className="brand-t truncate" title="Железная руда">Железная руда</div>
            <div className="brand-s truncate">МВ_1308 · {META.period}</div>
          </div>
        )}
        <button type="button" className="side-toggle" onClick={onToggle} aria-label={collapsed ? 'Развернуть меню' : 'Свернуть меню'} title={collapsed ? 'Развернуть меню' : 'Свернуть меню'}>{collapsed ? '›' : '‹'}</button>
      </div>
      <nav className="side-nav">
        <div className="side-group-wrap">
          {!collapsed && <div className="side-group">Части</div>}
          {PARTS.map((p) => (
            <button key={p.id} type="button" className={'partbtn' + (part === p.id ? ' on' : '')} style={{ width: collapsed ? '100%' : undefined, justifyContent: collapsed ? 'center' : undefined }}
              onClick={() => onPart(p.id)} title={p.label}>
              <span className="side-ico">{ICONS[p.id === 'toir' ? 'risks' : p.id === 'plan' ? 'plan' : p.id === 'onto' ? 'ontology' : 'dispatch']}</span>
              {!collapsed && <span className="side-lbl">{p.num} · {p.label}</span>}
            </button>
          ))}
        </div>
        {groups.map((g) => (
          <div key={g} className="side-group-wrap">
            {!collapsed && <div className="side-group">{g}</div>}
            {collapsed && <div className="side-sep" />}
            {tabs.filter((t) => t.group === g).map((t) => (
              <button key={t.id} type="button" className={'side-item' + (tab === t.id ? ' on' : '')}
                onClick={() => onTab(t.id)} title={t.label}>
                <span className="side-ico">{ICONS[t.id]}</span>
                {!collapsed && <span className="side-lbl">{t.label}</span>}
                {!collapsed && t.count !== undefined && <span className="side-cnt">{t.count}</span>}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="side-foot"><span className="live-dot" /><span className="side-lbl">демо · v{APP_VERSION}</span></div>
    </aside>
  );
}

export function TopBar({ tab, part }: { tab: Tab; part: Part }) {
  const cur = ALL_TABS.find((t) => t.id === tab);
  const partLabel = PARTS.find((x) => x.id === part)?.label ?? '';
  const title = cur?.label ?? partLabel;
  useEffect(() => { document.title = (title ? title + ' · ' : '') + 'Железная руда · Cortex'; }, [title]);
  const alarm = ASSETS.filter((a) => a.status === 'alarm').length;
  const warn = ASSETS.filter((a) => a.status === 'warn').length;
  return (
    <header className="topbar">
      <div className="topbar-in">
        <div className="min-w-0 flex-1">
          <div className="brand-t truncate">{title}</div>
          <div className="brand-s truncate">Железная руда · МВ_1308 · {META.period}</div>
        </div>
        <div className="head-right">
          <div className="head-cell md-only"><span className="head-k">план</span><span className="head-v">{PLAN.blocks} блоков</span></div>
          <div className="head-cell"><span className="head-k">utc</span><Clock /></div>
          <span className="chip ok sm-only"><span className="live-dot" /> live</span>
        </div>
      </div>
      <div className="strip">
        <div className="strip-in">
          <div className="strip-item"><span className="strip-k">риски</span><span className="strip-v" style={{ color: alarm ? 'var(--alarm)' : undefined }}>{alarm}</span></div>
          <div className="strip-item"><span className="strip-k">предупр.</span><span className="strip-v" style={{ color: warn ? 'var(--warn)' : undefined }}>{warn}</span></div>
          <div className="strip-item"><span className="strip-k">фонд парка</span><span className="strip-v">{nf(FLEET_TOTAL.fund)} ч</span></div>
          <div className="strip-item"><span className="strip-k">отработано</span><span className="strip-v">{nf(FLEET_TOTAL.worked)} ч</span></div>
          <div className="strip-item"><span className="strip-k">плановые ремонты</span><span className="strip-v">{nf(FLEET_TOTAL.ppr)} ч</span></div>
          <div className="strip-item"><span className="strip-k">внеплановые отказы</span><span className="strip-v" style={{ color: 'var(--warn)' }}>{nf(FLEET_TOTAL.failures)} ч</span></div>
          <div className="strip-item"><span className="strip-k">машин</span><span className="strip-v">{FLEET_TOTAL.machines}</span></div>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mx-auto mt-4 flex w-full max-w-[1800px] flex-wrap gap-x-4 gap-y-1 border-t border-line px-3 py-4 text-[10px] text-dim">
      <span>Железная руда · демо-прототип</span>
      <span className="mono">план — МВ_1308 (реальные выгрузки карьер)</span>
      <span className="mono">баланс мощностей — v75 (реальные данные карьер)</span>
      <span className="mono">ТОиР-показатели по машинам — демо</span>
      <span className="mono ml-auto">Vite · React · Three.js</span>
    </footer>
  );
}

export function PageHead({ eyebrow, title, lead, right, compact }: { eyebrow: string; title: string; lead?: string; right?: ReactNode; compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 pt-2 pb-2">
        <div>
          <div className="eyebrow mb-1">{eyebrow}</div>
          <h1 className="display" style={{ fontSize: 28 }}>{title}</h1>
          {lead && <p className="mt-1 max-w-[900px] text-[12px] text-mute">{lead}</p>}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    );
  }
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-6 pb-5">
      <div>
        <div className="eyebrow mb-2">{eyebrow}</div>
        <h1 className="display">{title}</h1>
        {lead && <p className="mt-3 max-w-[680px] text-[14px] text-mute">{lead}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
