import React, { useEffect, useRef, useState } from 'react'
import { useBlueprintStore } from '../state/useBlueprintStore'
import { BP_TEMPLATES } from '../templates'
import { BP, PAGE_H, PAGE_W } from '../tokens'
import { IMG, L, R, SVGEL, TABLE, T, inkIsLightForBg } from '../factories'
import {
  makeBlueprintArt,
  makeButton,
  makeCallout,
  makeChartPanel,
  makeChip,
  makeComparison,
  makeFeatureRow,
  makeGraphPaper,
  makeHub,
  makeLayers,
  makeMosaicArt,
  makeOutcomeBlock,
  makePatternCards,
  makePictureBox,
  makePullQuote,
  makeSquareMosaic,
  makeStageBar,
  makeStageHeader,
  makeStatBand,
  makeStatRowDark,
  makeStepsRow,
  makeTimeline,
  makeWheel,
} from '../components'
import { buildBlueprintPdf, pdfMetadataFor, printBlueprint } from '../export/exportBlueprintPdf'
import { PagePanel } from './PagePanel'
import { BlueprintCanvas } from './BlueprintCanvas'
import { BlueprintInspector } from './BlueprintInspector'
import { PageView } from './BpElementView'
import { ModeSwitch, type AppMode } from '../../components/ModeSwitch'
import { downloadBlob, safeFileName } from '../../lib/util'

/* ------------------------------------------------------------------
 * Blueprint shell: same three-column layout as the PPTX shell
 * (pages left · canvas centre · properties right), with its own
 * top bar, insert toolbar, preview and print root.
 * ------------------------------------------------------------------ */

