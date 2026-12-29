/* ------------------------------------------------------------------
 * Reusable Blueprint components — each factory returns plain elements
 * (rects + text + tables), so anything built here stays fully editable
 * with the normal canvas / inspector tools.
 * ------------------------------------------------------------------ */

import type { BpEl } from './types'
import { BP, CONTENT_W } from './tokens'
import { IMG, L, R, T, TABLE } from './factories'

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

/** Premium picture box: framed image with caption preset (see Inspector
 *  for frame / caption / shadow / focal controls). */
export function makePictureBox(
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { frame?: 'clean' | 'keyline' | 'card' | 'caption' | 'overlay'; caption?: string; radius?: number; name?: string } = {},
): BpEl[] {
  return [
    IMG(x, y, w, h, '', {
      name: opts.name ?? 'Picture box',
      frame: opts.frame ?? 'caption',
      caption: opts.caption ?? 'Supporting visual — select the box and choose Replace picture',
      radius: opts.radius ?? 6,
      shadow: true,
    }),
  ]
}

/** Pull quote: oversized Gelasio quote mark, italic text, attribution. */
export function makePullQuote(
  x: number,
  y: number,
  w: number,
  quote = '“Order is not the opposite of flexibility. It is what makes flexibility safe.”',
  attribution = '— Sponsor, Order-First Enterprise programme',
  h = 118,
): BpEl[] {
  return [
    R(x, y, w, h, BP.white, { name: 'Pull quote card', stroke: '#D8DEE4', strokeWidth: 1 }),
    R(x, y, w, 4, BP.yellow, { name: 'Pull quote top rule' }),
    T(x + 18, y + 2, 44, 44, '“', 'pull-quote', { name: 'Quote mark', size: 44, color: BP.blueBright, opacity: 0.9 }),
    T(x + 22, y + 42, w - 44, h - 72, quote, 'pull-quote', { name: 'Pull quote text' }),
    T(x + 22, y + h - 24, w - 44, 14, attribution, 'caption', { name: 'Pull quote attribution' }),
  ]
}

/** Three numbered steps with a connecting rule — a premium process row. */
export function makeStepsRow(
  x: number,
  y: number,
  w: number = CONTENT_W,
  steps: { title: string; text: string }[] = [
    { title: 'See it', text: 'Map the current system honestly, in one page.' },
    { title: 'Design it', text: 'Agree the target model and its measures.' },
    { title: 'Hold it', text: 'Install the rhythm that keeps order in place.' },
  ],
): BpEl[] {
  const els: BpEl[] = []
  const colW = w / steps.length
  const railY = y + 22
  els.push(R(x + colW / 2, railY, w - colW, 1.5, '#D8DEE4', { name: 'Steps rail' }))
  steps.forEach((s, i) => {
    const cx = x + i * colW + colW / 2
    els.push(
      R(cx - 21, y, 42, 42, i === 0 ? BP.navy : i === 1 ? BP.blueMid : BP.blueBright, { name: `Step ${i + 1} badge`, shape: 'ellipse' }),
      T(cx - 21, y + 6, 42, 30, String(i + 1), 'stat-label', { name: `Step ${i + 1} number`, size: 17, color: BP.white, align: 'center' }),
      T(x + i * colW + 10, y + 56, colW - 20, 18, s.title, 'subhead', { name: `Step ${i + 1} title`, align: 'center' }),
      T(x + i * colW + 10, y + 78, colW - 20, 40, s.text, 'body', { name: `Step ${i + 1} text`, align: 'center' }),
    )
  })
  return els
}

