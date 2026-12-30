import React, { useState } from 'react'
import { useBlueprintStore } from '../state/useBlueprintStore'
import { BP_TEMPLATES } from '../templates'
import { PageView } from './BpElementView'

/* ------------------------------------------------------------------
 * Left rail: pages filmstrip + "New page from template" picker.
 * Follows the PPTX LeftRail pattern (drag to reorder, dup/delete).
 * ------------------------------------------------------------------ */

export function PagePanel() {
  const [tab, setTab] = useState<'pages' | 'templates'>('pages')
  return (
    <aside className="rail bp-rail">
      <div className="rail-tabs">
        <button className="rail-tab" data-active={tab === 'pages'} onClick={() => setTab('pages')}>
          Pages
        </button>
        <button className="rail-tab" data-active={tab === 'templates'} onClick={() => setTab('templates')}>
          Templates
        </button>
      </div>
      {tab === 'pages' ? <PageList /> : <TemplatePicker />}
    </aside>
  )
}

function PageList() {
  const store = useBlueprintStore()
  const { doc, currentIndex, selectPage, addPageFromTemplate, duplicatePage, deletePage, movePage } = store
  const [dragging, setDragging] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const px = 158 / 612

  return (
    <div className="rail-body">
      <div className="rail-toolbar">
        <button className="btn tiny primary" onClick={() => addPageFromTemplate('blank')}>
          + Blank page
        </button>
        <span className="grow" />
        <span className="count">{doc.pages.length} pages</span>
      </div>

      <div className="slides">
        {doc.pages.map((page, i) => (
          <div
            key={page.id}
            className={`slide-item ${i === currentIndex ? 'active' : ''} ${over === i ? 'drop-target' : ''}`}
            draggable
            onDragStart={() => setDragging(i)}
            onDragOver={(e) => {
              e.preventDefault()
              setOver(i)
            }}
            onDragLeave={() => setOver((o) => (o === i ? null : o))}
            onDrop={(e) => {
              e.preventDefault()
              if (dragging !== null) movePage(dragging, i)
              setDragging(null)
              setOver(null)
            }}
            onDragEnd={() => {
              setDragging(null)
              setOver(null)
            }}
          >
            <button className="slide-num" onClick={() => selectPage(i)} title={`Go to page ${i + 1}`}>
              {i + 1}
            </button>
            <button className="slide-thumb" onClick={() => selectPage(i)} title={page.name}>
              <PageView page={page} zoom={px} pageIndex={i} totalPages={doc.pages.length} company={doc.company} title={doc.title} />
            </button>
            <div className="slide-tools">
              <button title="Duplicate page" onClick={() => duplicatePage(i)}>
                ⧉
              </button>
              <button title="Delete page" onClick={() => deletePage(i)}>
                🗑
              </button>
            </div>
          </div>
        ))}
        <button className="slide-add" onClick={() => addPageFromTemplate('two-column')}>
          + Two-column page
        </button>
        <button className="slide-add ghost" onClick={() => addPageFromTemplate('cover')}>
          + Cover page
        </button>
      </div>
      <p className="hint">Drag a page to reorder — footers renumber automatically. Work autosaves in this browser.</p>
    </div>
  )
}

function TemplatePicker() {
  const store = useBlueprintStore()
  const { addPageFromTemplate, applyTemplateToCurrent, toast } = store
  return (
    <div className="rail-body">
      <p className="hint" style={{ margin: 0 }}>
        Click a template to add a page after the current one, pre-filled with editable elements in the exact brand tokens.
      </p>
      <div className="bp-template-list">
        {BP_TEMPLATES.map((t) => (
          <div key={t.id} className="bp-template-card">
            <button
              className="bp-template-main"
              title={`Add “${t.name}” page — ${t.hint}`}
              onClick={() => addPageFromTemplate(t.id)}
            >
              <TemplateThumb id={t.id} />
              <span className="bp-template-name">{t.name}</span>
              <span className="bp-template-hint">{t.hint}</span>
            </button>
            {t.id !== 'blank' && (
              <button
                className="btn tiny bp-template-apply"
                title={`Replace the current page with the “${t.name}” template`}
                onClick={() => {
                  if (confirm(`Replace the current page with the “${t.name}” template? Its current elements will be replaced.`)) {
                    applyTemplateToCurrent(t.id)
                  } else toast('Template not applied')
                }}
              >
                Apply to current page
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Tiny wireframe preview for each template (pure CSS blocks). */
function TemplateThumb({ id }: { id: string }) {
  const b = 'bp-wire'
  return (
    <span className="bp-thumb" aria-hidden>
      {id === 'cover' && (
        <>
          <span className={`${b} dark-full`} />
          <span className={`${b} title-block`} style={{ top: '38%', left: '14%', width: '62%', height: '16%' }} />
          <span className={`${b} line-block`} style={{ top: '60%', left: '14%', width: '46%' }} />
          <span className={`${b} logo-block`} style={{ top: '8%', left: '10%' }} />
        </>
      )}
      {id === 'back-cover' && (
        <>
          <span className={`${b} dark-full`} />
          <span className={`${b} title-block`} style={{ top: '32%', left: '14%', width: '52%', height: '13%' }} />
          <span className={`${b} line-block`} style={{ top: '52%', left: '14%', width: '58%' }} />
          <span className={`${b} line-block`} style={{ top: '68%', left: '14%', width: '44%', background: '#00A8EB' }} />
        </>
      )}
      {id === 'contents' && (
        <>
          <span className={`${b} head-block`} />
          {[18, 36, 54, 72].map((top) => (
            <span key={top} className={`${b} toc-row`} style={{ top: `${top}%` }}>
              <i />
              <em />
            </span>
          ))}
        </>
      )}
      {id === 'two-column' && (
        <>
          <span className={`${b} head-block`} />
          <span className={`${b} col-block`} style={{ left: '10%', width: '38%' }} />
          <span className={`${b} col-block`} style={{ left: '52%', width: '38%' }} />
          <span className={`${b} callout-block`} />
        </>
      )}
      {id === 'stage' && (
        <>
          <span className={`${b} stage-num`} />
          <span className={`${b} title-block`} style={{ top: '24%', left: '10%', width: '56%', height: '12%', background: '#0F1A2D' }} />
          <span className={`${b} stage-bar`} />
          <span className={`${b} col-block`} style={{ left: '10%', width: '38%', top: '52%', height: '34%' }} />
          <span className={`${b} table-block`} style={{ left: '52%', width: '38%', top: '52%' }} />
        </>
      )}
      {id === 'diagram' && (
        <>
          <span className={`${b} head-block`} />
          <span className={`${b} diagram-block`}>
            <i />
            <span>→</span>
            <i />
            <span>→</span>
            <i />
          </span>
          <span className={`${b} line-block`} style={{ top: '86%', left: '30%', width: '40%' }} />
        </>
      )}
      {id === 'table' && (
        <>
          <span className={`${b} head-block`} />
          <span className={`${b} table-block wide`} />
        </>
      )}
      {id === 'faq' && (
        <>
          <span className={`${b} head-block`} />
          {[0, 1, 2].map((r) => (
            <React.Fragment key={r}>
              <span className={`${b} faq-block`} style={{ left: '10%', top: `${22 + r * 24}%` }} />
              <span className={`${b} faq-block`} style={{ left: '52%', top: `${22 + r * 24}%` }} />
            </React.Fragment>
          ))}
        </>
      )}
      {id === 'blank' && <span className={`${b} blank-block`}>+</span>}
    </span>
  )
}
