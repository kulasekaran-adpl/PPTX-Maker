import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { toPng } from 'html-to-image'
import type { BlueprintDoc, BpPage } from '../types'
import { PAGE_H, PAGE_W } from '../tokens'
import { PageView, normalizeHref } from '../components/BpElementView'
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
 * download — pixel-faithful, text as image, with real PDF link
 * annotations overlaid on button elements so they stay clickable.
 * ------------------------------------------------------------------ */

export interface BpPdfOptions {
  /** Raster resolution for the fallback path; 200 px/in ≈ 1700 × 2200. */
  pxPerInch?: number
  onProgress?: (done: number, total: number, label: string) => void
}

/** Open the browser print dialog over the dedicated print root. */
export async function printBlueprint(): Promise<void> {
  if (document.fonts?.ready) await document.fonts.ready
  window.print()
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

export async function buildBlueprintPdf(doc: BlueprintDoc, opts: BpPdfOptions = {}): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const pxPerInch = opts.pxPerInch ?? 200
  const zoom = pxPerInch / 72

  const pdf = new jsPDF({ unit: 'pt', format: [PAGE_W, PAGE_H], orientation: 'portrait', compress: true })
  pdf.setProperties({
    title: doc.title || 'Blueprint',
    author: 'ADPL',
    creator: 'ADPL Blueprint Editor',
    subject: doc.title || 'Blueprint',
  })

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
  }
  opts.onProgress?.(total, total, 'Writing PDF')
  return pdf.output('blob')
}
