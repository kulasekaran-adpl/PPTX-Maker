/* ------------------------------------------------------------------
 * Reusable Blueprint components — each factory returns plain elements
 * (rects + text + tables), so anything built here stays fully editable
 * with the normal canvas / inspector tools.
 * ------------------------------------------------------------------ */

import type { BpButtonEl, BpEl, BpRectEl } from './types'
import { BP, CONTENT_W } from './tokens'
import {
  BUTTON,
  IMG,
  L,
  R,
  SVGEL,
  T,
  TABLE,
  blueprintArtMarkup,
  chartSvgMarkup,
  gridPatternMarkup,
  hubSvgMarkup,
  layersSvgMarkup,
  mosaicSvgMarkup,
  wheelSvgMarkup,
} from './factories'

/** Callout box (premium): soft gradient panel, elevation shadow, gradient
 *  left rule, yellow marker + eyebrow title, 9 pt body. */
export function makeCallout(
  x: number,
  y: number,
  w: number,
  h = 64,
  title = 'Key point',
  body = 'Replace this callout text with the one idea the reader must not miss.',
): BpEl[] {
  return [
    R(x, y, w, h, BP.calloutTint, {
      name: 'Callout box',
      shape: 'roundRect',
      radius: 6,
      gradientTo: BP.white,
      gradientAngle: 120,
      shadow: true,
    }),
    R(x, y + 8, 4, h - 16, BP.blueBright, {
      name: 'Callout left rule',
      shape: 'roundRect',
      radius: 2,
      gradientTo: BP.blueMid,
      gradientAngle: 180,
    }),
    R(x + 16, y + 13, 7, 7, BP.yellow, { name: 'Callout marker', gradientTo: BP.orange, gradientAngle: 135 }),
    T(x + 29, y + 10, w - 42, 14, title, 'callout-title', { name: 'Callout title' }),
    T(x + 16, y + 29, w - 30, h - 38, body, 'callout-body', { name: 'Callout text' }),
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
  const els: BpEl[] = [
    R(x, y, w, h, BP.navy, {
      name: 'Stat band',
      shape: 'roundRect',
      radius: 8,
      gradientTo: BP.blueDark,
      gradientAngle: 135,
      shadow: true,
    }),
  ]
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

/** Stage bar (premium): full-width gradient bar, yellow marker,
 *  centred white 13 pt label, soft shadow. */
export function makeStageBar(
  x: number,
  y: number,
  w: number = CONTENT_W,
  label = 'Stage bar label',
  fill: string = BP.blueDark,
  h = 34,
): BpEl[] {
  return [
    R(x, y, w, h, fill, { name: 'Stage bar', gradientTo: BP.navy, gradientAngle: 90, shadow: true }),
    R(x + 14, y + h / 2 - 4, 8, 8, BP.yellow, {
      name: 'Stage bar marker',
      gradientTo: BP.orange,
      gradientAngle: 135,
    }),
    T(x + 12, y, w - 24, h, label, 'stage-bar', { name: 'Stage bar label', valign: 'middle' }),
  ]
}

/** Badge (premium chip): gradient pill with top highlight, status dot and
 *  elevation shadow — blue / navy / yellow variants. */
export function makeChip(
  x: number,
  y: number,
  label = 'Chip',
  variant: 'blue' | 'navy' | 'yellow' = 'blue',
): BpEl[] {
  const w = Math.max(76, label.length * 7.4 + 38)
  const from = variant === 'navy' ? BP.navy : variant === 'yellow' ? BP.yellow : BP.blueMid
  const to = variant === 'navy' ? BP.blueDark : variant === 'yellow' ? BP.orange : BP.blueDark
  const ink = variant === 'yellow' ? BP.navy : BP.white
  const dot = variant === 'yellow' ? BP.navy : BP.yellow
  return [
    R(x, y, w, 22, from, {
      name: 'Badge',
      shape: 'roundRect',
      radius: 11,
      gradientTo: to,
      gradientAngle: 120,
      shadow: true,
    }),
    R(x + 10, y + 8, 6, 6, dot, { name: 'Badge dot', shape: 'ellipse' }),
    T(x + 21, y, w - 27, 22, label, 'chip', { name: 'Badge label', color: ink, valign: 'middle', align: 'left' }),
  ]
}

/** Button (premium): gradient pill with shadow + hyperlink. Six style
 *  variants; label, link, colours, radius, type — everything editable. */
export type ButtonVariant = 'primary' | 'navy' | 'yellow' | 'orange' | 'outline' | 'light'

export const BUTTON_VARIANTS: Record<ButtonVariant, Partial<BpButtonEl>> = {
  primary: { fill: BP.blueMid, gradientTo: BP.blueDark, gradientAngle: 120, ink: BP.white, stroke: null, strokeWidth: 0, shadow: true },
  navy: { fill: BP.navy, gradientTo: BP.blueDark, gradientAngle: 120, ink: BP.white, stroke: null, strokeWidth: 0, shadow: true },
  yellow: { fill: BP.yellow, gradientTo: BP.orange, gradientAngle: 120, ink: BP.navy, stroke: null, strokeWidth: 0, shadow: true },
  orange: { fill: BP.orange, gradientTo: BP.yellow, gradientAngle: 120, ink: BP.white, stroke: null, strokeWidth: 0, shadow: true },
  outline: { fill: null, gradientTo: null, gradientAngle: 120, ink: BP.blueDark, stroke: BP.blueMid, strokeWidth: 1.5, shadow: false },
  light: { fill: BP.white, gradientTo: BP.calloutTint, gradientAngle: 120, ink: BP.navy, stroke: '#D8DEE4', strokeWidth: 1, shadow: true },
}

export function makeButton(
  x: number,
  y: number,
  w = 190,
  h = 44,
  label = 'Learn more',
  href = '',
  variant: ButtonVariant = 'primary',
  extra: Partial<BpButtonEl> = {},
): BpEl[] {
  return [BUTTON(x, y, w, h, label, href, { ...BUTTON_VARIANTS[variant], ...extra })]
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
    R(x, y, w, h, BP.white, {
      name: 'Pull quote card',
      shape: 'roundRect',
      radius: 6,
      stroke: '#D8DEE4',
      strokeWidth: 1,
      shadow: true,
    }),
    R(x + 16, y, w - 32, 4, BP.yellow, {
      name: 'Pull quote top rule',
      gradientTo: BP.orange,
      gradientAngle: 90,
    }),
    T(x + 18, y + 6, 44, 44, '“', 'pull-quote', { name: 'Quote mark', size: 44, color: BP.blueBright, opacity: 0.9 }),
    T(x + 22, y + 44, w - 44, h - 74, quote, 'pull-quote', { name: 'Pull quote text' }),
    R(x + 22, y + h - 30, 26, 2, BP.blueMid, {
      name: 'Pull quote rule',
      gradientTo: BP.blueBright,
      gradientAngle: 90,
    }),
    T(x + 22, y + h - 22, w - 44, 14, attribution, 'caption', { name: 'Pull quote attribution' }),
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
  const discGradients: [string, string][] = [
    [BP.navy, BP.blueDark],
    [BP.blueDark, BP.blueMid],
    [BP.blueMid, BP.blueBright],
  ]
  els.push(
    R(x + colW / 2, railY, w - colW, 2, '#CFE4F2', { name: 'Steps rail' }),
    R(x + colW / 2, railY, (w - colW) * 0.5, 2, BP.blueMid, {
      name: 'Steps rail progress',
      gradientTo: BP.blueBright,
      gradientAngle: 90,
    }),
  )
  steps.forEach((s, i) => {
    const cx = x + i * colW + colW / 2
    const [from, to] = discGradients[i % discGradients.length]
    els.push(
      R(cx - 27, y - 6, 54, 54, null, {
        name: `Step ${i + 1} ring`,
        shape: 'ellipse',
        stroke: 'rgba(0,129,188,0.16)',
        strokeWidth: 5,
      }),
      R(cx - 21, y, 42, 42, from, {
        name: `Step ${i + 1} badge`,
        shape: 'ellipse',
        gradientTo: to,
        gradientAngle: 135,
        shadow: true,
      }),
      T(cx - 21, y, 42, 42, String(i + 1), 'stat-label', { name: `Step ${i + 1} number`, size: 17, leading: 20, color: BP.white, align: 'center', valign: 'middle' }),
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
    R(x, railY, w, 2.5, '#CFE4F2', { name: 'Timeline rail' }),
    R(x, railY, Math.round(w * 0.62), 2.5, BP.blueDark, {
      name: 'Timeline progress',
      gradientTo: BP.blueBright,
      gradientAngle: 90,
    }),
    R(x, railY, Math.round(w * 0.62), 2.5, BP.yellow, {
      name: 'Timeline progress glow',
      fillOpacity: 0.35,
      opacity: 0.35,
      w: Math.round(w * 0.3),
    }),
  )
  const step = w / phases.length
  phases.forEach((p, i) => {
    const cx = x + step * i + step / 2
    const done = i <= 1
    els.push(
      R(cx - 11, railY - 10, 22, 22, done ? BP.navy : BP.white, {
        name: `Timeline node ${i + 1}`,
        shape: 'ellipse',
        stroke: BP.blueMid,
        strokeWidth: 2,
        gradientTo: done ? BP.blueDark : BP.white,
        gradientAngle: 135,
        shadow: done,
      }),
      ...(done
        ? [R(cx - 3.5, railY - 2.5, 7, 7, BP.yellow, { name: `Timeline node ${i + 1} core`, shape: 'ellipse' })]
        : []),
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
    R(px, y, colW, h, dark ? BP.navy : BP.white, {
      name: dark ? 'Comparison (right)' : 'Comparison (left)',
      radius: 8,
      shape: 'roundRect',
      gradientTo: dark ? BP.blueDark : BP.calloutTint,
      gradientAngle: 135,
      stroke: dark ? null : '#D8DEE4',
      strokeWidth: dark ? 0 : 1,
      shadow: true,
    }),
    T(px + 18, y + 16, colW - 36, 20, title, 'subhead', { name: 'Comparison title', color: dark ? BP.white : BP.navy }),
    R(px + 18, y + 42, 34, 3, dark ? BP.yellow : BP.blueBright, {
      name: 'Comparison rule',
      gradientTo: dark ? BP.orange : BP.blueMid,
      gradientAngle: 90,
    }),
    T(px + 18, y + 58, colW - 36, h - 74, items.join('\n'), 'body', {
      name: 'Comparison points',
      color: dark ? BP.white : BP.navy,
      lineSpacing: 1.5,
    }),
  ]
  return [
    ...panel(x, leftTitle, false, ['✕  Decisions reopen in every meeting', '✕  Priorities drift week to week', '✕  Hand-offs depend on heroes', '✕  Progress is hard to prove']),
    ...panel(x + colW + gap, rightTitle, true, ['✓  Decisions are small, visible, final', '✓  One page shows the whole system', '✓  Ownership is named, always', '✓  Progress reads off one dashboard']),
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
    R(x - 3, y - 1, 36, 36, null, {
      name: 'Feature ring',
      shape: 'ellipse',
      stroke: 'rgba(0,129,188,0.16)',
      strokeWidth: 4,
    }),
    R(x, y + 2, 30, 30, BP.blueDark, {
      name: 'Feature disc',
      shape: 'ellipse',
      gradientTo: BP.blueMid,
      gradientAngle: 135,
      shadow: true,
    }),
    T(x, y + 2, 30, 30, '✓', 'stat-label', { name: 'Feature tick', color: BP.yellow, align: 'center', size: 13, leading: 16, valign: 'middle' }),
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
    R(x, y + 2, 8, 8, BP.yellow, { name: 'Section marker', gradientTo: BP.orange, gradientAngle: 135 }),
    T(x + 14, y, w - 14, 12, eyebrow, 'eyebrow', { name: 'Section eyebrow' }),
    T(x, y + 18, w, 30, title, 'heading', { name: 'Section title' }),
    R(x, y + 54, 36, 3, BP.blueBright, {
      name: 'Section rule',
      gradientTo: BP.yellow,
      gradientAngle: 90,
    }),
    R(x + 42, y + 55, w - 42, 1, '#D8DEE4', { name: 'Section hairline' }),
  ]
}

/* ------------------- premium vector components ------------------- */

/** Graph-paper panel (light or dark blueprint grid) with optional border. */
export function makeGraphPaper(
  x: number,
  y: number,
  w: number,
  h: number,
  dark = false,
  border = true,
): BpEl[] {
  return [
    R(x, y, w, h, dark ? BP.navy : BP.white, { name: dark ? 'Graph paper (dark)' : 'Graph paper' }),
    SVGEL(x, y, w, h, gridPatternMarkup(Math.round(w), Math.round(h), dark)),
    ...(border
      ? [R(x, y, w, h, null, { name: 'Graph paper border', stroke: dark ? 'rgba(255,255,255,0.35)' : '#D8DEE4', strokeWidth: 1 })]
      : []),
  ]
}

/** Faint technical blueprint line-art watermark (SVG). */
export function makeBlueprintArt(
  x: number,
  y: number,
  w: number,
  h: number,
  dark = true,
  opts: { rotation?: number; opacity?: number; seed?: number } = {},
): BpEl[] {
  const el = SVGEL(x, y, w, h, blueprintArtMarkup(Math.round(w), Math.round(h), dark, opts.seed ?? 7))
  return [{ ...el, name: 'Blueprint line art', rotation: opts.rotation ?? 0, opacity: opts.opacity ?? 1 }]
}

/** Editable multi-square mosaic built from rects + text tiles. */
export function makeSquareMosaic(x: number, y: number, w: number, h: number): BpEl[] {
  const gap = 6
  const cw = w / 6
  const ch = h / 3
  const tile = (c: number, r: number, cs: number, rs: number, fill: string | null, o: Partial<BpRectEl> = {}) =>
    R(x + c * cw + gap / 2, y + r * ch + gap / 2, cs * cw - gap, rs * ch - gap, fill, { radius: 4, shape: 'roundRect', ...o })
  const label = (c: number, r: number, cs: number, text: string, color: string, sub?: string, align: 'left' | 'center' = 'left', rs = 1) => {
    const tx = x + c * cw + (align === 'left' ? 14 : gap / 2)
    const tw = cs * cw - (align === 'left' ? 24 : gap)
    const ty = y + r * ch + (rs * ch) / 2 - (sub ? 16 : 8)
    return [
      T(tx, ty, tw, 16, text, 'subhead', { name: `Tile ${text}`, color, align, size: 11.5 }),
      ...(sub ? [T(tx, ty + 18, tw, 12, sub, 'caption', { name: 'Tile sublabel', color, align, opacity: 0.75 })] : []),
    ]
  }
  return [
    tile(0, 0, 2, 2, BP.navy, { name: 'Mosaic navy tile', gradientTo: BP.blueDark, gradientAngle: 135, shadow: true }),
    ...label(0, 0, 2, 'Strategy', BP.white, 'Outcome · owner · measure', 'left', 2),
    tile(2, 0, 1, 1, BP.blueBright, { name: 'Mosaic bright tile', gradientTo: BP.blueMid, gradientAngle: 135, shadow: true }),
    ...label(2, 0, 1, '02', BP.white, undefined, 'center'),
    tile(3, 0, 1, 2, BP.blueMid, { name: 'Mosaic mid tile', gradientTo: BP.blueDark, gradientAngle: 135, shadow: true }),
    ...label(3, 0, 1, 'Data', BP.white, undefined, 'center', 2),
    tile(4, 0, 2, 1, BP.yellow, { name: 'Mosaic yellow tile', gradientTo: BP.orange, gradientAngle: 120, shadow: true }),
    ...label(4, 0, 2, 'Talent', BP.navy),
    tile(4, 1, 1, 1, BP.white, { name: 'Mosaic outline tile', stroke: BP.blueMid, strokeWidth: 1.5, gradientTo: BP.calloutTint, gradientAngle: 135 }),
    ...label(4, 1, 1, '04', BP.blueMid, undefined, 'center'),
    tile(5, 1, 1, 1, BP.orange, { name: 'Mosaic orange tile', gradientTo: BP.yellow, gradientAngle: 135, shadow: true }),
    ...label(5, 1, 1, '05', BP.white, undefined, 'center'),
    tile(0, 2, 1, 1, BP.blueDark, { name: 'Mosaic dark tile', gradientTo: BP.navy, gradientAngle: 135, shadow: true }),
    ...label(0, 2, 1, '06', BP.white, undefined, 'center'),
    tile(1, 2, 2, 1, BP.white, { name: 'Mosaic wide tile', stroke: '#D8DEE4', strokeWidth: 1, gradientTo: BP.calloutTint, gradientAngle: 135 }),
    ...label(1, 2, 2, 'Adoption', BP.navy),
    tile(3, 2, 1, 1, BP.navy, { name: 'Mosaic navy tile 2', gradientTo: BP.blueDark, gradientAngle: 135, shadow: true }),
    ...label(3, 2, 1, '08', BP.yellow, undefined, 'center'),
    tile(4, 2, 2, 1, BP.blueDark, { name: 'Mosaic wide dark tile', gradientTo: BP.navy, gradientAngle: 120, shadow: true }),
    ...label(4, 2, 2, 'Operating model', BP.white),
  ]
}

/** SVG multi-square mosaic artwork (single editable-markup element). */
export function makeMosaicArt(x: number, y: number, w: number, h: number): BpEl[] {
  return [{ ...SVGEL(x, y, w, h, mosaicSvgMarkup()), name: 'Square mosaic artwork' }]
}

/** Reference-style stage opener header: bordered block, giant number,
 *  stage name + Gelasio question, stage chip bleeding to the right edge. */
export function makeStageHeader(
  x: number,
  y: number,
  w: number,
  stageNum: number,
  name: string,
  question: string,
): BpEl[] {
  const h = 148
  const numW = 150
  return [
    R(x, y, w, h, BP.white, {
      name: 'Stage header panel',
      gradientTo: BP.calloutTint,
      gradientAngle: 120,
      stroke: '#D8DEE4',
      strokeWidth: 1,
      shadow: true,
    }),
    L(x + numW, y, 0, h, '#D8DEE4', { name: 'Stage divider' }),
    R(x, y + 34, 5, 30, BP.yellow, {
      name: 'Stage accent bar',
      gradientTo: BP.orange,
      gradientAngle: 180,
    }),
    T(x, y + 20, numW, 14, 'STAGE', 'eyebrow', { name: 'Stage eyebrow', color: BP.navy, align: 'center', size: 10, charSpacing: 3 }),
    T(x, y + 40, numW, 92, String(stageNum).padStart(2, '0'), 'stage-number', {
      name: 'Stage number',
      color: BP.blueMid,
      size: 68,
      align: 'center',
    }),
    T(x + numW + 28, y + 30, w - numW - 60, 52, name, 'stage-name', { name: 'Stage name' }),
    T(x + numW + 30, y + 94, w - numW - 60, 20, `“${question}”`, 'stage-question', { name: 'Stage question', color: BP.navy }),
    R(x + w - 168, y + 20, 168, 30, BP.blueMid, {
      name: 'Stage chip bar',
      gradientTo: BP.blueDark,
      gradientAngle: 110,
      shadow: true,
    }),
    T(x + w - 168, y + 20, 160, 30, name.toUpperCase(), 'stage-tag', {
      name: 'Stage chip label',
      color: BP.white,
      align: 'center',
      valign: 'middle',
    }),
  ]
}

/** Dark navy panel with faint blueprint grid (chart / quote panels). */
export function makeDarkPanel(x: number, y: number, w: number, h: number, radius = 6): BpEl[] {
  return [
    R(x, y, w, h, BP.navy, {
      name: 'Dark panel',
      shape: 'roundRect',
      radius,
      gradientTo: BP.blueDark,
      gradientAngle: 135,
      shadow: true,
    }),
    { ...SVGEL(x, y, w, h, gridPatternMarkup(Math.round(w), Math.round(h), true)), name: 'Dark panel grid', opacity: 0.55 },
  ]
}

/** Circular three/four-stage wheel diagram (SVG). */
export function makeWheel(x: number, y: number, size: number): BpEl[] {
  return [{ ...SVGEL(x, y, size, size, wheelSvgMarkup()), name: 'Stage wheel diagram' }]
}

/** Maturity-curve chart on a dark panel (SVG artwork). */
export function makeChartPanel(x: number, y: number, w: number, h: number): BpEl[] {
  return [
    R(x, y, w, h, BP.navy, {
      name: 'Chart panel',
      shape: 'roundRect',
      radius: 6,
      gradientTo: BP.blueDark,
      gradientAngle: 135,
      shadow: true,
    }),
    { ...SVGEL(x + 4, y + 4, w - 8, h - 8, chartSvgMarkup()), name: 'Maturity chart' },
  ]
}

/** Stacked architecture layers (SVG). */
export function makeLayers(x: number, y: number, w: number, h: number): BpEl[] {
  return [{ ...SVGEL(x, y, w, h, layersSvgMarkup()), name: 'Layer stack diagram' }]
}

/** Hub-and-spoke diagram (SVG). */
export function makeHub(x: number, y: number, w: number, h: number): BpEl[] {
  return [{ ...SVGEL(x, y, w, h, hubSvgMarkup()), name: 'Hub diagram' }]
}

/** Dark-page stat row: Gelasio numerals, orange plus, hairline dividers. */
export function makeStatRowDark(
  x: number,
  y: number,
  w: number,
  stats: { value: string; label: string }[] = [
    { value: '2,250+', label: 'People enabled' },
    { value: '340+', label: 'Workflows automated' },
    { value: '210+', label: 'Connected systems' },
    { value: '13,900+', label: 'Active users' },
  ],
): BpEl[] {
  const els: BpEl[] = []
  const colW = w / stats.length
  stats.forEach((s, i) => {
    const cx = x + i * colW
    els.push(
      R(cx + 6, y - 4, 22, 3, BP.yellow, {
        name: `Stat ${i + 1} tick`,
        gradientTo: BP.orange,
        gradientAngle: 90,
      }),
      T(cx + 6, y + 4, colW - 12, 40, s.value, 'stat-numeral', { name: `Stat ${i + 1}`, color: BP.white, size: 28, align: 'left' }),
      T(cx + 6, y + 50, colW - 16, 28, s.label, 'body', { name: `Stat ${i + 1} label`, color: '#C9D6E4', size: 9, leading: 12 }),
    )
    if (i > 0) els.push(L(cx, y + 6, 0, 64, 'rgba(255,255,255,0.25)', { name: 'Stat divider' }))
  })
  return els
}

/** Three pattern cards: first navy (recommended), others bordered. */
export function makePatternCards(
  x: number,
  y: number,
  w: number,
  h: number,
  cards: { title: string; tag?: string; delivers: string; risk: string; note: string }[] = [
    { title: 'Platform + domain teams', tag: 'Recommended', delivers: 'Central platform provides models, tooling and guardrails. Domain teams own workflow outcomes.', risk: 'Needs platform discipline.', note: 'Scales to many use cases.' },
    { title: 'Hub-and-spoke', delivers: 'A centre builds standards; spokes execute in each function.', risk: 'Risk: bottleneck at the centre.', note: 'Good for early-stage organisations.' },
    { title: 'Federated + shared governance', delivers: 'Capability embedded in business units; shared governance enforces standards.', risk: 'Risk: fragmented tools.', note: 'Suits autonomous divisions.' },
  ],
): BpEl[] {
  const gap = 16
  const colW = (w - gap * (cards.length - 1)) / cards.length
  const els: BpEl[] = []
  cards.forEach((c, i) => {
    const cx = x + i * (colW + gap)
    const dark = i === 0
    els.push(
      R(cx, y, colW, h, dark ? BP.navy : BP.white, {
        name: `Pattern card ${i + 1}`,
        shape: 'roundRect',
        radius: 8,
        gradientTo: dark ? BP.blueDark : BP.calloutTint,
        gradientAngle: 135,
        stroke: dark ? null : '#D8DEE4',
        strokeWidth: dark ? 0 : 1,
        shadow: true,
      }),
      T(cx + 16, y + 16, colW - 32, 34, c.title, 'subhead', { name: 'Pattern title', color: dark ? BP.white : BP.navy, size: 12.5, leading: 16 }),
      ...(c.tag
        ? [T(cx + 16, y + 52, colW - 32, 12, c.tag, 'caption', { name: 'Pattern tag', color: BP.blueBright, bold: true, weight: 700, italic: false, uppercase: true, size: 8 })]
        : []),
      T(cx + 16, y + (c.tag ? 70 : 56), colW - 32, h - 104, `**What it delivers:** ${c.delivers}\n\n**Risk:** ${c.risk}`, 'body', {
        name: 'Pattern body',
        color: dark ? BP.white : BP.navy,
        size: 8.5,
      }),
      L(cx + 16, y + h - 34, colW - 32, 0, dark ? 'rgba(255,255,255,0.3)' : '#D8DEE4', { name: 'Pattern rule' }),
      T(cx + 16, y + h - 26, colW - 32, 20, c.note, 'caption', {
        name: 'Pattern note',
        color: BP.orange,
        italic: true,
      }),
    )
  })
  return els
}

/** Outcome story block: eyebrow + stage chips, headline, yellow-rule
 *  outcome paragraph, then How / Why columns. */
export function makeOutcomeBlock(
  x: number,
  y: number,
  w: number,
  opts: {
    eyebrow: string
    title: string
    chips?: string[]
    outcome: string
    how: string
    why: string
    card?: boolean
  },
): BpEl[] {
  const els: BpEl[] = []
  const pad = opts.card ? 20 : 0
  const bx = x + pad
  const bw = w - pad * 2
  if (opts.card) {
    els.push(
      R(x, y, w, 184, BP.white, {
        name: 'Outcome card',
        shape: 'roundRect',
        radius: 8,
        stroke: '#D8DEE4',
        strokeWidth: 1,
        gradientTo: BP.calloutTint,
        gradientAngle: 150,
        shadow: true,
      }),
    )
  }
  els.push(T(bx, y + (opts.card ? 16 : 4), bw * 0.62, 14, opts.eyebrow.toUpperCase(), 'eyebrow', { name: 'Outcome eyebrow', size: 9 }))
  let chipX = bx + bw
  for (const chip of [...(opts.chips ?? [])].reverse()) {
    const cw = chip.length * 7.4 + 18
    els.push(
      R(chipX - cw - 6, y + (opts.card ? 14 : 2), cw, 18, BP.blueMid, {
        name: `Stage chip ${chip}`,
        shape: 'roundRect',
        radius: 9,
        gradientTo: BP.blueDark,
        gradientAngle: 120,
        shadow: true,
      }),
      T(chipX - cw - 6, y + (opts.card ? 18 : 6), cw, 12, chip, 'chip', { name: 'Stage chip label', size: 7.5, valign: 'middle' }),
    )
    chipX -= cw + 6
  }
  els.push(T(bx, y + (opts.card ? 38 : 26), bw, 24, opts.title, 'subhead', { name: 'Outcome headline', size: 16, color: BP.navy }))
  const oy = y + (opts.card ? 68 : 58)
  els.push(
    R(bx, oy, 3, 44, BP.yellow, { name: 'Outcome rule', gradientTo: BP.orange, gradientAngle: 180 }),
    T(bx + 16, oy, bw - 16, 48, `**The outcome:** ${opts.outcome}`, 'body', { name: 'Outcome text', size: 9.5, leading: 14 }),
    T(bx, oy + 56, bw / 2 - 12, 52, `**How it happened:** ${opts.how}`, 'small', { name: 'How it happened', size: 8.5, leading: 12 }),
    T(bx + bw / 2 + 12, oy + 56, bw / 2 - 12, 52, `**Why it worked:** ${opts.why}`, 'small', { name: 'Why it worked', size: 8.5, leading: 12 }),
  )
  return els
}