/** Horizontal timeline: rail, glowing nodes, phase + date labels. */
export function makeTimeline(
  x: number,
  y: number,
  w: number = CONTENT_W,
  phases: { label: string; when: string }[] = [
    { label: 'Discover', when: 'Weeks 1–3' },
    { label: 'Design', when: 'Weeks 4–6' },
    { label: 'Deliver', when: 'Weeks 7–10' },
    { label: 'Adopt', when: 'Weeks 11+' },
  ],
): BpEl[] {
  const els: BpEl[] = []
  const railY = y + 30
  els.push(
    R(x, railY, w, 2, BP.blueMid, { name: 'Timeline rail' }),
    R(x, railY, w, 2, BP.blueBright, { name: 'Timeline progress', w: Math.round(w * 0.62) }),
  )
  const step = w / phases.length
  phases.forEach((p, i) => {
    const cx = x + step * i + step / 2
    els.push(
      R(cx - 9, railY - 8, 18, 18, i <= 1 ? BP.navy : BP.white, {
        name: `Timeline node ${i + 1}`,
        shape: 'ellipse',
        stroke: BP.blueMid,
        strokeWidth: 2,
      }),
      T(cx - step / 2 + 6, railY + 20, step - 12, 16, p.label, 'subhead', { name: `Phase ${i + 1}`, align: 'center' }),
      T(cx - step / 2 + 6, railY + 38, step - 12, 14, p.when, 'caption', { name: `Phase ${i + 1} timing`, align: 'center' }),
    )
  })
  return els
}

/** Two-panel comparison: light panel vs navy panel with checkmark rows. */
export function makeComparison(
  x: number,
  y: number,
  w: number = CONTENT_W,
  h = 210,
  leftTitle = 'Order when it’s missing',
  rightTitle = 'Order when it’s first',
): BpEl[] {
  const gap = 18
  const colW = (w - gap) / 2
  const panel = (px: number, title: string, dark: boolean, items: string[]) => [
    R(px, y, colW, h, dark ? BP.navy : BP.calloutTint, { name: dark ? 'Comparison (right)' : 'Comparison (left)', radius: 8, shape: 'roundRect' }),
    T(px + 18, y + 16, colW - 36, 20, title, 'subhead', { name: 'Comparison title', color: dark ? BP.white : BP.navy }),
    R(px + 18, y + 42, 30, 3, dark ? BP.yellow : BP.blueBright, { name: 'Comparison rule' }),
    T(px + 18, y + 58, colW - 36, h - 74, items.join('\n'), 'body', {
      name: 'Comparison points',
      color: dark ? BP.white : BP.navy,
      lineSpacing: 1.5,
    }),
  ]
  return [
    ...panel(x, leftTitle, false, ['- Decisions reopen in every meeting', '- Priorities drift week to week', '- Hand-offs depend on heroes', '- Progress is hard to prove']),
    ...panel(x + colW + gap, rightTitle, true, ['- Decisions are small, visible, final', '- One page shows the whole system', '- Ownership is named, always', '- Progress reads off one dashboard']),
  ]
}

/** Feature row: numbered disc + bold title + supporting sentence. */
export function makeFeatureRow(
  x: number,
  y: number,
  w: number,
  title = 'Feature title',
  text = 'One or two supporting sentences that explain what this capability does and why it matters.',
): BpEl[] {
  return [
    R(x, y + 2, 30, 30, BP.blueDark, { name: 'Feature disc', shape: 'ellipse' }),
    T(x, y + 8, 30, 18, '✓', 'stat-label', { name: 'Feature tick', color: BP.yellow, align: 'center', size: 13 }),
    T(x + 44, y, w - 44, 16, title, 'subhead', { name: 'Feature title' }),
    T(x + 44, y + 19, w - 44, 36, text, 'body', { name: 'Feature text' }),
  ]
}

/** Section header band: eyebrow + title + rule as one editable group. */
export function makeSectionHeader(
  x: number,
  y: number,
  w: number = CONTENT_W,
  eyebrow = 'Section',
  title = 'Section title goes here',
): BpEl[] {
  return [
    T(x, y, w, 12, eyebrow, 'eyebrow', { name: 'Section eyebrow' }),
    T(x, y + 18, w, 30, title, 'heading', { name: 'Section title' }),
    R(x, y + 54, 36, 3, BP.blueBright, { name: 'Section rule' }),
    R(x + 42, y + 55, w - 42, 1, '#D8DEE4', { name: 'Section hairline' }),
  ]
}
