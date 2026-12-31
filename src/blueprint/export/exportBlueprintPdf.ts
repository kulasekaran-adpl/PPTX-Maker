import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { toPng } from 'html-to-image'
import type { BlueprintDoc, BpPage, BpTableEl, BpTextEl } from '../types'
import { PAGE_H, PAGE_W } from '../tokens'
import {
  PageView,
  normalizeHref,
  parseBpText,
  resolvePlaceholders,
  type BpRenderCtx,
} from '../components/BpElementView'
import { captureOptions } from '../../export/exportPdf'

/* ------------------------------------------------------------------
 * Blueprint -> PDF.
 *
 * Primary path (printBlueprint): the hidden print root renders every
 * page at exactly 612 × 792 CSS pt with `@page { size: Letter }`, so
 * the browser's print pipeline produces a vector PDF at 72 dpi
 * coordinate space with Montserrat/Gelasio embedded and text intact.
 *
 * Fallback (buildBlueprintPdf): the same <PageView> rasterised through
 * html-to-image + jsPDF (mirroring exportPdf.ts) for a one-click file
 * download — pixel-faithful page image with real PDF link annotations
 * overlaid on button elements, an invisible-but-selectable text layer
 * (for copy/search engines), and ADPL Deck Studio metadata.
 * ------------------------------------------------------------------ */

export interface BpPdfOptions {
  /** Raster resolution for the fallback path; 200 px/in ≈ 1700 × 2200. */
  pxPerInch?: number
  onProgress?: (done: number, total: number, label: string) => void
}

/** Plain-text version of a title/company string for PDF metadata:
 *  strips inline markup ({#hex} colours, **bold**, *italic*, ^gelasio^, __u__). */
export function cleanMetaText(raw: string | null | undefined): string {
  if (!raw) return ''
  return raw
    .replace(/\{#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\}|\{\/#\}/g, '')
    .replace(/\*\*|__|\^|\*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Exact metadata written into the downloadable PDF — also used by the
 *  Export menu preview so what the user sees is what gets embedded
 *  (Chrome's own PDF viewer doesn't display these fields). */
export function pdfMetadataFor(doc: BlueprintDoc): {
  title: string
  author: string
  subject: string
  keywords: string
  creator: string
  producer: string
  language: string
} {
  const metaTitle = cleanMetaText(doc.title) || 'Blueprint'
  const companyName = cleanMetaText(doc.company)
  const author = companyName && companyName !== '[COMPANY]' ? companyName : 'ADPL Deck Studio'
  return {
    title: metaTitle,
    author,
    subject: metaTitle,
    keywords: [metaTitle, companyName, 'Blueprint', 'ADPL Deck Studio'].filter(Boolean).join(', '),
    creator: 'ADPL Deck Studio',
    producer: 'ADPL Deck Studio',
    language: 'en',
  }
}

/** Open the browser print dialog over the dedicated print root. The page
 *  <title> briefly becomes the document title so the saved PDF carries it
 *  as metadata (browsers take the PDF Title from the document title). */
export async function printBlueprint(title?: string): Promise<void> {
  const prev = document.title
  const clean = title ? cleanMetaText(title) : ''
  if (clean) document.title = clean
  const restore = () => {
    document.title = prev
  }
  window.addEventListener('afterprint', restore, { once: true })
  if (document.fonts?.ready) await document.fonts.ready
  window.print()
  setTimeout(restore, 1500)
}

/** Wait for <img> elements inside `node` to finish decoding. */
async function waitForImages(node: HTMLElement): Promise<void> {
  const imgs = Array.from(node.querySelectorAll('img'))
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) return resolve()
          const done = () => resolve()
          img.addEventListener('load', done, { once: true })
          img.addEventListener('error', done, { once: true })
          setTimeout(done, 4000)
        }),
    ),
  )
}

async function capturePageDom(page: BpPage, index: number, doc: BlueprintDoc, zoom: number): Promise<string> {
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText = 'position:fixed;left:-100000px;top:0;pointer-events:none;contain:strict;'
  document.body.appendChild(host)
  const root = createRoot(host)
  try {
    flushSync(() => {
      root.render(
        createElement(PageView, {
          page,
          zoom,
          pageIndex: index,
          totalPages: doc.pages.length,
          company: doc.company,
          title: doc.title,
        }),
      )
    })
    if (document.fonts?.ready) await document.fonts.ready
    await waitForImages(host)
    const target = host.firstElementChild as HTMLElement | null
    if (!target) throw new Error('page did not render')
    return await toPng(target, captureOptions(Math.round(PAGE_W * zoom), Math.round(PAGE_H * zoom)))
  } finally {
    root.unmount()
    host.remove()
  }
}

/**
 * Invisible-but-selectable text layer over the raster page. The visible
 * page stays pixel-perfect, while readers (and search engines indexing
 * the PDF on a website) can select and extract the real text. Drawn at
 * opacity 0 via a jsPDF graphics state; fonts are Base-14 stand-ins
 * (Montserrat→Helvetica, Gelasio→Times) since the layer is never seen.
 */
