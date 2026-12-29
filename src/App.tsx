import { useState } from 'react';
import { Footer, Sidebar, TopBar, useMenuCollapsed, type Part, type Tab } from './components/Layout';
import { ToirOverview, ToirFleet, ToirRisks, ToirPpr } from './screens/Toir';
import { PlanMonth, PlanPit, PlanFact, PlanScenarios, PlanBlend } from './screens/Plan';
import { OpsDispatch, OpsFlow, OpsLosses } from './screens/Ops';
import OntologyScreen from './screens/Ontology';
import MemoryScreen from './screens/Memory';
import { PlanCascade, PlanMonth2, PlanShift } from './screens/Planning';

const ALL: Tab[] = ['overview', 'fleet', 'risks', 'ppr', 'plan', 'pit3d', 'fact', 'scenarios', 'blend', 'dispatch', 'flow', 'losses', 'ontology', 'memory', 'cascade', 'pmonth', 'pshift'];
const DEFAULT_TAB: Record<Part, Tab> = { toir: 'overview', plan: 'plan', ops: 'dispatch', onto: 'ontology', mem: 'memory', plan2: 'cascade' };

export default function App() {
  const [part, setPart] = useState<Part>(() => {
    const p = new URLSearchParams(window.location.search).get('part');
    return p === 'plan' || p === 'ops' || p === 'onto' || p === 'mem' || p === 'plan2' ? (p as Part) : 'toir';
  });
  const [tab, setTab] = useState<Tab>(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    return t && (ALL as string[]).includes(t) ? (t as Tab) : 'overview';
  });
  const [collapsed, setCollapsed] = useMenuCollapsed();

  const sync = (nextPart: Part, nextTab: Tab) => {
    const u = new URL(window.location.href);
    u.searchParams.set('part', nextPart);
    u.searchParams.set('tab', nextTab);
    window.history.replaceState({ part: nextPart, tab: nextTab }, '', u.toString());
  };
  const goPart = (np: Part) => { const nt = DEFAULT_TAB[np]; setPart(np); setTab(nt); sync(np, nt); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const goTab = (nt: Tab) => { setTab(nt); sync(part, nt); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <div className={'c-shell' + (collapsed ? ' collapsed' : '')}>
      <Sidebar part={part} onPart={goPart} tab={tab} onTab={goTab} collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <div className="c-main">
        <TopBar tab={tab} part={part} />
        <main className="mx-auto w-full max-w-[1800px] flex-1 px-3 py-3">
          {part === 'toir' && (
            <>
              {tab === 'overview' && <ToirOverview onGo={goTab} />}
              {tab === 'fleet' && <ToirFleet />}
              {tab === 'risks' && <ToirRisks />}
              {tab === 'ppr' && <ToirPpr />}
            </>
          )}
          {part === 'plan' && (
            <>
              {tab === 'plan' && <PlanMonth />}
              {tab === 'pit3d' && <PlanPit />}
              {tab === 'fact' && <PlanFact />}
              {tab === 'scenarios' && <PlanScenarios />}
              {tab === 'blend' && <PlanBlend />}
            </>
          )}
          {part === 'ops' && (
            <>
              {tab === 'dispatch' && <OpsDispatch />}
              {tab === 'flow' && <OpsFlow />}
              {tab === 'losses' && <OpsLosses />}
            </>
          )}
          {part === 'onto' && <OntologyScreen />}
          {part === 'mem' && <MemoryScreen />}
          {part === 'plan2' && (
            <>
              {tab === 'cascade' && <PlanCascade onGo={(t) => goTab(t)} />}
              {tab === 'pmonth' && <PlanMonth2 />}
              {tab === 'pshift' && <PlanShift />}
            </>
          )}
        </main>
        <Footer />
      </div>
    </div>
  );
}
