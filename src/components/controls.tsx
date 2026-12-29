import type { CSSProperties, ReactNode } from 'react';

// Единые кнопки для экранов онтологии и памяти: одна геометрия, один вид активного состояния.
export function Pill({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2, padding: '3px 4px', borderRadius: 10, background: 'rgba(250,250,249,0.9)', border: '1px solid #d8d4cb', ...style }}>
      {children}
    </div>
  );
}

export function IconBtn({ onClick, active, title, ariaLabel, children, w }: {
  onClick: () => void; active?: boolean; title: string; ariaLabel?: string; children: ReactNode; w?: boolean;
}) {
  return (
    <button type="button" className="btn btn-ghost btn-xs" title={title} aria-label={ariaLabel ?? title}
      onClick={onClick}
      style={{ padding: '2px 8px', lineHeight: 1.1, ...(w ? { padding: '2px 7px' } : {}), background: active ? '#ff5a1f' : 'transparent', color: active ? '#140800' : '#57534c' }}>
      {children}
    </button>
  );
}

export function SoftBtn({ onClick, on, title, children }: { onClick: () => void; on?: boolean; title?: string; children: ReactNode }) {
  return (
    <button type="button" className="btn btn-ghost btn-xs" title={title} onClick={onClick}
      style={{ padding: '2px 8px', lineHeight: 1.1, background: on ? '#fff1e8' : 'transparent', color: on ? '#b8410c' : '#57534c' }}>
      {children}
    </button>
  );
}

export function Seg({ children }: { children: ReactNode }) {
  return (
    <span style={{ display: 'inline-flex', overflow: 'hidden', border: '1px solid #c9c4b9' }}>
      {children}
    </span>
  );
}

export function SegBtn({ onClick, on, title, children }: { onClick: () => void; on: boolean; title?: string; children: ReactNode }) {
  return (
    <button type="button" title={title} onClick={onClick}
      style={{ padding: '4px 9px', fontSize: 10.5, borderLeft: '1px solid #e2ded5', background: on ? 'var(--color-acid)' : 'transparent', color: on ? '#140800' : '#8d8a83' }}>
      {children}
    </button>
  );
}
