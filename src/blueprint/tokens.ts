/* ------------------------------------------------------------------
 * Blueprint design tokens — exact values from the brand spec.
 * Do not invent others: every colour / type value used by the
 * Blueprint templates traces back to this module.
 * ------------------------------------------------------------------ */

export const BP = {
  navy: '#0F1A2D',
  blueDark: '#00457B',
  blueMid: '#0081BC',
  blueBright: '#00A8EB',
  yellow: '#FEC247',
  orange: '#FF9D16',
  gray: '#969696',
  calloutTint: '#E8F4FB',
  white: '#FFFFFF',
} as const

export type BpToken = keyof typeof BP

/** Brand swatches offered as one-click colour in the Blueprint editor. */
export const BP_SWATCHES: { name: string; value: string }[] = [
  { name: 'Navy', value: BP.navy },
  { name: 'Blue dark', value: BP.blueDark },
  { name: 'Blue mid', value: BP.blueMid },
  { name: 'Blue bright', value: BP.blueBright },
  { name: 'Yellow', value: BP.yellow },
  { name: 'Orange', value: BP.orange },
  { name: 'Gray', value: BP.gray },
  { name: 'Callout tint', value: BP.calloutTint },
  { name: 'White', value: BP.white },
]

export const BP_FONTS = ['Montserrat', 'Gelasio'] as const
export type BpFontFamily = (typeof BP_FONTS)[number]

export const BP_FONT_STACK: Record<string, string> = {
  Montserrat: "'Montserrat', 'Segoe UI', system-ui, sans-serif",
  Gelasio: "'Gelasio', Georgia, 'Times New Roman', serif",
}

/* Page geometry — US Letter in points (72 pt = 1 in, so 1 pt = 1 CSS px
 * at 100% zoom, which keeps screen, print and PDF coordinates identical). */
export const PAGE_W = 612
export const PAGE_H = 792
export const MARGIN = 60
export const CONTENT_X = 60
export const CONTENT_R = 552 // 612 - 60
export const CONTENT_W = CONTENT_R - CONTENT_X // 492
export const COL_L = { x: 60, w: 235 } // 60 -> 295
export const COL_R = { x: 313, w: 239 } // 313 -> 552 (gutter 295 -> 313 = 18 pt)
export const FOOTER_Y = 744

/* ------------------------- paragraph styles ------------------------- */

export interface BpParagraphStyle {
  id: string
  label: string
  font: BpFontFamily
  weight: number // Montserrat / Gelasio CSS weight
  italic: boolean
  /** italic runs inside this style render in Gelasio (accent words) */
  accentGelasio?: boolean
  /** accent (italic) runs are scaled by this factor (e.g. 24/22 for headings) */
  accentScale?: number
  size: number // pt
  leading: number | null // pt; null = auto (size * lineSpacing)
  color: string
  uppercase?: boolean
  charSpacing: number // pt
  align?: 'left' | 'center' | 'right' | 'justify'
}