export function BlueprintShell({
  mode,
  onModeChange,
}: {
  mode: AppMode
  onModeChange: (mode: AppMode) => void
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const [presenting, setPresenting] = useState(false)
  const store = useBlueprintStore()
  const { toasts, doc } = store

  return (
    <div className="app bp-app">
      <BlueprintTopBar mode={mode} onModeChange={onModeChange} setBusy={setBusy} onPreview={() => setPresenting(true)} />
      <div className="workspace">
        <PagePanel />
        <main className="canvas-column">
          <BlueprintToolbar />
          <BlueprintCanvas />
        </main>
        <aside className="inspector">
          <div className="inspector-head">Properties</div>
          <BlueprintInspector />
        </aside>
      </div>

      {/* Print root: every page at exactly 612 × 792 pt. Visible only in
          print (see @media print in app.css); the editor shell hides. */}
      <div className="bp-print-root" aria-hidden>
        {doc.pages.map((page, i) => (
          <div key={page.id} className="bp-print-page">
            <PageView page={page} zoom={1} pageIndex={i} totalPages={doc.pages.length} company={doc.company} title={doc.title} enableLinks />
          </div>
        ))}
      </div>

      {presenting && <BlueprintPreview onClose={() => setPresenting(false)} />}

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone}`}>
            {t.msg}
          </div>
        ))}
      </div>
      {busy && (
        <div className="busy">
          <div className="busy-card">
            <span className="spinner" />
            <div>
              <b>{busy}</b>
              <span>Building your Letter PDF…</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------ top bar ------------------------------ */

function BlueprintTopBar({
  mode,
  onModeChange,
  setBusy,
  onPreview,
}: {
  mode: AppMode
  onModeChange: (mode: AppMode) => void
  setBusy: (msg: string | null) => void
  onPreview: () => void
}) {
  const store = useBlueprintStore()
  const { doc, patchDoc, undo, redo, canUndo, canRedo, toast } = store
  const [menu, setMenu] = useState(false)
  const closeMenu = () => setMenu(false)

  const exportPrintPdf = async () => {
    closeMenu()
    setBusy('Preparing print-ready PDF…')
    try {
      await printBlueprint(doc.title)
      toast('Choose “Save as PDF”, Letter, no margins — fonts embed automatically', 'ok')
    } catch {
      toast('Print failed — try the downloadable PDF instead', 'warn')
    } finally {
      setBusy(null)
    }
  }

  const meta = pdfMetadataFor(doc)

  const exportFilePdf = async () => {
    closeMenu()
    setBusy('Rendering PDF…')
    try {
      const blob = await buildBlueprintPdf(doc, {
        pxPerInch: 200,
        onProgress: (done, total) => {
          if (done < total) setBusy(`Rendering PDF… page ${done + 1} of ${total}`)
        },
      })
      downloadBlob(blob, `${safeFileName(doc.title)}.pdf`)
      toast(`PDF downloaded — ${doc.pages.length} Letter pages`, 'ok')
    } catch (err) {
      console.error(err)
      toast('PDF export failed. Check the console for details.', 'warn')
    } finally {
      setBusy(null)
    }
  }

  return (
    <header className="topbar">
      <div className="brand">
        <img src="logo/adpl-logo-blue.png" alt="ADPL" className="brand-logo" />
        <div className="brand-text">
          <b>Blueprint Studio</b>
        </div>
      </div>

      <ModeSwitch mode={mode} onChange={onModeChange} />

      <input
        className="deck-title"
        value={doc.title}
        onChange={(e) => patchDoc({ title: e.target.value }, 'Document title')}
        title="Blueprint title"
      />

      <div className="topbar-actions">
        <button className="btn tiny" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
          ↶
        </button>
        <button className="btn tiny" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
          ↷
        </button>
        <span className="divider" />
        <button className="btn tiny" onClick={onPreview} title="Preview pages full-screen">
          ▶ Preview
        </button>
        <div className="menu-wrap">
          <button className="btn primary" onClick={() => setMenu((m) => !m)}>
            ⬇ Export PDF
          </button>
          {menu && (
            <>
              <div className="menu-backdrop" onClick={closeMenu} />
              <div className="menu wide">
                <button onClick={exportPrintPdf}>
                  <b>PDF — print-ready (vector text)</b>
                  <span>US Letter 612 × 792 pt · fonts embedded · text stays selectable · choose “Save as PDF”, no margins</span>
                </button>
                <button onClick={exportFilePdf}>
                  <b>PDF — downloadable file</b>
                  <span>One-click Letter PDF at 200 dpi, rendered from the same page view you see here</span>
                </button>
                <div className="menu-sep" />
                <div className="menu-option bp-pdf-meta">
                  <b>PDF metadata — downloadable file</b>
                  <dl>
                    <div>
                      <dt>Title</dt>
                      <dd>{meta.title}</dd>
                    </div>
                    <div>
                      <dt>Author</dt>
                      <dd>{meta.author}</dd>
                    </div>
                    <div>
                      <dt>Subject</dt>
                      <dd>{meta.subject}</dd>
                    </div>
                    <div>
                      <dt>Keywords</dt>
                      <dd>{meta.keywords}</dd>
                    </div>
                    <div>
                      <dt>Creator / Producer</dt>
                      <dd>
                        {meta.creator} / {meta.producer}
                      </dd>
                    </div>
                    <div>
                      <dt>Language</dt>
                      <dd>{meta.language}</dd>
                    </div>
                  </dl>
                  <p className="hint" style={{ margin: 0 }}>
                    These values are written into the downloaded PDF. Chrome’s PDF viewer doesn’t display metadata fields,
                    so check them here before exporting. The print path sets Title only — the browser writes its own
                    Creator/Producer. · {doc.pages.length} pages · {BP_TEMPLATES.length} templates · Montserrat + Gelasio
                    Italic, exact brand tokens.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

/* ------------------------------ toolbar ------------------------------ */

function BlueprintToolbar() {
  const store = useBlueprintStore()
  const { currentPage, addElements, insertImageFiles, reorder, selection, toast } = store
  const fileRef = useRef<HTMLInputElement>(null)

  const spot = () => {
    const off = (currentPage.elements.length % 5) * 18
    return { x: 156 + off, y: 300 + off }
  }

  const insertText = () => {
    const s = spot()
    addElements([T(s.x, s.y, 300, 34, 'Type your text…', 'body', { name: 'Text' })])
  }
  const insertRect = () => {
    const s = spot()
    addElements([R(s.x, s.y, 180, 110, BP.blueMid, { name: 'Rectangle' })])
  }
  const insertLine = () => {
    addElements([L(156, 360 + (currentPage.elements.length % 5) * 14, 300, 0, BP.navy, { name: 'Line', width: 1.5 })])
  }
  const insertTable = () => {
    const s = spot()
    addElements([
      TABLE(s.x - 60, s.y - 40, 492, 150, [
        ['Capability', 'What it covers', 'Outcome'],
        ['Discovery', 'Interviews and data review', 'Agreed problem statement'],
        ['Design', 'Target operating model', 'Funded blueprint'],
        ['Delivery', 'Build in sequence', 'Capability live'],
      ], { name: 'Capability table' }),
    ])
  }
  const insertSvg = () => {
    const s = spot()
    addElements([SVGEL(s.x - 60, s.y - 40, 420, 240)])
    toast('SVG inserted — paste your own markup in the Inspector')
  }
  const insertButton = () => {
    const s = spot()
    addElements(makeButton(s.x - 95, s.y - 22, 190, 44, 'Learn more', ''))
    toast('Button inserted — set its Label and Link in the Inspector')
  }
  const insertImagePlaceholder = () => {
    const s = spot()
    addElements([IMG(s.x - 60, s.y - 40, 300, 200, '', { name: 'Picture' })])
  }
  const insertComponent = (
    kind:
      | 'callout'
      | 'stat'
      | 'stagebar'
      | 'chip'
      | 'picture'
      | 'quote'
      | 'steps'
      | 'timeline'
      | 'comparison'
      | 'feature'
      | 'mosaic'
      | 'mosaicArt'
      | 'stageHeader'
      | 'graphPaper'
      | 'blueprintArt'
      | 'wheel'
      | 'chartPanel'
      | 'layers'
      | 'hub'
      | 'patternCards'
      | 'outcome'
      | 'statDark',
  ) => {
    const s = spot()
    if (kind === 'callout') addElements(makeCallout(60, s.y, 492, 92))
    else if (kind === 'stat') addElements(makeStatBand(60, s.y, 492))
    else if (kind === 'stagebar') addElements(makeStageBar(60, s.y, 492))
    else if (kind === 'picture') addElements(makePictureBox(156, s.y - 20, 300, 190))
    else if (kind === 'quote') addElements(makePullQuote(156, s.y - 20, 300))
    else if (kind === 'steps') addElements(makeStepsRow(60, s.y, 492))
    else if (kind === 'timeline') addElements(makeTimeline(60, s.y, 492))
    else if (kind === 'comparison') addElements(makeComparison(60, s.y, 492))
    else if (kind === 'feature') addElements(makeFeatureRow(156, s.y, 300))
    else if (kind === 'mosaic') addElements(makeSquareMosaic(60, s.y, 492, 288))
    else if (kind === 'mosaicArt') addElements(makeMosaicArt(60, s.y, 492, 224))
    else if (kind === 'stageHeader') addElements(makeStageHeader(60, s.y, 492, 1, 'Discover', 'What is really going wrong — and for whom?'))
    else if (kind === 'graphPaper') addElements(makeGraphPaper(60, s.y, 492, 160))
    else if (kind === 'blueprintArt')
      addElements(
        makeBlueprintArt(60, s.y, 492, 320, inkIsLightForBg(currentPage.bg.gradientTo ?? currentPage.bg.color)),
      )
    else if (kind === 'wheel') addElements(makeWheel(s.x - 170, s.y - 170, 340))
    else if (kind === 'chartPanel') addElements(makeChartPanel(60, s.y, 492, 268))
    else if (kind === 'layers') addElements(makeLayers(60, s.y, 492, 264))
    else if (kind === 'hub') addElements(makeHub(60, s.y, 492, 292))
    else if (kind === 'patternCards') addElements(makePatternCards(60, s.y, 492, 186))
    else if (kind === 'outcome')
      addElements(
        makeOutcomeBlock(60, s.y, 492, {
          eyebrow: 'Industry · Function',
          title: 'Outcome headline goes here',
          chips: ['Discover', 'Design'],
          outcome: 'State the measured result in one or two sentences.',
          how: 'The steps that produced it, briefly.',
          why: 'The principle that made it work.',
        }),
      )
    else if (kind === 'statDark') addElements(makeStatRowDark(60, s.y, 492))
    else addElements(makeChip(s.x, s.y))
  }

  return (
    <div className="bp-toolbar" role="toolbar" aria-label="Insert elements">
      <span className="bp-tool-label">Insert</span>
      <button className="btn tiny" onClick={insertText} title="Insert a text box (Body style)">
        T Text
      </button>
      <button className="btn tiny" onClick={() => fileRef.current?.click()} title="Insert an image file">
        ▣ Image
      </button>
      <button className="btn tiny" onClick={insertImagePlaceholder} title="Insert a picture placeholder box, then Replace picture in the Inspector">
        ▢ Picture box
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          void insertImageFiles(Array.from(e.target.files ?? []))
          e.target.value = ''
        }}
      />
      <button className="btn tiny" onClick={insertRect} title="Insert a rectangle (backgrounds, bars, callouts)">
        ▭ Rect
      </button>
      <button className="btn tiny" onClick={insertLine} title="Insert a horizontal line / rule">
        ═ Line
      </button>
      <button className="btn tiny" onClick={insertTable} title="Insert a capability table">
        ▦ Table
      </button>
      <button className="btn tiny" onClick={insertSvg} title="Insert SVG artwork (edit markup in the Inspector)">
        ∿ SVG
      </button>
      <button className="btn tiny" onClick={insertButton} title="Insert a clickable button — set Label + Link in the Inspector (opens in Preview and PDF)">
        ⬢ Button
      </button>

      <span className="divider" />
      <span className="bp-tool-label">Components</span>
      <button className="btn tiny" onClick={() => insertComponent('callout')} title="Callout box: tint fill, 3 pt bright-blue left rule, 9 pt text">
        Callout
      </button>
      <button className="btn tiny" onClick={() => insertComponent('stat')} title="Stat band: navy, Gelasio yellow numerals, white labels">
        Stat band
      </button>
      <button className="btn tiny" onClick={() => insertComponent('stagebar')} title="Stage bar: coloured bar, centred white 13 pt label">
        Stage bar
      </button>
      <button className="btn tiny" onClick={() => insertComponent('chip')} title="Chip: small rounded label">
        Chip
      </button>
      <button className="btn tiny" onClick={() => insertComponent('picture')} title="Premium picture box: framed, captioned, shadowed — replace the picture in the Inspector">
        Picture box
      </button>
      <button className="btn tiny" onClick={() => insertComponent('quote')} title="Pull quote card with Gelasio quote mark and attribution">
        Pull quote
      </button>
      <button className="btn tiny" onClick={() => insertComponent('steps')} title="Three numbered steps on a connecting rail">
        Steps
      </button>
      <button className="btn tiny" onClick={() => insertComponent('timeline')} title="Phase timeline with nodes and timings">
        Timeline
      </button>
      <button className="btn tiny" onClick={() => insertComponent('comparison')} title="Before/after comparison panels">
        Compare
      </button>
      <button className="btn tiny" onClick={() => insertComponent('feature')} title="Feature row: disc, title and supporting text">
        Feature
      </button>

      <span className="divider" />
      <span className="bp-tool-label">Vectors</span>
      <button className="btn tiny" onClick={() => insertComponent('mosaic')} title="Editable multi-square mosaic built from tiles (navy, blue, yellow, orange, outline styles)">
        ▦ Mosaic
      </button>
      <button className="btn tiny" onClick={() => insertComponent('mosaicArt')} title="Multi-square mosaic artwork as a single SVG (gradient tiles, dot cluster)">
        ▩ Square art
      </button>
      <button className="btn tiny" onClick={() => insertComponent('stageHeader')} title="Stage opener header: ruled box, giant number, stage name, Gelasio question, stage chip bar">
        Stage header
      </button>
      <button className="btn tiny" onClick={() => insertComponent('wheel')} title="Circular stage wheel diagram with foundation pill">
        ◉ Wheel
      </button>
      <button className="btn tiny" onClick={() => insertComponent('chartPanel')} title="Dark maturity-curve chart panel">
        Chart
      </button>
      <button className="btn tiny" onClick={() => insertComponent('layers')} title="Stacked architecture layers (experience → foundation)">
        Layers
      </button>
      <button className="btn tiny" onClick={() => insertComponent('hub')} title="Hub-and-spoke diagram with orbiting capabilities">
        Hub
      </button>
      <button className="btn tiny" onClick={() => insertComponent('graphPaper')} title="Graph-paper panel with border — the reference header treatment">
        Graph paper
      </button>
      <button className="btn tiny" onClick={() => insertComponent('blueprintArt')} title="Faint technical blueprint line art (circles, traces, callouts) — edit markup in the Inspector">
        Blueprint art
      </button>
      <button className="btn tiny" onClick={() => insertComponent('patternCards')} title="Three operating-pattern cards (first navy = recommended)">
        Patterns
      </button>
      <button className="btn tiny" onClick={() => insertComponent('outcome')} title="Outcome story: eyebrow, stage chips, yellow-rule outcome, How / Why columns">
        Outcome
      </button>
      <button className="btn tiny" onClick={() => insertComponent('statDark')} title="Dark-page stat row: Gelasio numerals with hairline dividers">
        Dark stats
      </button>

      <span className="divider" />
      <span className="bp-tool-label">Layers</span>
      <button className="btn tiny" disabled={!selection.length} onClick={() => reorder('forward')} title="Bring forward">
        Bring ↑
      </button>
      <button className="btn tiny" disabled={!selection.length} onClick={() => reorder('backward')} title="Send backward">
        Send ↓
      </button>
    </div>
  )
}

/* ------------------------------ preview ------------------------------ */

function BlueprintPreview({ onClose }: { onClose: () => void }) {
  const store = useBlueprintStore()
  const { doc, currentIndex } = store
  const [i, setI] = useState(currentIndex)
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight })

  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') setI((v) => Math.min(doc.pages.length - 1, v + 1))
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') setI((v) => Math.max(0, v - 1))
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKey)
    }
  }, [doc.pages.length, onClose])

  const zoom = Math.min((size.w - 120) / PAGE_W, (size.h - 140) / PAGE_H)
  const page = doc.pages[i]

  return (
    <div className="preview-overlay" onClick={onClose}>
      <div className="preview-stage" onClick={(e) => e.stopPropagation()}>
        <PageView page={page} zoom={zoom} pageIndex={i} totalPages={doc.pages.length} company={doc.company} title={doc.title} enableLinks className="preview-slide" />
      </div>
      <div className="preview-bar" onClick={(e) => e.stopPropagation()}>
        <button className="btn tiny" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>
          ‹
        </button>
        <span>
          Page {i + 1} / {doc.pages.length} · {page.name}
        </span>
        <button className="btn tiny" onClick={() => setI(Math.min(doc.pages.length - 1, i + 1))} disabled={i === doc.pages.length - 1}>
          ›
        </button>
        <span className="divider" />
        <button className="btn tiny" onClick={onClose}>
          Close (Esc)
        </button>
      </div>
    </div>
  )
}
