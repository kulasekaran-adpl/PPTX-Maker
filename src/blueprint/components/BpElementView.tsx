import React from 'react'
import type { BpButtonEl, BpEl, BpImageEl, BpLineEl, BpPage, BpRectEl, BpSvgEl, BpTableEl, BpTextEl } from '../types'
import { BP, BP_FONT_STACK, PAGE_H, PAGE_W } from '../tokens'
import { hexToRgba } from '../../theme'
import { blueprintArtMarkup, inkIsLightForBg, shadeHex } from '../factories'

/* ------------------------------------------------------------------
 * The one Blueprint renderer. The canvas, page thumbnails, browser
 * print output and the raster PDF all render through <PageView>, so
 * what you see is byte-for-byte what you export (at the given zoom).
 * Geometry is in points; `zoom` converts pt -> px (1 = 100%).
 * ------------------------------------------------------------------ */

export interface BpRenderCtx {
  pageIndex: number
  totalPages: number
  company: string
  title: string
}

/** Dynamic placeholders: {page} (zero-padded), {pageRaw}, {total}, {company}
 *  (footer) and {title} (document title — drives the cover heading).
 *  {title} runs last so a title containing other braces stays literal. */
export function resolvePlaceholders(text: string, ctx: BpRenderCtx): string {
  return text
    .replace(/\{page\}/gi, String(ctx.pageIndex + 1).padStart(2, '0'))
    .replace(/\{pageRaw\}/gi, String(ctx.pageIndex + 1))
    .replace(/\{total\}/gi, String(ctx.totalPages))
    .replace(/\{company\}/gi, ctx.company || '[COMPANY]')
    .replace(/\{title\}/gi, () => ctx.title || '[TITLE]')
}

/* --------------------------- rich text --------------------------- */

interface BpRun {
  text: string
  bold?: boolean
  italic?: boolean
  gelasio?: boolean
  underline?: boolean
  color?: string
}

interface BpParagraph {
  runs: BpRun[]
  bullet: boolean
  blank: boolean
}



/**
 * Blueprint inline markup (character overrides):
 *   **bold**   *italic accent*   ^Gelasio accent^   __underline__
 *   {#0081BC}coloured words{/#}   (multi-colour text, composes with the above)
 * In styles flagged accentGelasio (Heading, Pull quote, …) an *italic*
 * run renders in Gelasio Italic at the style's accent size — that is
 * how accent words are built. ^…^ forces Gelasio anywhere.
 */