export const PARAGRAPH_STYLES: BpParagraphStyle[] = [
  { id: 'cover-title', label: 'Cover title', font: 'Montserrat', weight: 400, italic: false, size: 51.5, leading: 52, color: BP.navy, charSpacing: 0, align: 'left' },
  { id: 'cover-tagline', label: 'Cover tagline', font: 'Montserrat', weight: 500, italic: false, size: 20, leading: 24, color: BP.navy, charSpacing: 0 },
  { id: 'cover-edition', label: 'Cover edition', font: 'Montserrat', weight: 600, italic: false, size: 15, leading: null, color: BP.blueMid, charSpacing: 1.2, uppercase: true },
  { id: 'cover-subtitle', label: 'Cover subtitle', font: 'Montserrat', weight: 400, italic: true, size: 12.5, leading: 20, color: BP.navy, charSpacing: 0 },
  { id: 'heading', label: 'Heading', font: 'Montserrat', weight: 400, italic: false, accentGelasio: true, accentScale: 24 / 22, size: 22, leading: null, color: BP.navy, charSpacing: 0 },
  { id: 'heading-accent', label: 'Heading accent word', font: 'Gelasio', weight: 400, italic: true, size: 24, leading: null, color: BP.navy, charSpacing: 0 },
  { id: 'subhead', label: 'Subhead', font: 'Montserrat', weight: 600, italic: false, size: 11, leading: null, color: BP.navy, charSpacing: 0.2 },
  { id: 'body', label: 'Body', font: 'Montserrat', weight: 400, italic: false, size: 8.5, leading: 12, color: BP.navy, charSpacing: 0 },
  { id: 'small', label: 'Small / table body', font: 'Montserrat', weight: 400, italic: false, size: 8, leading: 10.5, color: BP.navy, charSpacing: 0 },
  { id: 'table-header', label: 'Table header', font: 'Montserrat', weight: 700, italic: false, size: 6, leading: null, color: BP.white, uppercase: true, charSpacing: 0.6 },
  { id: 'table-body', label: 'Table body', font: 'Montserrat', weight: 400, italic: false, size: 8.5, leading: 12, color: BP.navy, charSpacing: 0 },
  { id: 'stage-tag', label: 'Stage tag', font: 'Montserrat', weight: 700, italic: false, size: 8, leading: null, color: BP.white, uppercase: true, charSpacing: 2 },
  { id: 'stage-number', label: 'Stage number', font: 'Montserrat', weight: 300, italic: false, size: 70, leading: null, color: BP.blueBright, charSpacing: 0 },
  { id: 'stage-name', label: 'Stage name', font: 'Montserrat', weight: 400, italic: false, size: 37, leading: null, color: BP.navy, charSpacing: 0 },
  { id: 'stage-question', label: 'Stage question', font: 'Gelasio', weight: 400, italic: true, size: 10, leading: null, color: BP.blueDark, charSpacing: 0 },
  { id: 'toc-number', label: 'TOC number', font: 'Montserrat', weight: 300, italic: false, size: 30, leading: null, color: BP.blueMid, charSpacing: 0 },
  { id: 'toc-title', label: 'TOC title', font: 'Montserrat', weight: 600, italic: false, size: 12, leading: null, color: BP.navy, charSpacing: 0 },
  { id: 'toc-desc', label: 'TOC description', font: 'Montserrat', weight: 400, italic: false, size: 9.5, leading: 13, color: BP.gray, charSpacing: 0 },
  { id: 'pull-quote', label: 'Pull quote', font: 'Gelasio', weight: 400, italic: true, accentGelasio: true, size: 16, leading: 21, color: BP.blueDark, charSpacing: 0 },
  { id: 'stat-numeral', label: 'Stat numeral', font: 'Gelasio', weight: 400, italic: true, size: 36, leading: null, color: BP.yellow, charSpacing: 0, align: 'center' },
  { id: 'stat-label', label: 'Stat label', font: 'Montserrat', weight: 500, italic: false, size: 8.5, leading: 11, color: BP.white, charSpacing: 0.3, align: 'center' },
  { id: 'footer', label: 'Footer', font: 'Montserrat', weight: 700, italic: false, size: 6, leading: null, color: BP.gray, uppercase: true, charSpacing: 0.8 },
  { id: 'page-number', label: 'Page number', font: 'Montserrat', weight: 400, italic: false, size: 22, leading: null, color: BP.navy, charSpacing: 0, align: 'right' },
  { id: 'cta-band', label: 'CTA band', font: 'Montserrat', weight: 700, italic: false, size: 11, leading: null, color: BP.white, uppercase: true, charSpacing: 1, align: 'center' },
  { id: 'stage-bar', label: 'Stage bar', font: 'Montserrat', weight: 600, italic: false, size: 13, leading: null, color: BP.white, charSpacing: 0.4, align: 'center' },
  { id: 'callout-title', label: 'Callout title', font: 'Montserrat', weight: 700, italic: false, size: 9, leading: 12, color: BP.blueDark, charSpacing: 0.4, uppercase: true },
  { id: 'callout-body', label: 'Callout body', font: 'Montserrat', weight: 400, italic: false, size: 9, leading: 12, color: BP.navy, charSpacing: 0 },
  { id: 'chip', label: 'Chip', font: 'Montserrat', weight: 600, italic: false, size: 8, leading: null, color: BP.white, charSpacing: 0.3, align: 'center' },
  { id: 'caption', label: 'Caption', font: 'Montserrat', weight: 400, italic: true, size: 8, leading: 10.5, color: BP.gray, charSpacing: 0 },
  { id: 'eyebrow', label: 'Eyebrow', font: 'Montserrat', weight: 700, italic: false, size: 8, leading: null, color: BP.blueMid, uppercase: true, charSpacing: 2 },
]

export const paragraphStyleById = (id: string): BpParagraphStyle =>
  PARAGRAPH_STYLES.find((s) => s.id === id) ?? PARAGRAPH_STYLES.find((s) => s.id === 'body')!
