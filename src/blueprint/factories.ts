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
  <defs>
    <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#0081BC"/></marker>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#0F1A2D" flood-opacity="0.16"/></filter>
    <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16263F"/><stop offset="1" stop-color="#0F1A2D"/></linearGradient>
    <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0093D4"/><stop offset="1" stop-color="#00457B"/></linearGradient>
    <linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1DB6F5"/><stop offset="1" stop-color="#0081BC"/></linearGradient>
  </defs>
  <line x1="118" y1="141" x2="180" y2="141" stroke="#0081BC" stroke-width="2.5" marker-end="url(#arr)"/>
  <line x1="304" y1="141" x2="366" y2="141" stroke="#0081BC" stroke-width="2.5" marker-end="url(#arr)"/>
  <circle cx="149" cy="141" r="3.5" fill="#FFFFFF" stroke="#0081BC" stroke-width="2"/>
  <circle cx="335" cy="141" r="3.5" fill="#FFFFFF" stroke="#0081BC" stroke-width="2"/>
  <g filter="url(#soft)">
    <rect x="8" y="102" width="114" height="78" rx="10" fill="url(#g1)"/>
    <rect x="194" y="102" width="114" height="78" rx="10" fill="url(#g2)"/>
    <rect x="380" y="102" width="114" height="78" rx="10" fill="url(#g3)"/>
  </g>
  <circle cx="32" cy="127" r="11" fill="#FEC247"/><text x="32" y="132" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="12" font-weight="800">1</text>
  <circle cx="218" cy="127" r="11" fill="#FEC247"/><text x="218" y="132" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="12" font-weight="800">2</text>
  <circle cx="404" cy="127" r="11" fill="#FEC247"/><text x="404" y="132" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="12" font-weight="800">3</text>
  <text x="65" y="158" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="15" font-weight="700">Step 1</text>
  <text x="251" y="158" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="15" font-weight="700">Step 2</text>
  <text x="437" y="158" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="15" font-weight="700">Step 3</text>
  <text x="65" y="174" text-anchor="middle" fill="#FFFFFF" opacity="0.72" font-family="Montserrat, sans-serif" font-size="9.5">First outcome</text>
  <text x="251" y="174" text-anchor="middle" fill="#FFFFFF" opacity="0.78" font-family="Montserrat, sans-serif" font-size="9.5">Second outcome</text>
  <text x="437" y="174" text-anchor="middle" fill="#FFFFFF" opacity="0.85" font-family="Montserrat, sans-serif" font-size="9.5">Third outcome</text>
  <text x="65" y="206" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="11" font-weight="600">First outcome</text>
  <text x="251" y="206" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="11" font-weight="600">Second outcome</text>
  <text x="437" y="206" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="11" font-weight="600">Third outcome</text>
  <text x="65" y="222" text-anchor="middle" fill="#969696" font-family="Montserrat, sans-serif" font-size="9">Owned · measured · reviewed</text>
  <text x="251" y="222" text-anchor="middle" fill="#969696" font-family="Montserrat, sans-serif" font-size="9">Owned · measured · reviewed</text>
  <text x="437" y="222" text-anchor="middle" fill="#969696" font-family="Montserrat, sans-serif" font-size="9">Owned · measured · reviewed</text>
</svg>`

export function SVGEL(x: number, y: number, w: number, h: number, markup = DEFAULT_SVG): BpSvgEl {
  return { id: uid('bps'), kind: 'svg', markup, x, y, w, h, rotation: 0, opacity: 1 }
}

/** Deep-copy elements with fresh ids (duplicate page / element). */
export function cloneEls(els: BpEl[]): BpEl[] {
  return els.map((e) => ({ ...e, id: uid('bp') }))
}