export function parseBpText(raw: string, bullets: boolean): BpParagraph[] {
  const lines = (raw ?? '').replace(/\r\n/g, '\n').split('\n')
  return lines.map((line) => {
    if (line.trim() === '') return { runs: [], bullet: false, blank: true }
    const forcedBullet = /^\s*[-•]\s+/.test(line)
    const clean = forcedBullet ? line.replace(/^\s*[-•]\s+/, '') : line
    /* State-machine scan so every format composes at any nesting
       (**bold {#hex}…{/#} still bold**). A marker only toggles when its
       closing partner exists later in the line (mirrors the old regex
       parser); otherwise it stays literal text. */
    const runs: BpRun[] = []
    let bold = false
    let italic = false
    let gelasio = false
    let underline = false
    const colorStack: string[] = []
    let buf = ''
    const flush = () => {
      if (!buf) return
      const run: BpRun = { text: buf }
      if (bold) run.bold = true
      if (italic || gelasio) run.italic = true
      if (gelasio) run.gelasio = true
      if (underline) run.underline = true
      if (colorStack.length) run.color = colorStack[colorStack.length - 1]
      const last = runs[runs.length - 1]
      if (
        last &&
        last.bold === run.bold &&
        last.italic === run.italic &&
        last.gelasio === run.gelasio &&
        last.underline === run.underline &&
        last.color === run.color
      ) {
        last.text += buf
      } else {
        runs.push(run)
      }
      buf = ''
    }
    let i = 0
    while (i < clean.length) {
      const ch = clean[i]
      if (ch === '*' && clean[i + 1] === '*' && (bold || clean.indexOf('**', i + 2) > i + 2)) {
        flush()
        bold = !bold
        i += 2
      } else if (
        ch === '*' &&
        clean[i + 1] !== '*' &&
        (italic || (clean[i + 1] && !/\s/.test(clean[i + 1]) && clean.indexOf('*', i + 1) > i + 1))
      ) {
        flush()
        italic = !italic
        i += 1
      } else if (ch === '^' && (gelasio || clean.indexOf('^', i + 1) > i + 1)) {
        flush()
        gelasio = !gelasio
        i += 1
      } else if (ch === '_' && clean[i + 1] === '_' && (underline || clean.indexOf('__', i + 2) > i + 2)) {
        flush()
        underline = !underline
        i += 2
      } else if (ch === '{') {
        const open = clean.slice(i).match(/^\{#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\}/)
        if (open) {
          flush()
          colorStack.push(open[0].slice(1, -1))
          i += open[0].length
        } else if (clean.startsWith('{/#}', i)) {
          flush()
          colorStack.pop()
          i += 4
        } else {
          buf += ch
          i += 1
        }
      } else {
        buf += ch
        i += 1
      }
    }
    flush()
    if (runs.length === 0) runs.push({ text: '' })
    return { runs, bullet: forcedBullet || bullets, blank: false }
  })
}

/* ---------------------------- text body ---------------------------- */

function TextBody({ el, zoom, ctx }: { el: BpTextEl; zoom: number; ctx: BpRenderCtx }) {
  const paragraphs = parseBpText(resolvePlaceholders(el.text, ctx), el.bullets)
  const linePx = (el.leading ?? el.size * el.lineSpacing) * zoom
  const justify = el.valign === 'middle' ? 'center' : el.valign === 'bottom' ? 'flex-end' : 'flex-start'

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: justify,
        alignItems: el.align === 'center' ? 'center' : el.align === 'right' ? 'flex-end' : 'stretch',
        fontFamily: BP_FONT_STACK[el.font] ?? el.font,
        fontSize: el.size * zoom,
        fontWeight: el.weight,
        fontStyle: el.italic ? 'italic' : 'normal',
        color: el.color,
        lineHeight: `${linePx}px`,
        letterSpacing: `${el.charSpacing * zoom}px`,
        textAlign: el.align,
        textTransform: el.uppercase ? 'uppercase' : undefined,
        padding: `${el.padding * zoom}px`,
        boxSizing: 'border-box',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      {paragraphs.map((p, i) => {
        if (p.blank)
          return <div key={i} style={{ height: linePx * 0.55, flex: 'none' }} aria-hidden />
        return (
          <div
            key={i}
            style={{ display: 'flex', gap: 7 * zoom + 2, width: '100%', justifyContent: 'inherit', alignItems: 'flex-start' }}
          >
            {p.bullet && (
              <span style={{ flex: 'none', lineHeight: `${linePx}px`, fontSize: el.size * zoom * 0.9, color: BP.blueMid }}>•</span>
            )}
            <span style={{ flex: p.bullet ? 1 : undefined }}>
              {p.runs.map((r, j) => {
                const isAccent = !!r.italic && el.accentGelasio && !r.bold
                const gelasio = r.gelasio || isAccent
                return (
                  <span
                    key={j}
                    style={{
                      fontFamily: gelasio ? BP_FONT_STACK.Gelasio : undefined,
                      fontStyle: r.italic || r.gelasio || el.italic ? 'italic' : 'normal',
                      fontWeight: r.bold ? 700 : undefined,
                      textDecoration: r.underline || el.underline ? 'underline' : undefined,
                      fontSize: isAccent ? el.size * el.accentScale * zoom : undefined,
                      color: r.color,
                    }}
                  >
                    {r.text}
                  </span>
                )
              })}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/* --------------------------- element bodies --------------------------- */

function RectBody({ el, zoom }: { el: BpRectEl; zoom: number }) {
  const border =
    el.stroke && el.strokeWidth > 0
      ? `${Math.max(0.6, el.strokeWidth * zoom)}px ${el.dash === 'dash' ? 'dashed' : el.dash === 'dot' ? 'dotted' : 'solid'} ${el.stroke}`
      : undefined
  const alpha = el.fill && el.fill.length === 9 ? parseInt(el.fill.slice(7), 16) / 255 : el.fillOpacity
  const background = !el.fill
    ? 'transparent'
    : el.gradientTo && el.fill.startsWith('#') && el.gradientTo.startsWith('#')
      ? `linear-gradient(${el.gradientAngle ?? 135}deg, ${hexToRgba(el.fill, alpha)} 0%, ${hexToRgba(el.gradientTo, alpha)} 100%)`
      : hexToRgba(el.fill, alpha)
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        background,
        border,
        borderRadius: el.shape === 'ellipse' ? '50%' : el.shape === 'roundRect' ? el.radius * zoom : 0,
        boxShadow: el.shadow ? `0 ${Math.max(2, 7 * zoom)}px ${Math.max(5, 20 * zoom)}px rgba(15,26,45,0.24)` : undefined,
      }}
    />
  )
}

/** Normalise a user-typed href: bare domains gain https://, anchors/mailto pass through. */
export function normalizeHref(href: string): string {
  const h = (href ?? '').trim()
  if (!h) return ''
  if (/^(https?:|mailto:|tel:|#|\/)/i.test(h)) return h
  return `https://${h}`
}

function ButtonBody({ el, zoom, links }: { el: BpButtonEl; zoom: number; links: boolean }) {
  const alpha = el.fill && el.fill.length === 9 ? parseInt(el.fill.slice(7), 16) / 255 : el.fillOpacity
  const background = !el.fill
    ? 'transparent'
    : el.gradientTo && el.fill.startsWith('#') && el.gradientTo.startsWith('#')
      ? `linear-gradient(${el.gradientAngle ?? 120}deg, ${hexToRgba(el.fill, alpha)} 0%, ${hexToRgba(el.gradientTo, alpha)} 100%)`
      : hexToRgba(el.fill, alpha)
  const style: React.CSSProperties = {
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: el.align === 'left' ? 'flex-start' : el.align === 'right' ? 'flex-end' : 'center',
    padding: `0 ${Math.max(6, 12 * zoom)}px`,
    background,
    border:
      el.stroke && el.strokeWidth > 0 ? `${Math.max(0.6, el.strokeWidth * zoom)}px solid ${el.stroke}` : undefined,
    borderRadius: el.radius * zoom,
    boxShadow: el.shadow ? `0 ${Math.max(2, 6 * zoom)}px ${Math.max(4, 16 * zoom)}px rgba(15,26,45,0.28)` : undefined,
    textDecoration: 'none',
    pointerEvents: links ? 'auto' : undefined,
  }
  const label = (
    <span
      style={{
        fontFamily: BP_FONT_STACK.Montserrat,
        fontSize: el.fontSize * zoom,
        fontWeight: el.bold ? 700 : 600,
        color: el.ink,
        letterSpacing: `${el.charSpacing * zoom}px`,
        textTransform: el.uppercase ? 'uppercase' : undefined,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}
    >
      {el.label}
    </span>
  )
  const href = normalizeHref(el.href)
  if (links && href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" style={style}>
        {label}
      </a>
    )
  }
  return <div style={style}>{label}</div>
}

function LineBody({ el, zoom }: { el: BpLineEl; zoom: number }) {
  const wPx = Math.max(1, el.w * zoom)
  const hPx = Math.max(1, el.h * zoom)
  const thickness = Math.max(0.6, el.width * zoom)
  const dasharray =
    el.dash === 'dash' ? `${thickness * 5} ${thickness * 3.5}` : el.dash === 'dot' ? `${thickness * 1.2} ${thickness * 2.4}` : undefined
  const diagonal = el.w > 18 && el.h > 18
  return (
    <svg width={wPx} height={hPx} viewBox="0 0 1 1" preserveAspectRatio="none" style={{ display: 'block', overflow: 'visible' }}>
      <line
        x1={diagonal ? 0 : el.w >= el.h ? 0 : 0.5}
        y1={diagonal ? 0 : el.w >= el.h ? 0.5 : 0}
        x2={diagonal ? 1 : el.w >= el.h ? 1 : 0.5}
        y2={diagonal ? 1 : el.w >= el.h ? 0.5 : 1}
        stroke={el.color}
        strokeWidth={thickness}
        strokeDasharray={dasharray}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function ImageBody({ el, zoom, interactive }: { el: BpImageEl; zoom: number; interactive: boolean }) {
  const frame = el.frame ?? 'clean'
  const radiusPx = Math.max(0, el.radius * zoom)
  const cardPad = frame === 'card' ? Math.max(5, 12 * zoom) : 0
  const hairline = Math.max(0.6, 0.9 * zoom)
  const border =
    el.borderColor && el.borderWidth > 0
      ? `${Math.max(0.6, el.borderWidth * zoom)}px solid ${el.borderColor}`
      : frame === 'keyline' || frame === 'caption' || frame === 'card'
        ? `${hairline}px solid #D8DEE4`
        : undefined
  const shadow =
    el.shadow || frame === 'card'
      ? `0 ${Math.max(2, 16 * zoom)}px ${Math.max(4, 38 * zoom)}px rgba(15,26,45,0.28)`
      : undefined
  const caption = el.caption?.trim()
  const hairStep = Math.max(10, 26 * zoom)

  const placeholder = (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(ellipse 62% 52% at 86% 8%, rgba(0,168,235,0.55), transparent 62%), radial-gradient(ellipse 72% 62% at 8% 92%, rgba(0,129,188,0.5), transparent 66%), radial-gradient(ellipse 46% 38% at 58% 104%, rgba(254,194,71,0.16), transparent 62%), linear-gradient(135deg, ${BP.blueDark} 0%, ${BP.navy} 80%)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `repeating-linear-gradient(115deg, transparent 0, transparent ${hairStep}px, rgba(255,255,255,0.05) ${hairStep}px, rgba(255,255,255,0.05) ${hairStep + 1}px)`,
        }}
      />
      {interactive && (
        <>
          {[
            { top: 10, left: 10, borderTop: '1.5px solid rgba(255,255,255,0.75)', borderLeft: '1.5px solid rgba(255,255,255,0.75)' },
            { top: 10, right: 10, borderTop: '1.5px solid rgba(255,255,255,0.75)', borderRight: '1.5px solid rgba(255,255,255,0.75)' },
            { bottom: 10, left: 10, borderBottom: '1.5px solid rgba(255,255,255,0.75)', borderLeft: '1.5px solid rgba(255,255,255,0.75)' },
            { bottom: 10, right: 10, borderBottom: '1.5px solid rgba(255,255,255,0.75)', borderRight: '1.5px solid rgba(255,255,255,0.75)' },
          ].map((s, i) => (
            <div key={i} style={{ position: 'absolute', width: 16, height: 16, ...s }} />
          ))}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              color: '#fff',
              fontFamily: "'Montserrat', sans-serif",
              textAlign: 'center',
              padding: 12,
            }}
          >
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 3.5 }}>ADD IMAGE</span>
            <span style={{ fontSize: 10.5, fontStyle: 'italic', fontFamily: "'Gelasio', serif", opacity: 0.85 }}>
              select the box → Replace picture
            </span>
          </div>
        </>
      )}
    </div>
  )

  const captionBar =
    caption && (frame === 'caption' || frame === 'overlay') ? (
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: frame === 'overlay' ? `${Math.max(6, 14 * zoom)}px ${Math.max(8, 14 * zoom)}px` : `${Math.max(4, 7 * zoom)}px ${Math.max(6, 10 * zoom)}px`,
          paddingTop: frame === 'overlay' ? `${Math.max(16, 30 * zoom)}px` : undefined,
          background:
            frame === 'overlay'
              ? 'linear-gradient(to top, rgba(15,26,45,0.92) 0%, rgba(15,26,45,0.55) 62%, transparent 100%)'
              : 'rgba(255,255,255,0.94)',
          color: frame === 'overlay' ? '#FFFFFF' : BP.navy,
          fontFamily: "'Montserrat', sans-serif",
          fontSize: Math.max(6, 8.5 * zoom),
          fontWeight: 600,
          letterSpacing: 0.2 * zoom,
          lineHeight: 1.35,
          borderTop: frame === 'caption' ? `${hairline}px solid #D8DEE4` : undefined,
        }}
      >
        {caption}
      </div>
    ) : null

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        padding: cardPad,
        background: frame === 'card' ? '#FFFFFF' : undefined,
        border,
        borderRadius: radiusPx,
        boxShadow: shadow,
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: Math.max(0, radiusPx - cardPad) }}>
        {el.src ? (
          <img
            src={el.src}
            alt={el.alt}
            draggable={false}
            style={{
              width: '100%',
              height: '100%',
              objectFit: el.fit === 'stretch' ? 'fill' : el.fit,
              objectPosition: `${el.focalX ?? 50}% ${el.focalY ?? 50}%`,
              display: 'block',
            }}
          />
        ) : (
          placeholder
        )}
        {captionBar}
      </div>
    </div>
  )
}

