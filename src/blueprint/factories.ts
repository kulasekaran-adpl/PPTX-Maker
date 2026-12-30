/* ------------------------------------------------------------------
 * Element factories for the Blueprint editor.
 * Mirrors the T()/S() helpers in templates/skyBlue.ts, but in points
 * and driven by the Blueprint paragraph styles.
 * ------------------------------------------------------------------ */

import type { BpButtonEl, BpEl, BpImageEl, BpLineEl, BpRectEl, BpSvgEl, BpTableEl, BpTextEl } from './types'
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

/** Button element factory — gradient pill by default, fully styleable. */
export function BUTTON(
  x: number,
  y: number,
  w: number,
  h: number,
  label = 'Learn more',
  href = '',
  o: Partial<BpButtonEl> = {},
): BpButtonEl {
  return {
    id: uid('bpb'),
    kind: 'button',
    label,
    href,
    fill: BP.blueMid,
    fillOpacity: 1,
    gradientTo: BP.blueDark,
    gradientAngle: 120,
    ink: BP.white,
    fontSize: 12,
    bold: true,
    uppercase: false,
    charSpacing: 0.4,
    align: 'center',
    radius: 999,
    stroke: null,
    strokeWidth: 0,
    shadow: true,
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 1,
    ...o,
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

/* --------------------- premium vector art generators ---------------------
 * Deterministic SVG artwork in the exact brand palette: faint technical
 * blueprint linework, graph paper, multi-square mosaics, a three-stage
 * wheel, a maturity curve chart, stacked layers and a hub diagram.
 * ------------------------------------------------------------------ */

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Faint graph-paper grid (light for white pages, dark for navy pages). */
export function gridPatternMarkup(w: number, h: number, dark = false): string {
  const step = 22
  const stroke = dark ? 'rgba(255,255,255,0.09)' : 'rgba(0,69,123,0.08)'
  let lines = ''
  for (let x = step; x < w; x += step) lines += `<line x1="${x}" y1="0" x2="${x}" y2="${h}"/>`
  for (let y = step; y < h; y += step) lines += `<line x1="0" y1="${y}" x2="${w}" y2="${y}"/>`
  const fid = `gp${Math.round(w)}x${Math.round(h)}${dark ? 'd' : 'l'}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" width="100%" height="100%"><defs><linearGradient id="${fid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0.5" stop-color="#FFFFFF"/><stop offset="1" stop-color="#000000"/></linearGradient><mask id="${fid}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect x="0" y="0" width="${w}" height="${h}" fill="url(#${fid})"/></mask></defs><g stroke="${stroke}" stroke-width="1" mask="url(#${fid}m)">${lines}</g></svg>`
}

/** Relative luminance (0..1) of a hex colour — used to auto-pick ink. */
export function hexLuminance(hex: string | null | undefined): number {
  if (!hex) return 1
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  if (h.length !== 6 && h.length !== 8) return 1
  const r = parseInt(h.slice(0, 2), 16) / 255
  const g = parseInt(h.slice(2, 4), 16) / 255
  const b = parseInt(h.slice(4, 6), 16) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** True when the background is dark, so light (white) ink should be used. */
export function inkIsLightForBg(hex: string | null | undefined): boolean {
  return hexLuminance(hex) < 0.42
}

/** Lighten (f>0) or darken (f<0) a hex colour by fraction f in [-1,1]. */
export function shadeHex(hex: string, f: number): string {
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  if (h.length !== 6) return hex
  const m = (c: number) => {
    const v = f >= 0 ? Math.round(c + (255 - c) * f) : Math.round(c * (1 + f))
    return Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')
  }
  return `#${m(parseInt(h.slice(0, 2), 16))}${m(parseInt(h.slice(2, 4), 16))}${m(parseInt(h.slice(4, 6), 16))}`
}

/**
 * Premium order-themed blueprint linework: flowing order streams with
 * processing nodes and arrowheads, an order manifest checklist card, a
 * numbered step sequence, target rings, dimension lines and rulers.
 * `dark` picks white ink (for navy/dark pages) or blueprint-blue ink.
 */
export function blueprintArtMarkup(w = 612, h = 792, dark = true, seed = 7): string {
  const rand = rng(seed)
  const ink = dark ? '#FFFFFF' : '#00457B'
  const gid = `bp${seed}`
  const op = dark ? 0.17 : 0.14
  const parts: string[] = []
  const label = (x: number, y: number, text: string, size = 8) =>
    `<text x="${x}" y="${y}" fill="${ink}" stroke="none" font-family="Montserrat, sans-serif" font-size="${size}" letter-spacing="2.5" opacity="0.8">${text}</text>`

  /* flowing order streams — routed lines, nodes, arrowheads */
  for (let sLine = 0; sLine < 7; sLine++) {
    let x = Math.round(rand() * w * 0.22)
    let y = Math.round(h * (0.07 + sLine * 0.125) + rand() * 16)
    const pts: [number, number][] = [[x, y]]
    for (let k = 0; k < 4; k++) {
      x += Math.round(56 + rand() * 130)
      pts.push([x, y])
      if (rand() > 0.55) {
        y = Math.max(16, Math.min(h - 16, y + Math.round((rand() - 0.5) * 84)))
        pts.push([x, y])
      }
    }
    parts.push(`<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none"/>`)
    const [ex, ey] = pts[pts.length - 1]
    parts.push(`<path d="M ${ex - 13} ${ey - 5} L ${ex} ${ey} L ${ex - 13} ${ey + 5}" fill="none"/>`)
    pts.forEach(([nx, ny], idx) => {
      if (idx === 0 || idx === pts.length - 1) return
      if (idx % 2 === 0) parts.push(`<rect x="${nx - 5}" y="${ny - 5}" width="10" height="10" fill="none"/>`)
      else parts.push(`<circle cx="${nx}" cy="${ny}" r="4" fill="none"/>`)
    })
    if (sLine % 2 === 0) parts.push(label(pts[1][0] + 10, pts[1][1] - 8, `ORD-${1040 + sLine * 137}`))
  }

  /* order manifest checklist card */
  const mx = Math.round(w * (0.56 + rand() * 0.16))
  const my = Math.round(h * (0.08 + rand() * 0.12))
  const mw = 156
  const mh = 108
  parts.push(`<rect x="${mx}" y="${my}" width="${mw}" height="${mh}" fill="none"/>`)
  parts.push(label(mx + 12, my + 15, 'ORDER MANIFEST', 7.5))
  parts.push(`<line x1="${mx}" y1="${my + 22}" x2="${mx + mw}" y2="${my + 22}"/>`)
  for (let i = 0; i < 3; i++) {
    const ry = my + 34 + i * 24
    parts.push(`<rect x="${mx + 12}" y="${ry}" width="11" height="11" fill="none"/>`)
    if (i < 2) parts.push(`<path d="M ${mx + 14} ${ry + 6} L ${mx + 17} ${ry + 9} L ${mx + 22} ${ry + 2}" fill="none"/>`)
    parts.push(`<line x1="${mx + 32}" y1="${ry + 6}" x2="${mx + mw - 16 - i * 22}" y2="${ry + 6}" opacity="0.65"/>`)
  }

  /* numbered step sequence (left rail) */
  const sx = Math.round(w * (0.055 + rand() * 0.05))
  const sy = Math.round(h * (0.34 + rand() * 0.08))
  parts.push(`<line x1="${sx}" y1="${sy}" x2="${sx}" y2="${sy + 150}"/>`)
  for (let i = 0; i < 4; i++) {
    const cy = sy + i * 50
    parts.push(`<circle cx="${sx}" cy="${cy}" r="13" fill="none"/>`)
    parts.push(
      `<text x="${sx}" y="${cy + 3}" text-anchor="middle" fill="${ink}" stroke="none" font-family="Montserrat, sans-serif" font-size="8" font-weight="700">0${i + 1}</text>`,
    )
    parts.push(`<line x1="${sx + 20}" y1="${cy}" x2="${sx + 64}" y2="${cy}" opacity="0.6"/>`)
  }
  parts.push(label(sx + 20, sy - 18, 'SEQUENCE'))

  /* target rings with crosshair ticks (top-right) */
  const tx = Math.round(w * 0.84)
  const ty = Math.round(h * 0.15)
  ;[72, 49, 26].forEach((r) => parts.push(`<circle cx="${tx}" cy="${ty}" r="${r}" fill="none"/>`))
  parts.push(`<line x1="${tx - 88}" y1="${ty}" x2="${tx - 76}" y2="${ty}"/>`)
  parts.push(`<line x1="${tx + 76}" y1="${ty}" x2="${tx + 88}" y2="${ty}"/>`)
  parts.push(`<line x1="${tx}" y1="${ty - 88}" x2="${tx}" y2="${ty - 76}"/>`)
  parts.push(`<line x1="${tx}" y1="${ty + 76}" x2="${tx}" y2="${ty + 88}"/>`)
  parts.push(label(tx - 30, ty + 104, 'FLOW 03'))

  /* large ghost rings + soft glows */
  const gx = Math.round(w * (0.2 + rand() * 0.5))
  const gy = Math.round(h * (0.35 + rand() * 0.4))
  parts.push(`<circle cx="${gx}" cy="${gy}" r="150" fill="none" opacity="0.5"/>`)
  parts.push(`<circle cx="${gx}" cy="${gy}" r="96" fill="none" opacity="0.7"/>`)

  /* dimension line (top) + ruler (bottom) */
  const dy = 26
  parts.push(`<line x1="40" y1="${dy}" x2="${w - 40}" y2="${dy}" opacity="0.8"/>`)
  parts.push(`<path d="M 40 ${dy - 4} L 40 ${dy + 4} M ${w - 40} ${dy - 4} L ${w - 40} ${dy + 4}" fill="none"/>`)
  parts.push(label(40, dy - 8, `612 PT · LETTER`))
  const ry2 = h - 26
  let ruler = `<line x1="24" y1="${ry2}" x2="${w - 24}" y2="${ry2}" opacity="0.8"/>`
  for (let x = 24; x <= w - 24; x += 18) {
    const tall = Math.round((x - 24) / 18) % 5 === 0
    ruler += `<line x1="${x}" y1="${ry2}" x2="${x}" y2="${ry2 - (tall ? 12 : 6)}" opacity="0.7"/>`
  }
  parts.push(ruler)

  /* scattered order tags */
  for (let i = 0; i < 5; i++) {
    const lx = Math.round(40 + rand() * (w - 160))
    const ly = Math.round(60 + rand() * (h - 160))
    parts.push(label(lx, ly, `ORD-${2200 + i * 311}`))
    parts.push(`<rect x="${lx}" y="${ly + 6}" width="9" height="9" fill="none" opacity="0.85"/>`)
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"><defs><radialGradient id="${gid}g"><stop offset="0" stop-color="${ink}" stop-opacity="0.12"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></radialGradient></defs><circle cx="${gx}" cy="${gy}" r="190" fill="url(#${gid}g)" stroke="none"/><g stroke="${ink}" stroke-opacity="${op}" stroke-width="1" fill="none">${parts.join('')}</g></svg>`
}

/** Multi-square mosaic: gradient tiles, outline tiles, dot cluster, accents. */
export function mosaicSvgMarkup(): string {
  let dots = ''
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 7; c++) dots += `<circle cx="${336 + c * 22}" cy="${168 + r * 18}" r="2.2" fill="#00A8EB" opacity="${0.35 + ((r + c) % 3) * 0.2}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 492 224" width="100%" height="100%">
  <defs>
    <linearGradient id="mNavy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16263F"/><stop offset="1" stop-color="#0F1A2D"/></linearGradient>
    <linearGradient id="mBlue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0093D4"/><stop offset="1" stop-color="#00457B"/></linearGradient>
    <linearGradient id="mBright" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1DB6F5"/><stop offset="1" stop-color="#0081BC"/></linearGradient>
  </defs>
  <rect x="0" y="0" width="148" height="148" rx="6" fill="url(#mNavy)"/>
  <text x="18" y="62" fill="#FFFFFF" opacity="0.16" font-family="Gelasio, serif" font-style="italic" font-size="64">01</text>
  <text x="18" y="112" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="17" font-weight="700">Strategy</text>
  <text x="18" y="131" fill="#FFFFFF" opacity="0.65" font-family="Montserrat, sans-serif" font-size="10">Outcome · owner · measure</text>
  <rect x="156" y="0" width="92" height="92" rx="6" fill="url(#mBright)"/>
  <rect x="170" y="14" width="64" height="64" rx="3" fill="none" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="1.5"/>
  <text x="202" y="56" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="15" font-weight="800">02</text>
  <rect x="256" y="0" width="70" height="70" rx="6" fill="#FEC247"/>
  <text x="291" y="44" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="13" font-weight="700">Talent</text>
  <rect x="334" y="0" width="158" height="70" rx="6" fill="none" stroke="#0081BC" stroke-width="1.5"/>
  <text x="350" y="34" fill="#00457B" font-family="Montserrat, sans-serif" font-size="12" font-weight="700">Data &amp; context</text>
  <text x="350" y="52" fill="#969696" font-family="Montserrat, sans-serif" font-size="9.5">Trusted · governed · shared</text>
  <polygon points="156,148 248,148 156,224" fill="#00A8EB" opacity="0.9"/>
  <rect x="256" y="78" width="70" height="70" rx="6" fill="url(#mBlue)"/>
  <text x="291" y="119" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="12" font-weight="700">Platform</text>
  <rect x="334" y="78" width="70" height="70" rx="6" fill="#FF9D16"/>
  <text x="369" y="119" text-anchor="middle" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="12" font-weight="700">Security</text>
  <rect x="412" y="78" width="80" height="70" rx="6" fill="#0F1A2D"/>
  <text x="452" y="119" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="12" font-weight="700">Adopt</text>
  ${dots}
  <rect x="0" y="156" width="70" height="68" rx="6" fill="#00457B"/>
  <text x="35" y="196" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="12" font-weight="700">Ops</text>
  <rect x="78" y="156" width="148" height="68" rx="6" fill="none" stroke="#0F1A2D" stroke-width="1.5"/>
  <text x="94" y="196" fill="#0F1A2D" font-family="Montserrat, sans-serif" font-size="12" font-weight="700">Operating model</text>
  <rect x="234" y="156" width="92" height="68" rx="6" fill="#E8F4FB"/>
  <text x="280" y="196" text-anchor="middle" fill="#00457B" font-family="Montserrat, sans-serif" font-size="12" font-weight="700">Measure</text>
</svg>`
}

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180
  return [Math.round((cx + r * Math.cos(a)) * 10) / 10, Math.round((cy + r * Math.sin(a)) * 10) / 10]
}

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const [x0, y0] = polar(cx, cy, r, a0)
  const [x1, y1] = polar(cx, cy, r, a1)
  return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`
}

/** Three-stage circular wheel with hub, rings and foundation pill. */
export function wheelSvgMarkup(): string {
  const cx = 200
  const cy = 182
  const label = (deg: number, text: string, r = 112) => {
    const [x, y] = polar(cx, cy, r, deg)
    return `<text x="${x}" y="${y + 5}" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="14" font-weight="700" letter-spacing="2">${text}</text>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" height="100%">
  <circle cx="${cx}" cy="${cy}" r="172" fill="none" stroke="#FF9D16" stroke-width="2.5"/>
  <circle cx="${cx}" cy="${cy}" r="160" fill="none" stroke="#FEC247" stroke-width="1" opacity="0.65"/>
  <path d="${arcPath(cx, cy, 128, -82, 22)}" fill="none" stroke="#00A8EB" stroke-width="52"/>
  <path d="${arcPath(cx, cy, 128, 34, 138)}" fill="none" stroke="#FF9D16" stroke-width="52"/>
  <path d="${arcPath(cx, cy, 128, 150, 254)}" fill="none" stroke="#00457B" stroke-width="52"/>
  <path d="${arcPath(cx, cy, 128, 266, 356)}" fill="none" stroke="#0081BC" stroke-width="52" opacity="0.85"/>
  <circle cx="${cx}" cy="${cy}" r="58" fill="#0F1A2D" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="1.5"/>
  <text x="${cx}" y="${cy - 2}" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="15" font-weight="800">CORE</text>
  <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="#FFFFFF" opacity="0.65" font-family="Montserrat, sans-serif" font-size="9.5">programme</text>
  ${label(-30, 'STAGE 1')}
  ${label(86, 'STAGE 2')}
  ${label(202, 'STAGE 3')}
  ${label(311, 'STAGE 4', 112)}
  <rect x="110" y="358" width="180" height="26" rx="13" fill="#0F1A2D" stroke="#FF9D16" stroke-width="1.5"/>
  <text x="200" y="375" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="10.5" font-weight="700" letter-spacing="2.5">FOUNDATION</text>
</svg>`
}

/** Dark maturity-curve chart panel artwork (axes, curves, labels). */
export function chartSvgMarkup(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 492 268" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
  <defs><linearGradient id="cBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#10233D"/><stop offset="1" stop-color="#081120"/></linearGradient></defs>
  <rect x="0" y="0" width="492" height="268" fill="url(#cBg)"/>
  <g stroke="#FFFFFF" stroke-opacity="0.07"><line x1="70" y1="86" x2="356" y2="86"/><line x1="70" y1="126" x2="356" y2="126"/><line x1="70" y1="166" x2="356" y2="166"/><line x1="70" y1="206" x2="356" y2="206"/></g>
  <line x1="70" y1="58" x2="70" y2="218" stroke="#FFFFFF" stroke-opacity="0.4"/>
  <line x1="70" y1="218" x2="356" y2="218" stroke="#FFFFFF" stroke-opacity="0.4"/>
  <path d="M70 202 C150 152 244 96 356 66" fill="none" stroke="#FEC247" stroke-width="2.5"/>
  <path d="M70 198 C160 166 260 150 356 152" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="6 5" opacity="0.85"/>
  <path d="M70 204 C180 188 280 208 356 214" fill="none" stroke="#FF9D16" stroke-width="2"/>
  <path d="M70 200 C122 174 162 176 176 202 C186 222 180 240 188 254" fill="none" stroke="#00A8EB" stroke-width="2.5"/>
  <text x="368" y="70" fill="#FEC247" font-family="Montserrat, sans-serif" font-size="11.5" font-weight="700">Leading path</text>
  <text x="368" y="85" fill="#FFFFFF" opacity="0.6" font-family="Montserrat, sans-serif" font-size="8.5">Strategic orchestration</text>
  <text x="368" y="97" fill="#FFFFFF" opacity="0.6" font-family="Montserrat, sans-serif" font-size="8.5">unlocks full potential.</text>
  <text x="368" y="148" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="11.5" font-weight="700">Plateau</text>
  <text x="368" y="163" fill="#FFFFFF" opacity="0.6" font-family="Montserrat, sans-serif" font-size="8.5">Basic orchestration:</text>
  <text x="368" y="175" fill="#FFFFFF" opacity="0.6" font-family="Montserrat, sans-serif" font-size="8.5">diminishing returns.</text>
  <text x="368" y="212" fill="#FF9D16" font-family="Montserrat, sans-serif" font-size="11.5" font-weight="700">Dead end</text>
  <text x="368" y="227" fill="#FFFFFF" opacity="0.6" font-family="Montserrat, sans-serif" font-size="8.5">Tools without integration.</text>
  <text x="150" y="238" fill="#00A8EB" font-family="Montserrat, sans-serif" font-size="11" font-weight="700">Trust ceiling</text>
  <text x="150" y="252" fill="#FFFFFF" opacity="0.6" font-family="Montserrat, sans-serif" font-size="8.5">Without governance, value stalls early.</text>
  <text x="30" y="140" transform="rotate(-90 30 140)" text-anchor="middle" fill="#FFFFFF" opacity="0.75" font-family="Montserrat, sans-serif" font-size="9.5" font-weight="700" letter-spacing="1">MATURITY</text>
  <text x="213" y="258" text-anchor="middle" fill="#FFFFFF" opacity="0.75" font-family="Montserrat, sans-serif" font-size="9.5" font-weight="700" letter-spacing="1">ADOPTION →</text>
</svg>`
}

/** Stacked isometric layer slabs. */
export function layersSvgMarkup(): string {
  const slab = (cy: number, top: string, left: string, right: string, label: string, dark: boolean) => {
    const cx = 196
    const w = 196
    const d = 34
    const t = 16
    const ink = dark ? '#FFFFFF' : '#0F1A2D'
    return `<polygon points="${cx},${cy - d} ${cx + w / 2},${cy} ${cx},${cy + d} ${cx - w / 2},${cy}" fill="${top}"/>
    <polygon points="${cx - w / 2},${cy} ${cx},${cy + d} ${cx},${cy + d + t} ${cx - w / 2},${cy + t}" fill="${left}"/>
    <polygon points="${cx + w / 2},${cy} ${cx},${cy + d} ${cx},${cy + d + t} ${cx + w / 2},${cy + t}" fill="${right}"/>
    <text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="${ink}" font-family="Montserrat, sans-serif" font-size="13" font-weight="800" letter-spacing="2">${label}</text>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 492 264" width="100%" height="100%">
  ${slab(48, '#FEC247', '#E8A81E', '#F5B93B', 'EXPERIENCE', false)}
  ${slab(104, '#00A8EB', '#0077B4', '#0093D4', 'INTELLIGENCE', true)}
  ${slab(160, '#0081BC', '#005D86', '#0072A5', 'PLATFORM', true)}
  ${slab(216, '#0F1A2D', '#060B14', '#131F33', 'FOUNDATION', true)}
  <g font-family="Montserrat, sans-serif" font-size="10.5" fill="#969696">
    <text x="330" y="52">Where people meet the system</text>
    <text x="330" y="108">Models · agents · decisions</text>
    <text x="330" y="164">Apps · data · integration</text>
    <text x="330" y="220">Security · governance · cloud</text>
  </g>
  <g stroke="#D8DEE4"><line x1="312" y1="48" x2="322" y2="48"/><line x1="312" y1="104" x2="322" y2="104"/><line x1="312" y1="160" x2="322" y2="160"/><line x1="312" y1="212" x2="322" y2="216"/></g>
</svg>`
}

/** Hub-and-spoke diagram with orbiting capability nodes. */
export function hubSvgMarkup(): string {
  const cx = 246
  const cy = 146
  const nodes: [string, string, string][] = [
    ['Apps', '#0F1A2D', '#FFFFFF'],
    ['Data', '#0081BC', '#FFFFFF'],
    ['Cloud', '#00A8EB', '#FFFFFF'],
    ['Security', '#FEC247', '#0F1A2D'],
    ['People', '#00457B', '#FFFFFF'],
    ['Measure', '#FF9D16', '#0F1A2D'],
  ]
  let spokes = ''
  let circles = ''
  nodes.forEach((n, i) => {
    const [x, y] = polar(cx, cy, 112, i * 60 - 90)
    spokes += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#0081BC" stroke-width="1.5" opacity="0.55"/>`
    circles += `<circle cx="${x}" cy="${y}" r="27" fill="${n[1]}"/><text x="${x}" y="${y + 4}" text-anchor="middle" fill="${n[2]}" font-family="Montserrat, sans-serif" font-size="10.5" font-weight="800">${n[0]}</text>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 492 292" width="100%" height="100%">
  <circle cx="${cx}" cy="${cy}" r="122" fill="none" stroke="#0081BC" stroke-opacity="0.4" stroke-dasharray="3 6"/>
  ${spokes}
  <rect x="${cx - 78}" y="${cy - 30}" width="156" height="60" rx="10" fill="#0F1A2D"/>
  <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, sans-serif" font-size="13" font-weight="800" letter-spacing="1.5">CORE PLATFORM</text>
  <text x="${cx}" y="${cy + 15}" text-anchor="middle" fill="#FFFFFF" opacity="0.65" font-family="Montserrat, sans-serif" font-size="9.5">shared services · governance</text>
  ${circles}
</svg>`
}

/** Deep-copy elements with fresh ids (duplicate page / element). */
export function cloneEls(els: BpEl[]): BpEl[] {
  return els.map((e) => ({ ...e, id: uid('bp') }))
}
