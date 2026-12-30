/* ------------------------------------------------------------------
 * Blueprint document model.
 * Geometry is stored in POINTS on a US Letter page (612 × 792 pt):
 * 1 pt = 1 CSS px at 100% zoom, so the editor, the browser print
 * pipeline and the PDF all share one exact coordinate space.
 * ------------------------------------------------------------------ */

export type BpHAlign = 'left' | 'center' | 'right' | 'justify'
export type BpVAlign = 'top' | 'middle' | 'bottom'

export interface BpBase {
  id: string
  name?: string
  x: number // pt
  y: number // pt
  w: number // pt
  h: number // pt
  rotation: number // degrees, clockwise
  opacity: number // 0..1
  locked?: boolean
  hidden?: boolean
}

export interface BpTextEl extends BpBase {
  kind: 'text'
  text: string // markup: **bold** · *italic/accent* · ^gelasio^ · __underline__
  /** paragraph style id from tokens.ts (drives the Styles panel) */
  styleId: string
  font: string // 'Montserrat' | 'Gelasio'
  weight: number // 300..800
  size: number // pt
  leading: number | null // pt; null = size * lineSpacing
  lineSpacing: number // multiple, used when leading is null
  color: string
  bold: boolean
  italic: boolean
  underline: boolean
  /** italic runs render in Gelasio (the accent-word treatment) */
  accentGelasio: boolean
  accentScale: number // size multiplier for accent runs
  uppercase: boolean
  align: BpHAlign
  valign: BpVAlign
  charSpacing: number // pt
  bullets: boolean
  fill: string | null
  padding: number // pt
}

export type BpImageFit = 'cover' | 'contain' | 'stretch'

export type BpImageFrame = 'clean' | 'keyline' | 'card' | 'caption' | 'overlay'

export interface BpImageEl extends BpBase {
  kind: 'image'
  src: string // data: URL or URL; '' renders an editable placeholder
  fit: BpImageFit
  radius: number // pt
  borderColor: string | null
  borderWidth: number // pt
  alt: string
  /** premium framing preset (undefined = clean) */
  frame?: BpImageFrame
  /** caption shown in caption/overlay frames */
  caption?: string
  focalX?: number // 0..100 (% object position)
  focalY?: number // 0..100
  shadow?: boolean
}

export interface BpRectEl extends BpBase {
  kind: 'rect' // backgrounds, callout boxes, bars, chips
  shape: 'rect' | 'roundRect' | 'ellipse'
  fill: string | null
  fillOpacity: number // 0..1
  /** premium gradient: when set, fill lerps to this colour at gradientAngle */
  gradientTo?: string | null
  gradientAngle?: number // CSS deg, default 135
  shadow?: boolean // soft elevation shadow
  stroke: string | null
  strokeWidth: number // pt
  dash: 'solid' | 'dash' | 'dot'
  radius: number // pt (roundRect)
}

export interface BpLineEl extends BpBase {
  kind: 'line'
  color: string
  width: number // pt thickness
  dash: 'solid' | 'dash' | 'dot'
}

export interface BpTableEl extends BpBase {
  kind: 'table'
  /** column widths as fractions of the table width (normalised on render) */
  columns: number[]
  rows: string[][] // rows[0] is the header row when headerRow is true
  headerRow: boolean
  headerFill: string
  headerColor: string
  firstColBold: boolean
  ruleColor: string
  cellPadding: number // pt
  fontSize: number // pt (body)
  headerSize: number // pt
}

export interface BpSvgEl extends BpBase {
  kind: 'svg'
  markup: string // inline SVG markup; '' renders a placeholder
}

/** Clickable button: label + hyperlink (opens in a new tab from Preview
 *  and in the exported PDF; inert while editing on the canvas). */
export interface BpButtonEl extends BpBase {
  kind: 'button'
  label: string
  href: string
  fill: string | null
  fillOpacity: number // 0..1
  gradientTo?: string | null
  gradientAngle?: number // CSS deg, default 120
  ink: string // label colour
  fontSize: number // pt
  bold: boolean
  uppercase: boolean
  charSpacing: number // pt
  align: 'left' | 'center' | 'right'
  radius: number // pt (999 = pill)
  stroke: string | null
  strokeWidth: number // pt
  shadow: boolean
}

export type BpEl = BpTextEl | BpImageEl | BpRectEl | BpLineEl | BpTableEl | BpSvgEl | BpButtonEl

/** One blurred colour glow on a page background ("blur colors in side only").
 *  x/y are fractions of page width/height (0..1), r a fraction of page width. */
export interface BpBgOrb {
  x: number
  y: number
  r: number
  color: string
  opacity: number // 0..1
}

export interface BpPageBackground {
  color: string
  imageSrc: string
  imageFit: 'cover' | 'contain'
  overlay: string | null
  overlayOpacity: number // 0..1
  /** premium cover effects (all optional in older saved docs) */
  gradientTo?: string | null // gradient end colour (starts at `color`)
  gradientAngle?: number // CSS deg, default 135
  orbs?: BpBgOrb[] // blurred side/corner glows
  blueprint?: boolean // order-blueprint line-art overlay, ink auto-adapts to bg
  blueprintSeed?: number
  grid?: boolean // graph-paper overlay
  vignette?: boolean // soft edge darkening
}

export interface BpPage {
  id: string
  /** template id it was built from ('blank' | 'cover' | …) */
  templateId: string
  name: string
  bg: BpPageBackground
  elements: BpEl[] // z-order = array order
}

export interface BlueprintDoc {
  schema: number
  id: string
  title: string
  /** replaces {company} in footers */
  company: string
  pages: BpPage[]
}

export interface BpProject {
  doc: BlueprintDoc
  savedAt: number
  app: string
}

export const isBpText = (e: BpEl): e is BpTextEl => e.kind === 'text'
export const isBpImage = (e: BpEl): e is BpImageEl => e.kind === 'image'
export const isBpRect = (e: BpEl): e is BpRectEl => e.kind === 'rect'
export const isBpLine = (e: BpEl): e is BpLineEl => e.kind === 'line'
export const isBpTable = (e: BpEl): e is BpTableEl => e.kind === 'table'
export const isBpSvg = (e: BpEl): e is BpSvgEl => e.kind === 'svg'
