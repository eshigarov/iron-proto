import raw from './memory.json';

// Память компании железорудного контура: 322 записи (семантика + эпизоды) за 01–28.08.2026.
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

export const MONTHS: { at: string; label: string }[] = [
  { at: '2026-08-01', label: 'август' },
];

export const MEMORY_NODES: MemNode[] = [
  { id: 'root', label: 'Компания · mine-to-mill', topic: 'kpi' as MemTopic, at: MEMORY_START, kind: 'корень',
    note: 'Память железорудного контура: разведка → добыча → БВР → транспорт → дробление → измельчение и обогащение → качество и продукция.', src: 'Прототип · 2.5', links: [] },
  ...D.nodes.map((n) => ({
    id: n.id, label: n.label, topic: n.topic as MemTopic,
    parent: (() => {
      if (n.id.startsWith('d:plan:')) return 'root';
      const m = /^d:[a-z]+:(\d+)/.exec(n.id);
      return m ? 'd:plan:' + m[1] : 'root';
    })(),
    at: n.at,
    kind: n.kind as MemNode['kind'], note: n.note, src: n.src, links: n.links, cls: n.cls,
    scope: (n.scope === 'epi' ? 'epi' : 'sem') as MemScope,
  })),
];

export const dayMs = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));

export const fmtDay = (iso: string) => iso.slice(8, 10) + '.' + iso.slice(5, 7);

export const fmtLong = (iso: string) => {
  const M = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  return iso.slice(8, 10).replace(/^0/, '') + ' ' + M[+iso.slice(5, 7) - 1];
};

export const memoryScope = (n: MemNode): MemScope => (n.scope ?? (n.kind === 'решение' || n.kind === 'событие' ? 'epi' : 'sem'));