function TableBody({ el, zoom }: { el: BpTableEl; zoom: number }) {
  const colCount = Math.max(1, ...el.rows.map((r) => r.length))
  const safeCols =
    el.columns && el.columns.length === colCount && el.columns.every((n) => Number.isFinite(n) && n > 0)
      ? el.columns
      : Array.from({ length: colCount }, () => 1 / colCount)
  const sum = safeCols.reduce((a, b) => a + b, 0) || 1
  const widths = safeCols.map((c) => `${(c / sum) * 100}%`)
  const rule = `${Math.max(0.5, 0.75 * zoom)}px solid ${el.ruleColor}`
  const pad = `${el.cellPadding * zoom}px ${Math.max(4, el.cellPadding * 1.15 * zoom)}px`
  const bodyRows = el.headerRow ? el.rows.slice(1) : el.rows
  const headRows = el.headerRow ? el.rows.slice(0, 1) : []

  const renderCell = (text: string, isHeader: boolean, col: number) => (
    <td
      key={col}
      style={{
        padding: pad,
        verticalAlign: 'top',
        borderBottom: rule,
        fontFamily: "'Montserrat', sans-serif",
        fontSize: (isHeader ? el.headerSize : el.fontSize) * zoom,
        lineHeight: isHeader ? 1.35 : 1.45,
        fontWeight: isHeader ? 700 : col === 0 && el.firstColBold ? 700 : 400,
        color: isHeader ? el.headerColor : col === 0 && el.firstColBold ? BP.navy : BP.navy,
        textTransform: isHeader ? 'uppercase' : undefined,
        letterSpacing: isHeader ? `${0.6 * zoom}px` : undefined,
        background: isHeader
          ? el.headerFill.startsWith('#')
            ? `linear-gradient(180deg, ${shadeHex(el.headerFill, 0.22)} 0%, ${el.headerFill} 100%)`
            : el.headerFill
          : col === 0 && el.firstColBold
            ? 'rgba(232,244,251,0.55)'
            : 'transparent',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      {text || '\u00A0'}
    </td>
  )

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        boxSizing: 'border-box',
        border: `${Math.max(0.6, 1 * zoom)}px solid #D8DEE4`,
        borderRadius: Math.max(2, 6 * zoom),
        boxShadow: `0 ${Math.max(1, 3 * zoom)}px ${Math.max(3, 10 * zoom)}px rgba(15,26,45,0.10)`,
      }}
    >
      <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
        <colgroup>
          {widths.map((w, i) => (
            <col key={i} style={{ width: w }} />
          ))}
        </colgroup>
        {headRows.length > 0 && <thead>{headRows.map((row, r) => <tr key={r}>{row.map((c, i) => renderCell(c, true, i))}</tr>)}</thead>}
        <tbody>{bodyRows.map((row, r) => <tr key={r}>{row.map((c, i) => renderCell(c, false, i))}</tr>)}</tbody>
      </table>
    </div>
  )
}

