export const nf = (v: number, d = 0) => v.toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
export const mln = (v: number, d = 3) => (v / 1e6).toFixed(d).replace('.', ',') + ' млн';
export const dec = (v: number, d = 1) => v.toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
export const STATUS_LABEL: Record<string, string> = { ok: 'норма', warn: 'внимание', alarm: 'риск' };
