import type { ReactNode } from 'react';
import type { Status } from '../lib/types';
import { STATUS_LABEL } from '../lib/metrics';

export function Card({ title, extra, children, className = '', pad = true }: { title?: ReactNode; extra?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={'card ' + className}>
      {title !== undefined && (
        <div className="card-h">
          <span className="card-t">{title}</span>
          {extra !== undefined && <span className="flex items-center gap-2">{extra}</span>}
        </div>
      )}
      {pad ? <div className="card-b">{children}</div> : children}
    </section>
  );
}

export function Chip({ status, label }: { status: Status; label?: string }) {
  return <span className={'chip ' + status}><span className="dot" />{label ?? STATUS_LABEL[status]}</span>;
}

export function Kpi({ label, value, unit, formula, tone = 'none' }: { label: string; value: string; unit?: string; formula?: string; tone?: Status | 'acid' | 'none' }) {
  const color = tone === 'none' ? 'var(--color-line)' : tone === 'acid' ? 'var(--color-acid)' : tone === 'ok' ? 'var(--ok)' : tone === 'warn' ? 'var(--warn)' : 'var(--alarm)';
  return (
    <div className="kpi" style={{ borderLeftColor: color }}>
      <div className="kpi-l">{label}</div>
      <div className="kpi-v">{value}{unit && <small>{unit}</small>}</div>
      {formula && <div className="kpi-f">{formula}</div>}
    </div>
  );
}

export function Meter({ ratio, status, width = 100 }: { ratio: number; status?: Status; width?: number | string }) {
  const cls = status ?? (ratio >= 1 ? 'alarm' : ratio >= 0.85 ? 'warn' : 'ok');
  return (
    <div className={'meter ' + cls} style={{ width }}>
      <i style={{ width: Math.min(100, Math.max(0, ratio * 100)) + '%' }} />
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line py-1.5 last:border-0">
      <span className="eyebrow">{label}</span>
      <span className="mono text-right text-[12px]">{children}</span>
    </div>
  );
}