function SvgBody({ el, interactive }: { el: BpSvgEl; interactive: boolean }) {
  if (!el.markup?.trim()) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          border: '1.5px dashed rgba(0,129,188,0.55)',
          background: 'rgba(232,244,251,0.5)',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: BP.blueDark,
          fontFamily: "'Montserrat', sans-serif",
          fontSize: 11,
          fontWeight: 600,
        }}
      >
        {interactive ? 'Paste SVG markup in the Inspector' : ''}
      </div>
    )
  }
  return <div className="bp-svg" style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: el.markup }} />
}

/* ------------------------------ element ------------------------------ */

export function BpElementView({
  el,
  zoom,
  ctx,
  interactive = false,
  links = false,
  onPointerDown,
}: {
  el: BpEl
  zoom: number
  ctx: BpRenderCtx
  interactive?: boolean
  /** render buttons as real anchors (Preview + print/PDF only) */
  links?: boolean
  onPointerDown?: (e: React.PointerEvent) => void
}) {
  let inner: React.ReactNode = null
  if (el.kind === 'text') {
    inner = (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: el.fill ? hexToRgba(el.fill, 1) : undefined,
          borderRadius: 3 * zoom,
        }}
      >
        <TextBody el={el} zoom={zoom} ctx={ctx} />
      </div>
    )
  } else if (el.kind === 'rect') inner = <RectBody el={el} zoom={zoom} />
  else if (el.kind === 'line') inner = <LineBody el={el} zoom={zoom} />
  else if (el.kind === 'image') inner = <ImageBody el={el} zoom={zoom} interactive={interactive} />
  else if (el.kind === 'table') inner = <TableBody el={el} zoom={zoom} />
  else if (el.kind === 'button') inner = <ButtonBody el={el} zoom={zoom} links={links && !interactive} />
  else inner = <SvgBody el={el} interactive={interactive} />

  return (
    <div
      className="bp-el"
      data-bpid={el.id}
      data-kind={el.kind}
      data-locked={el.locked ? '1' : undefined}
      onPointerDown={onPointerDown}
      style={{
        position: 'absolute',
        left: el.x * zoom,
        top: el.y * zoom,
        width: el.w * zoom,
        height: el.h * zoom,
        transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
        transformOrigin: 'center center',
        opacity: el.opacity,
        pointerEvents: interactive || (links && el.kind === 'button' && !!el.href.trim()) ? 'auto' : 'none',
        cursor: interactive && !el.locked ? 'move' : 'default',
      }}
    >
      <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }}>{inner}</div>
    </div>
  )
}