function addTextLayer(pdf: any, page: BpPage, doc: BlueprintDoc, pageIndex: number): void {
  const GState = (pdf as any).GState
  if (!GState) return
  const ctx: BpRenderCtx = { pageIndex, totalPages: doc.pages.length, company: doc.company, title: doc.title }
  const fontFor = (font: string, bold: boolean, italic: boolean): [string, string] => {
    const fam = font === 'Gelasio' ? 'times' : 'helvetica'
    return [fam, bold && italic ? 'bolditalic' : bold ? 'bold' : italic ? 'italic' : 'normal']
  }
  pdf.setGState(new GState({ opacity: 0 }))
  try {
    for (const el of page.elements) {
      if (el.hidden) continue
      if (el.kind === 'text') {
        const t = el as BpTextEl
        const paragraphs = parseBpText(resolvePlaceholders(t.text, ctx), t.bullets)
        const [fam, sty] = fontFor(t.font, t.bold, t.italic)
        pdf.setFont(fam, sty)
        pdf.setFontSize(t.size)
        const lineH = t.leading ?? t.size * t.lineSpacing
        const pad = t.padding || 0
        const maxW = Math.max(10, t.w - pad * 2)
        let y = t.y + pad + t.size
        for (const p of paragraphs) {
          if (p.blank) {
            y += lineH * 0.55
            continue
          }
          let text = p.runs.map((r) => r.text).join('')
          if (t.uppercase) text = text.toUpperCase()
          if (p.bullet) text = `• ${text}`
          for (const line of pdf.splitTextToSize(text, maxW) as string[]) {
            let x = t.x + pad
            if (t.align === 'center') x = t.x + pad + Math.max(0, (maxW - pdf.getTextWidth(line)) / 2)
            else if (t.align === 'right') x = t.x + pad + Math.max(0, maxW - pdf.getTextWidth(line))
            pdf.text(line, x, y)
            y += lineH
          }
        }
      } else if (el.kind === 'table') {
        const tb = el as BpTableEl
        const rows = tb.rows?.length ?? 0
        if (!rows) continue
        const cols = Math.max(1, ...tb.rows.map((r) => r.length))
        const rawCols =
          tb.columns && tb.columns.length === cols && tb.columns.every((n) => Number.isFinite(n) && n > 0)
            ? tb.columns
            : Array.from({ length: cols }, () => 1 / cols)
        const total = rawCols.reduce((a, b) => a + b, 0) || cols
        const fracs = rawCols.map((c) => c / total)
        const rowH = tb.h / rows
        const pad = tb.cellPadding || 7
        tb.rows.forEach((row, ri) => {
          const isHeader = ri === 0 && tb.headerRow
          const size = isHeader ? tb.headerSize : tb.fontSize
          let cx = tb.x
          row.forEach((cell, ci) => {
            const cw = tb.w * (fracs[ci] ?? 1 / cols)
            pdf.setFont('helvetica', isHeader || (ci === 0 && tb.firstColBold) ? 'bold' : 'normal')
            pdf.setFontSize(size)
            const cellText = resolvePlaceholders(cell, ctx)
            const lines = pdf.splitTextToSize(cellText, Math.max(10, cw - pad * 2)) as string[]
            lines.forEach((ln: string, li: number) => {
              pdf.text(ln, cx + pad, tb.y + ri * rowH + pad + size + li * size * 1.3)
            })
            cx += cw
          })
        })
      } else if (el.kind === 'button') {
        pdf.setFont('helvetica', el.bold ? 'bold' : 'normal')
        pdf.setFontSize(el.fontSize)
        const label = el.uppercase ? el.label.toUpperCase() : el.label
        const tw = pdf.getTextWidth(label)
        const x =
          el.align === 'center' ? el.x + Math.max(0, (el.w - tw) / 2) : el.align === 'right' ? el.x + el.w - tw - 8 : el.x + 8
        pdf.text(label, x, el.y + el.h / 2 + el.fontSize * 0.35)
      }
    }
  } finally {
    pdf.setGState(new GState({ opacity: 1 }))
  }
}

export async function buildBlueprintPdf(doc: BlueprintDoc, opts: BpPdfOptions = {}): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const pxPerInch = opts.pxPerInch ?? 200
  const zoom = pxPerInch / 72

  const pdf = new jsPDF({ unit: 'pt', format: [PAGE_W, PAGE_H], orientation: 'portrait', compress: true })
  const meta = pdfMetadataFor(doc)
  pdf.setProperties({
    title: meta.title,
    author: meta.author,
    subject: meta.subject,
    keywords: meta.keywords,
    creator: meta.creator,
    producer: meta.producer,
  } as any)
  if (typeof (pdf as any).setLanguage === 'function') (pdf as any).setLanguage(meta.language)

  const total = doc.pages.length
  for (let i = 0; i < total; i += 1) {
    opts.onProgress?.(i, total, `Rendering page ${i + 1} of ${total}`)
    if (i > 0) pdf.addPage([PAGE_W, PAGE_H], 'portrait')
    const dataUrl = await capturePageDom(doc.pages[i], i, doc, zoom)
    pdf.addImage(dataUrl, 'PNG', 0, 0, PAGE_W, PAGE_H, `page-${i + 1}`, 'FAST')
    /* The page is a raster image, so overlay real PDF link annotations at
       each button's geometry (jsPDF units are pt here — element coords map
       1:1). Rotated buttons use their unrotated box as the hit area. */
    for (const el of doc.pages[i].elements) {
      if (el.kind === 'button' && el.href.trim()) {
        pdf.link(el.x, el.y, el.w, el.h, { url: normalizeHref(el.href) })
      }
    }
    addTextLayer(pdf, doc.pages[i], doc, i)
  }
  opts.onProgress?.(total, total, 'Writing PDF')
  return pdf.output('blob')
}
