/* ------------------------------------------------------------------
 * Element factories for the Blueprint editor.
 * Mirrors the T()/S() helpers in templates/skyBlue.ts, but in points
 * and driven by the Blueprint paragraph styles.
 * ------------------------------------------------------------------ */

import type { BpEl, BpImageEl, BpLineEl, BpRectEl, BpSvgEl, BpTableEl, BpTextEl } from './types'
import { BP, paragraphStyleById } from './tokens'
import { uid } from '../lib/util'

type TextOpts = Partial<BpTextEl>

export function T(
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  styleId = 'body',
  o: TextOpts = {},
): BpTextEl {
  const st = paragraphStyleById(styleId)
  return {
    id: uid('bpt'),
    kind: 'text',
    text,
    styleId,
    font: st.font,
    weight: st.weight,
    size: st.size,
    leading: st.leading,
    lineSpacing: st.leading ? st.leading / st.size : 1.25,
    color: st.color,
    bold: st.weight >= 700,
    italic: st.italic,
    underline: false,
    accentGelasio: !!st.accentGelasio,
    accentScale: st.accentScale ?? 1,
    uppercase: !!st.uppercase,
    align: st.align ?? 'left',
    valign: 'top',
    charSpacing: st.charSpacing,
    bullets: false,
    fill: null,
    padding: 0,
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    ...o,
  }
}

type RectOpts = Partial<BpRectEl>

export function R(
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string | null = BP.blueMid,
  o: RectOpts = {},
): BpRectEl {
  return {
    id: uid('bpr'),
    kind: 'rect',
    shape: 'rect',
    fill,
    fillOpacity: 1,
    stroke: null,
    strokeWidth: 0,
    dash: 'solid',
    radius: 0,
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    ...o,
  }
}

export function L(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string = '#D8DEE4',
  o: Partial<BpLineEl> = {},
): BpLineEl {
  return {
    id: uid('bpl'),
    kind: 'line',
    color,
    width: 0.75,
    dash: 'solid',
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    ...o,
  }
}

export function IMG(
  x: number,
  y: number,
  w: number,
  h: number,
  src = '',
  o: Partial<BpImageEl> = {},
): BpImageEl {
  return {
    id: uid('bpi'),
    kind: 'image',
    src,
    fit: 'cover',
    radius: 0,
    borderColor: null,
    borderWidth: 0,
    alt: '',
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    ...o,
  }
}

export function TABLE(
  x: number,
  y: number,
  w: number,
  h: number,
  rows: string[][],
  o: Partial<BpTableEl> = {},
): BpTableEl {
  const cols = Math.max(1, ...rows.map((r) => r.length))
  const { columns: given, ...rest } = o
  const columns =
    given && given.length === cols && given.every((n) => Number.isFinite(n) && n > 0)
      ? given
      : Array.from({ length: cols }, () => 1 / cols)
  return {
    id: uid('bpT'),
    kind: 'table',
    columns,
    rows,
    headerRow: true,
    headerFill: BP.navy,
    headerColor: BP.white,
    firstColBold: true,
    ruleColor: '#D8DEE4',
    cellPadding: 7,
    fontSize: 8.5,
    headerSize: 6,
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    ...rest,
  }
}

export const DEFAULT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 492 300" width="100%" height="100%">
  <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#0081BC"/></marker></defs>
  <rect x="6" y="110" width="108" height="64" rx="8" fill="#0F1A2D"/>
  <rect x="192" y="110" width="108" height="64" rx="8" fill="#0081BC"/>
  <rect x="378" y="110" width="108" height="64" rx="8" fill="#00A8EB"/>
  <line x1="114" y1="142" x2="184" y2="142" stroke="#0081BC" stroke-width="3" marker-end="url(#arr)"/>
  <line x1="300" y1="142" x2="370" y2="142" stroke="#0081BC" stroke-width="3" marker-end="url(#arr)"/>
  <text x="60" y="148" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="15" font-weight="600">Step 1</text>
  <text x="246" y="148" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="15" font-weight="600">Step 2</text>
  <text x="432" y="148" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="15" font-weight="600">Step 3</text>
  <text x="60" y="196" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="11">First outcome</text>
  <text x="246" y="196" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="11">Second outcome</text>
  <text x="432" y="196" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="11">Third outcome</text>
</svg>`

export function SVGEL(x: number, y: number, w: number, h: number, markup = DEFAULT_SVG): BpSvgEl {
  return { id: uid('bps'), kind: 'svg', markup, x, y, w, h, rotation: 0, opacity: 1 }
}

/** Deep-copy elements with fresh ids (duplicate page / element). */
export function cloneEls(els: BpEl[]): BpEl[] {
  return els.map((e) => ({ ...e, id: uid('bp') }))
}