/* ------------------------------- page ------------------------------- */

export interface PageViewProps {
  page: BpPage
  zoom: number
  pageIndex: number
  totalPages: number
  company: string
  title?: string
  /** render button links as real anchors (Preview + print root only) */
  enableLinks?: boolean
  interactive?: boolean
  hideIds?: string[]
  className?: string
  style?: React.CSSProperties
  onElementPointerDown?: (e: React.PointerEvent, id: string) => void
}

export function PageView({
  page,
  zoom,
  pageIndex,
  totalPages,
  company,
  title = '',
  enableLinks = false,
  interactive = false,
  hideIds = [],
  className,
  style,
  onElementPointerDown,
}: PageViewProps) {
  const ctx: BpRenderCtx = { pageIndex, totalPages, company, title }
  const bg = page.bg
  return (
    <div
      className={`bp-page ${className ?? ''}`}
      style={{
        position: 'relative',
        width: PAGE_W * zoom,
        height: PAGE_H * zoom,
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        flex: 'none',
        ...style,
      }}
    >
      {/* Layered page background on its own layer (same trick as SlideView)
          so the rasteriser can never override / white-out the page colour:
          colour → gradient → image → overlay → blur glows → order-blueprint
          art (ink auto-adapts to the page colour) → graph grid → vignette.
          All effects are procedural CSS/SVG — covers need no image uploads. */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          backgroundColor: bg.color,
          backgroundImage: bg.gradientTo
            ? `linear-gradient(${bg.gradientAngle ?? 135}deg, ${bg.color} 0%, ${bg.gradientTo} 100%)`
            : undefined,
        }}
      />
      {bg.imageSrc ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            backgroundImage: `url("${bg.imageSrc}")`,
            backgroundSize: bg.imageFit === 'cover' ? 'cover' : 'contain',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
          }}
        />
      ) : null}
      {bg.imageSrc && bg.overlay ? (
        <div style={{ position: 'absolute', inset: 0, background: hexToRgba(bg.overlay, bg.overlayOpacity), pointerEvents: 'none' }} />
      ) : null}
      {(bg.orbs ?? []).map((o, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: `calc(${o.x * 100}% - ${o.r * PAGE_W * zoom}px)`,
            top: `calc(${o.y * 100}% - ${o.r * PAGE_W * zoom}px)`,
            width: o.r * PAGE_W * 2 * zoom,
            height: o.r * PAGE_W * 2 * zoom,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${hexToRgba(o.color, o.opacity)} 0%, ${hexToRgba(o.color, 0)} 68%)`,
            pointerEvents: 'none',
          }}
        />
      ))}
      {bg.blueprint ? (
        <div
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          dangerouslySetInnerHTML={{
            __html: blueprintArtMarkup(PAGE_W, PAGE_H, inkIsLightForBg(bg.gradientTo ?? bg.color), bg.blueprintSeed ?? 7),
          }}
        />
      ) : null}
      {bg.grid ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            backgroundImage: `linear-gradient(to right, ${inkIsLightForBg(bg.gradientTo ?? bg.color) ? 'rgba(255,255,255,0.07)' : 'rgba(0,69,123,0.08)'} 1px, transparent 1px), linear-gradient(to bottom, ${inkIsLightForBg(bg.gradientTo ?? bg.color) ? 'rgba(255,255,255,0.07)' : 'rgba(0,69,123,0.08)'} 1px, transparent 1px)`,
            backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
            maskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)',
          }}
        />
      ) : null}
      {bg.vignette ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: 'radial-gradient(ellipse 92% 82% at 50% 45%, transparent 55%, rgba(6,11,20,0.30) 100%)',
          }}
        />
      ) : null}
      {page.elements.map((el) => {
        if (el.hidden || hideIds.includes(el.id)) return null
        return (
          <BpElementView
            key={el.id}
            el={el}
            zoom={zoom}
            ctx={ctx}
            interactive={interactive}
            links={enableLinks}
            onPointerDown={onElementPointerDown ? (e) => onElementPointerDown(e, el.id) : undefined}
          />
        )
      })}
    </div>
  )
}
