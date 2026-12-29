/* ------------------------------------------------------------------
 * Reusable Blueprint components — each factory returns plain elements
 * (rects + text + tables), so anything built here stays fully editable
 * with the normal canvas / inspector tools.
 * ------------------------------------------------------------------ */

import type { BpEl } from './types'
import { BP, CONTENT_W } from './tokens'
import { L, R, T, TABLE } from './factories'

/** Callout box: callout-tint fill + 3 pt bright-blue left rule + 9 pt text. */
export function makeCallout(
  x: number,
  y: number,
  w: number,
  h = 64,
  title = 'Key point',
  body = 'Replace this callout text with the one idea the reader must not miss.',
): BpEl[] {
  return [
    R(x, y, w, h, BP.calloutTint, { name: 'Callout box' }),
    R(x, y, 3, h, BP.blueBright, { name: 'Callout left rule' }),
    T(x + 14, y + 10, w - 26, 14, title, 'callout-title', { name: 'Callout title' }),
    T(x + 14, y + 27, w - 26, h - 35, body, 'callout-body', { name: 'Callout text' }),
  ]
}

/** Stat band: navy fill, Gelasio yellow numerals, white labels. */
export function makeStatBand(
  x: number,
  y: number,
  w: number = CONTENT_W,
  stats: { value: string; label: string }[] = [
    { value: '98%', label: 'On-time delivery' },
    { value: '3.4×', label: 'Faster turnaround' },
    { value: '120+', label: 'Projects shipped' },
  ],
  h = 92,
): BpEl[] {
  const els: BpEl[] = [R(x, y, w, h, BP.navy, { name: 'Stat band' })]
  const colW = w / Math.max(1, stats.length)
  stats.forEach((s, i) => {
    const cx = x + i * colW
    els.push(
      T(cx + 8, y + 14, colW - 16, 40, s.value, 'stat-numeral', { name: `Stat ${i + 1} value` }),
      T(cx + 8, y + 58, colW - 16, 24, s.label, 'stat-label', { name: `Stat ${i + 1} label` }),
    )
    if (i > 0) els.push(R(cx, y + 18, 0.75, h - 36, 'rgba(255,255,255,0.25)', { name: 'Stat divider', fillOpacity: 0.35 }))
  })
  return els
}

/** Capability table: navy/white 6 pt caps header, 8.5 pt rows, thin
 *  #D8DEE4 rules, first column bold navy. */
export function makeCapabilityTable(
  x: number,
  y: number,
  w: number = CONTENT_W,
  h = 168,
  rows: string[][] = [
    ['Capability', 'What it covers', 'Outcome'],
    ['Discovery', 'Stakeholder interviews and data review', 'Agreed problem statement'],
    ['Design', 'Target operating model and roadmap', 'Funded blueprint'],
    ['Delivery', 'Build, migrate and integrate', 'Working capability live'],
    ['Adoption', 'Training and operating rhythm', 'Teams using it daily'],
  ],
): BpEl[] {
  return [
    TABLE(x, y, w, h, rows, {
      name: 'Capability table',
      columns: rows[0].length === 3 ? [0.24, 0.44, 0.32] : undefined,
    }),
  ]
}

/** Stage bar: full-width coloured bar with a centred white 13 pt label. */
export function makeStageBar(
  x: number,
  y: number,
  w: number = CONTENT_W,
  label = 'Stage bar label',
  fill: string = BP.blueDark,
  h = 34,
): BpEl[] {
  return [
    R(x, y, w, h, fill, { name: 'Stage bar' }),
    T(x + 12, y, w - 24, h, label, 'stage-bar', { name: 'Stage bar label', valign: 'middle' }),
  ]
}

/** Chip: small rounded label — blue or navy fill, white/yellow 8 pt text. */
export function makeChip(
  x: number,
  y: number,
  label = 'Chip',
  variant: 'blue' | 'navy' | 'yellow' = 'blue',
): BpEl[] {
  const w = Math.max(64, label.length * 7.2 + 24)
  const fill = variant === 'navy' ? BP.navy : variant === 'yellow' ? BP.yellow : BP.blueMid
  const ink = variant === 'yellow' ? BP.navy : BP.white
  return [
    R(x, y, w, 20, fill, { name: 'Chip', shape: 'roundRect', radius: 10 }),
    T(x + 6, y, w - 12, 20, label, 'chip', { name: 'Chip label', color: ink, valign: 'middle' }),
  ]
}

/** Hairline rule used between rows / under headings. */
export function makeRule(x: number, y: number, w: number, color = '#D8DEE4'): BpEl[] {
  return [L(x, y, w, 0, color, { name: 'Rule' })]
}
