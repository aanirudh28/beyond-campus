// Question figures: the tables, bar/line charts and pies a Data Interpretation
// question is asked about. Pure data + text helpers, safe on client and server.

export interface FigureSeries { name: string; values: number[] }
export type Figure =
  | { kind: 'table'; title: string; columns: string[]; rows: (string | number)[][]; note?: string }
  | { kind: 'bar' | 'line'; title: string; unit: string; labels: string[]; series: FigureSeries[]; note?: string; axisFrom?: number } // axisFrom: a deliberately cut-off axis
  | { kind: 'pie'; title: string; unit: string; slices: { label: string; value: number }[]; note?: string }

// Plain-text version: screen readers, the AI tutor and search engines all read this.
export function figureToText(f: Figure): string {
  const head = `${f.title}${f.kind === 'table' ? '' : ` (${f.unit})`}`
  const body =
    f.kind === 'table'
      ? [f.columns.join(' | '), ...f.rows.map((r) => r.join(' | '))].join('\n')
      : f.kind === 'pie'
        ? f.slices.map((s) => `${s.label}: ${s.value}`).join('\n')
        : f.series.map((s) => `${s.name}: ${f.labels.map((l, i) => `${l} ${s.values[i]}`).join(', ')}`).join('\n')
  return [head, body, f.note].filter(Boolean).join('\n')
}

// Everything a reader needs before the question itself, as text.
export function questionContextText(q: { passage?: string | null; figure?: Figure | null }): string {
  return [q.passage, q.figure ? figureToText(q.figure) : null].filter(Boolean).join('\n\n')
}
