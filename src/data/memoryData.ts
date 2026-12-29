import raw from './memory.json';
import { CLASSES, RELS } from './ontology';

// Память компании железорудного контура: 1813 записей (семантика + эпизоды) за 01–28.08.2026.
// Сгенерировано scripts/build-memory.mjs; здесь — представление в форме, которую ждёт MemoryTree.

export type MemTopic = 'plan' | 'ogr' | 'geo' | 'quality' | 'crush' | 'mill' | 'trans' | 'toir' | 'rules' | 'kpi' | 'bvr';

export type MemNode = {
  id: string;
  label: string;
  topic: MemTopic;
  parent?: string;
  at: string;
  kind: 'корень' | 'сущность' | 'факт' | 'решение' | 'правило' | 'событие' | 'риск';
  note: string;
  src: string;
  links: string[];
  scope?: 'sem' | 'epi';
  cls?: string;
};

export type MemScope = 'sem' | 'epi';

export const TOPICS: { id: MemTopic; label: string; color: string }[] = [
  { id: 'plan', label: 'План', color: '#f2a93b' },
  { id: 'ogr', label: 'Горные работы', color: '#5b9dff' },
  { id: 'geo', label: 'Геология', color: '#a78bfa' },
  { id: 'quality', label: 'Качество', color: '#e879f9' },
  { id: 'crush', label: 'Дробление', color: '#ef5350' },
  { id: 'mill', label: 'Измельчение', color: '#38c98f' },
  { id: 'trans', label: 'Транспорт', color: '#22d3ee' },
  { id: 'toir', label: 'ТОиР', color: '#8b7cf6' },
  { id: 'rules', label: 'Регламенты', color: '#8a8175' },
  { id: 'kpi', label: 'Показатели', color: '#6b7079' },
  { id: 'bvr', label: 'БВР', color: '#c084fc' },
];

export const topicColor = (t: MemTopic) => TOPICS.find((x) => x.id === t)?.color ?? '#8aa0b8';

const D = raw as unknown as {
  meta: { start: string; end: string; total: number; sem: number; epi: number };
  nodes: { id: string; label: string; kind: string; scope: string; topic: string; at: string; note: string; src: string; links: string[]; cls?: string }[];
};

export const MEMORY_START = D.meta.start;
export const MEMORY_END = D.meta.end;

export const MONTHS: { at: string; label: string }[] = [{ at: '2026-08-01', label: 'август' }];

// ─── семантика: класс онтологии становится узлом-агрегатом, записи висят на нём ───
// между классами — те же связи, что в онтологии (RELS), это даёт граф, а не звезду.
const SEM = D.nodes.filter((n) => n.scope !== 'epi');
const entityOf = (cls: string) => D.nodes.find((x) => x.id === 'e:' + cls);
const hubByClass = new Map<string, string>();
const hubNodes: MemNode[] = [];
for (const n of SEM) {
  if (!n.cls || hubByClass.has(n.cls)) continue;
  const ent = entityOf(n.cls);
  if (ent) {
    hubByClass.set(n.cls, ent.id);
    continue;
  }
  const hid = 'c:' + n.cls;
  hubByClass.set(n.cls, hid);
  const c = CLASSES.find((x) => x.id === n.cls);
  hubNodes.push({
    id: hid, label: c?.label ?? n.cls, topic: n.topic as MemTopic, parent: 'root',
    at: MEMORY_START, kind: 'сущность',
    note: (c ? (c.note ?? '') : n.label) + (c?.attrs ? ' · атрибуты: ' + c.attrs : ''),
    src: 'Онтология · 2.4', links: [], scope: 'sem', cls: n.cls,
  });
}

const CLS_NB = new Map<string, Set<string>>();
for (const r of RELS) {
  if (!CLS_NB.has(r.s)) CLS_NB.set(r.s, new Set());
  if (!CLS_NB.has(r.t)) CLS_NB.set(r.t, new Set());
  CLS_NB.get(r.s)!.add(r.t);
  CLS_NB.get(r.t)!.add(r.s);
}

export const MEMORY_NODES: MemNode[] = [
  { id: 'root', label: 'Компания · mine-to-mill', topic: 'kpi' as MemTopic, at: MEMORY_START, kind: 'корень',
    note: 'Память железорудного контура: разведка → добыча → БВР → транспорт → дробление → измельчение и обогащение → качество и продукция.', src: 'Прототип · 2.5', links: [] },
  ...D.nodes.map((n) => {
    const sem = n.scope !== 'epi';
    let parent = 'root';
    if (sem) {
      const hid = n.cls ? hubByClass.get(n.cls) : undefined;
      if (hid && hid !== n.id) parent = hid;
    } else if (!n.id.startsWith('d:plan:')) {
      const m = /^d:[a-z]+:(\d+)/.exec(n.id);
      if (m) parent = 'd:plan:' + m[1];
    }
    let links = n.links;
    if (sem && n.cls) {
      const hid = hubByClass.get(n.cls);
      const extra = [...(CLS_NB.get(n.cls) ?? [])]
        .map((c) => hubByClass.get(c))
        .filter((x): x is string => !!x && x !== hid);
      links = [...new Set([...links, ...extra])];
    }
    return {
      id: n.id, label: n.label, topic: n.topic as MemTopic, parent, at: n.at,
      kind: n.kind as MemNode['kind'], note: n.note, src: n.src, links, cls: n.cls,
      scope: (sem ? 'sem' : 'epi') as MemScope,
    };
  }),
  ...hubNodes,
];

export const dayMs = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));

export const fmtDay = (iso: string) => iso.slice(8, 10) + '.' + iso.slice(5, 7);

export const fmtLong = (iso: string) => {
  const M = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  return iso.slice(8, 10).replace(/^0/, '') + ' ' + M[+iso.slice(5, 7) - 1];
};

export const memoryScope = (n: MemNode): MemScope => (n.scope ?? (n.kind === 'решение' || n.kind === 'событие' ? 'epi' : 'sem'));
