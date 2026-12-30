import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { BpEl, BpTextEl } from '../types'
import { useBlueprintStore } from '../state/useBlueprintStore'
import { PageView } from './BpElementView'
import { BP_FONT_STACK, COL_L, COL_R, MARGIN, PAGE_H, PAGE_W } from '../tokens'
import { clamp, r2, rotateVec } from '../../lib/util'

type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rot'

interface Guide {
  axis: 'x' | 'y'
  at: number
}

interface DragState {
  type: 'move' | 'resize' | 'rotate' | 'marquee'
  startPoint: { x: number; y: number }
  ids: string[]
  orig: Record<string, BpEl>
  handle?: Handle
  pivot?: { x: number; y: number }
}

const MIN = 8
const HANDLE_DIR: Record<string, { x: number; y: number }> = {
  nw: { x: -1, y: -1 },
  n: { x: 0, y: -1 },
  ne: { x: 1, y: -1 },
  e: { x: 1, y: 0 },
  se: { x: 1, y: 1 },
  s: { x: 0, y: 1 },
  sw: { x: -1, y: 1 },
  w: { x: -1, y: 0 },
}

const GUIDE_XS = [0, MARGIN, COL_L.x + COL_L.w, COL_R.x, 552, PAGE_W, PAGE_W / 2] // 60 · 295 · 313 · 552
const GUIDE_YS = [0, MARGIN, PAGE_H / 2, PAGE_H - MARGIN, PAGE_H]

export function BlueprintCanvas() {
  const store = useBlueprintStore()
  const { doc, currentPage, currentIndex, selection, select, patchEls, prefs, setPrefs, insertImageFiles } = store

  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 900, h: 700 })
  const [zoom, setZoom] = useState<number | null>(null)
  const [guides, setGuides] = useState<Guide[]>([])
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const drag = useRef<DragState | null>(null)
  const rotBase = useRef({ angle: 0, base: 0 })

  useLayoutEffect(() => {
    const node = wrapRef.current
    if (!node) return
    const measure = () => setBox({ w: node.clientWidth, h: node.clientHeight })
    const ro = new ResizeObserver(measure)
    ro.observe(node)
    measure()
    return () => ro.disconnect()
  }, [])

  const fit = useMemo(
    () => Math.min((box.w - 72) / PAGE_W, (box.h - 120) / PAGE_H),
    [box.w, box.h],
  )
  const z = Math.max(0.08, zoom ?? fit)

  const toPt = useCallback(
    (clientX: number, clientY: number) => {
      const rect = stageRef.current?.getBoundingClientRect()
      if (!rect) return { x: 0, y: 0 }
      return { x: (clientX - rect.left) / z, y: (clientY - rect.top) / z }
    },
    [z],
  )

  /* ------------------------------ snapping ------------------------------ */

  const snapDelta = useCallback(
    (movingIds: string[], proposed: BpEl[]) => {
      if (!prefs.snap) return { dx: 0, dy: 0, guides: [] as Guide[] }
      const threshold = clamp(12 / Math.max(z, 0.2), 4, 18)
      const others = currentPage.elements.filter((e) => !movingIds.includes(e.id) && !e.hidden)
      const xs = [...GUIDE_XS]
      const ys = [...GUIDE_YS]
      others.forEach((o) => {
        xs.push(o.x, o.x + o.w / 2, o.x + o.w)
        ys.push(o.y, o.y + o.h / 2, o.y + o.h)
      })
      const best = (list: number[], t: number) => {
        let out: { d: number; at: number } | null = null
        for (const target of list) {
          const d = target - t
          if (Math.abs(d) <= threshold && (!out || Math.abs(d) < Math.abs(out.d))) out = { d, at: target }
        }
        return out
      }
      let bx: { d: number; at: number } | null = null
      let by: { d: number; at: number } | null = null
      for (const p of proposed) {
        for (const t of [p.x, p.x + p.w / 2, p.x + p.w]) {
          const c = best(xs, t)
          if (c && (bx === null || Math.abs(c.d) < Math.abs(bx.d))) bx = c
        }
        for (const t of [p.y, p.y + p.h / 2, p.y + p.h]) {
          const c = best(ys, t)
          if (c && (by === null || Math.abs(c.d) < Math.abs(by.d))) by = c
        }
      }
      const g: Guide[] = []
      if (bx) g.push({ axis: 'x', at: bx.at })
      if (by) g.push({ axis: 'y', at: by.at })
      return { dx: bx?.d ?? 0, dy: by?.d ?? 0, guides: g }
    },
    [currentPage.elements, prefs.snap, z],
  )

  /* ------------------------------ dragging ------------------------------ */

  const startDrag = useCallback(
    (e: React.PointerEvent, state: DragState) => {
      drag.current = state
      patchEls([], null, 'begin')
      try {
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      } catch {
        /* older browsers */
      }
    },
    [patchEls],
  )

  const onElementPointerDown = useCallback(
    (e: React.PointerEvent, id: string) => {
      if (editing === id) return
      const el = currentPage.elements.find((x) => x.id === id)
      if (!el) return
      e.stopPropagation()
      const additive = e.shiftKey || e.metaKey || e.ctrlKey
      let ids = selection
      if (additive) ids = selection.includes(id) ? selection.filter((s) => s !== id) : [...selection, id]
      else if (!selection.includes(id)) ids = [id]
      select(ids)
      if (el.locked) return
      const orig: Record<string, BpEl> = {}
      currentPage.elements.filter((x) => ids.includes(x.id)).forEach((x) => {
        orig[x.id] = { ...x }
      })
      startDrag(e, { type: 'move', startPoint: toPt(e.clientX, e.clientY), ids, orig })
    },
    [currentPage.elements, editing, select, selection, startDrag, toPt],
  )

  const onHandlePointerDown = useCallback(
    (e: React.PointerEvent, handle: Handle) => {
      e.stopPropagation()
      e.preventDefault()
      const el = currentPage.elements.find((x) => x.id === selection[0])
      if (!el || el.locked) return
      const centre = { x: el.x + el.w / 2, y: el.y + el.h / 2 }
      if (handle === 'rot') {
        const p = toPt(e.clientX, e.clientY)
        rotBase.current = { angle: (Math.atan2(p.y - centre.y, p.x - centre.x) * 180) / Math.PI, base: el.rotation }
        startDrag(e, { type: 'rotate', startPoint: p, ids: [el.id], orig: { [el.id]: { ...el } }, handle, pivot: centre })
        return
      }
      const dir = HANDLE_DIR[handle] ?? { x: 1, y: 1 }
      const rv = rotateVec((-dir.x * el.w) / 2, (-dir.y * el.h) / 2, el.rotation)
      startDrag(e, {
        type: 'resize',
        startPoint: toPt(e.clientX, e.clientY),
        ids: [el.id],
        orig: { [el.id]: { ...el } },
        handle,
        pivot: { x: centre.x + rv.x, y: centre.y + rv.y },
      })
    },
    [currentPage.elements, selection, startDrag, toPt],
  )

  const onStagePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (editing) {
        setEditing(null)
        return
      }
      if ((e.target as HTMLElement).closest('[data-bpid]')) return
      if (!e.shiftKey) select([])
      const p = toPt(e.clientX, e.clientY)
      drag.current = { type: 'marquee', startPoint: p, ids: [], orig: {} }
      setMarquee({ x: p.x, y: p.y, w: 0, h: 0 })
    },
    [editing, select, toPt],
  )

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = drag.current
      if (!d) return
      const cur = toPt(e.clientX, e.clientY)

      if (d.type === 'marquee') {
        const x = Math.min(d.startPoint.x, cur.x)
        const y = Math.min(d.startPoint.y, cur.y)
        const w = Math.abs(cur.x - d.startPoint.x)
        const h = Math.abs(cur.y - d.startPoint.y)
        setMarquee({ x, y, w, h })
        const hits = currentPage.elements
          .filter((el) => !el.hidden && !el.locked)
          .filter((el) => el.x < x + w && el.x + el.w > x && el.y < y + h && el.y + el.h > y)
          .map((el) => el.id)
        select(hits)
        return
      }

      if (d.type === 'move') {
        let mx = cur.x - d.startPoint.x
        let my = cur.y - d.startPoint.y
        const proposed = d.ids.map((id) => ({ ...d.orig[id], x: d.orig[id].x + mx, y: d.orig[id].y + my }) as BpEl)
        const snap = snapDelta(d.ids, proposed)
        mx += snap.dx
        my += snap.dy
        setGuides(snap.guides)
        const next: Record<string, { x: number; y: number }> = {}
        d.ids.forEach((id) => {
          next[id] = { x: r2(d.orig[id].x + mx), y: r2(d.orig[id].y + my) }
        })
        patchEls(d.ids, (el) => next[el.id] ?? {}, 'live')
        return
      }

      if (d.type === 'resize' && d.handle) {
        const el = d.orig[d.ids[0]]
        const dir = HANDLE_DIR[d.handle] ?? { x: 1, y: 1 }
        const dl = rotateVec(cur.x - d.startPoint.x, cur.y - d.startPoint.y, -el.rotation)
        let w = dir.x !== 0 ? el.w + dl.x * dir.x : el.w
        let h = dir.y !== 0 ? el.h + dl.y * dir.y : el.h
        if (e.shiftKey && dir.x !== 0 && dir.y !== 0) {
          const aspect = el.w / Math.max(0.01, el.h)
          if (w / Math.max(0.01, h) > aspect) h = w / aspect
          else w = h * aspect
        }
        w = Math.max(MIN, w)
        h = Math.max(MIN, h)
        const rv = rotateVec((-dir.x * w) / 2, (-dir.y * h) / 2, el.rotation)
        const pivot = d.pivot ?? { x: el.x, y: el.y }
        patchEls(d.ids, { x: r2(pivot.x - rv.x - w / 2), y: r2(pivot.y - rv.y - h / 2), w: r2(w), h: r2(h) }, 'live')
        return
      }

      if (d.type === 'rotate') {
        const pivot = d.pivot ?? { x: 0, y: 0 }
        const angle = (Math.atan2(cur.y - pivot.y, cur.x - pivot.x) * 180) / Math.PI
        let next = rotBase.current.base + (angle - rotBase.current.angle)
        if (e.shiftKey) next = Math.round(next / 15) * 15
        next = ((next % 360) + 360) % 360
        patchEls(d.ids, { rotation: r2(next) }, 'live')
      }
    }
    const onUp = () => {
      if (!drag.current) return
      drag.current = null
      patchEls([], null, 'end')
      setGuides([])
      setMarquee(null)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [currentPage.elements, patchEls, select, snapDelta, toPt])

  /* ------------------------------ editing ------------------------------ */

  const onDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      const target = (e.target as HTMLElement).closest('[data-bpid]') as HTMLElement | null
      if (!target?.dataset.bpid) return
      const el = currentPage.elements.find((x) => x.id === target.dataset.bpid)
      if (el?.kind === 'text' && !el.locked) setEditing(el.id)
    },
    [currentPage.elements],
  )

  const editingEl = editing ? (currentPage.elements.find((x) => x.id === editing) as BpTextEl | undefined) : undefined

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const files = Array.from(e.dataTransfer?.files ?? [])
      if (!files.length) return
      const p = toPt(e.clientX, e.clientY)
      void insertImageFiles(files, {
        x: clamp(p.x - 120, 0, PAGE_W - 240),
        y: clamp(p.y - 80, 0, PAGE_H - 160),
        w: 240,
        h: 160,
      })
    },
    [insertImageFiles, toPt],
  )

  const sel = currentPage.elements.filter((e) => selection.includes(e.id))
  const primary = sel.length === 1 ? sel[0] : undefined

  return (
    <div className="canvas-outer" ref={wrapRef}>
      <div className="canvas-toolbar">
        <div className="seg">
          <button className="btn tiny" data-active={zoom === null} onClick={() => setZoom(null)}>
            Fit
          </button>
          <button className="btn tiny" onClick={() => setZoom(Math.max(0.1, z - 0.1))}>
            −
          </button>
          <span className="zoom-label" title="Zoom (100% = 1 pt per px)">
            {Math.round(z * 100)}%
          </span>
          <button className="btn tiny" onClick={() => setZoom(Math.min(3, z + 0.1))}>
            +
          </button>
        </div>
        <div className="spacer" />
        <label className="check tiny">
          <input type="checkbox" checked={prefs.snap} onChange={(e) => setPrefs({ snap: e.target.checked })} />
          Snap to margins &amp; columns
        </label>
        <label className="check tiny">
          <input type="checkbox" checked={prefs.showGuides} onChange={(e) => setPrefs({ showGuides: e.target.checked })} />
          2-column guides
        </label>
        <label className="check tiny">
          <input type="checkbox" checked={prefs.showGrid} onChange={(e) => setPrefs({ showGrid: e.target.checked })} />
          Grid
        </label>
      </div>

      <div
        className={`canvas-scroll bp-canvas-scroll ${dragOver ? 'is-dropping' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) setDragOver(false)
        }}
        onDrop={onDrop}
      >
        <div className="stage-shell" style={{ width: PAGE_W * z, height: PAGE_H * z }}>
          <div
            className="stage bp-stage"
            ref={stageRef}
            onPointerDown={onStagePointerDown}
            onDoubleClick={onDoubleClick}
            style={{ width: PAGE_W * z, height: PAGE_H * z }}
          >
            <PageView
              page={currentPage}
              zoom={z}
              pageIndex={currentIndex}
              totalPages={doc.pages.length}
              company={doc.company} title={doc.title}
              interactive={!editing}
              hideIds={editing ? [editing] : []}
              onElementPointerDown={onElementPointerDown}
            />

            {prefs.showGrid && (
              <div
                className="grid-layer"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(0,129,188,.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,129,188,.06) 1px, transparent 1px), linear-gradient(to right, rgba(0,129,188,.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,129,188,.14) 1px, transparent 1px)',
                  backgroundSize: `${18 * z}px ${18 * z}px, ${18 * z}px ${18 * z}px, ${90 * z}px ${90 * z}px, ${90 * z}px ${90 * z}px`,
                }}
              />
            )}

            {prefs.showGuides && (
              <div className="bp-guides" aria-hidden>
                <div className="bp-guide-margin" style={{ left: MARGIN * z, top: MARGIN * z, width: (552 - MARGIN) * z, height: (PAGE_H - MARGIN * 2) * z }} />
                <div className="bp-guide-gutter" style={{ left: (COL_L.x + COL_L.w) * z, width: (COL_R.x - (COL_L.x + COL_L.w)) * z, top: 0, height: '100%' }} />
                {[MARGIN, COL_L.x + COL_L.w, COL_R.x, 552].map((gx) => (
                  <div key={gx} className="bp-guide-v" style={{ left: gx * z, top: 0, height: '100%' }} />
                ))}
                <span className="bp-guide-tag" style={{ left: MARGIN * z + 4, top: 6 }}>60</span>
                <span className="bp-guide-tag" style={{ left: (COL_L.x + COL_L.w) * z + 4, top: 6 }}>295</span>
                <span className="bp-guide-tag" style={{ left: COL_R.x * z + 4, top: 6 }}>313</span>
                <span className="bp-guide-tag" style={{ left: 552 * z + 4, top: 6 }}>552</span>
              </div>
            )}

            {guides.map((g, i) => (
              <div
                key={i}
                className="guide"
                style={
                  g.axis === 'x'
                    ? { left: g.at * z, top: 0, width: 1, height: '100%' }
                    : { top: g.at * z, left: 0, height: 1, width: '100%' }
                }
              />
            ))}

            {marquee && (
              <div className="marquee" style={{ left: marquee.x * z, top: marquee.y * z, width: marquee.w * z, height: marquee.h * z }} />
            )}

            {editingEl && (
              <TextEditor
                el={editingEl}
                zoom={z}
                onChange={(text) => patchEls([editingEl.id], { text }, 'live')}
                onBegin={() => patchEls([], null, 'begin')}
                onDone={() => {
                  patchEls([], null, 'end')
                  setEditing(null)
                }}
              />
            )}

            {!editing &&
              sel.map((el) => (
                <SelectionBox key={el.id} el={el} zoom={z} single={sel.length === 1} onHandle={onHandlePointerDown} />
              ))}

            {sel.length > 1 && (
              <div
                className="multi-box"
                style={{
                  left: Math.min(...sel.map((e) => e.x)) * z,
                  top: Math.min(...sel.map((e) => e.y)) * z,
                  width: (Math.max(...sel.map((e) => e.x + e.w)) - Math.min(...sel.map((e) => e.x))) * z,
                  height: (Math.max(...sel.map((e) => e.y + e.h)) - Math.min(...sel.map((e) => e.y))) * z,
                }}
              >
                <span className="multi-badge">{sel.length} selected</span>
              </div>
            )}

            {dragOver && (
              <div className="drop-veil">
                <span>Drop to place an image on this page</span>
              </div>
            )}
          </div>

          <div className="stage-status">
            {primary ? (
              <>
                <b>{primary.name || primary.kind}</b>
                <span>
                  x {Math.round(primary.x)} pt · y {Math.round(primary.y)} pt · {Math.round(primary.w)} × {Math.round(primary.h)} pt
                </span>
                {primary.rotation ? <span>· {primary.rotation}°</span> : null}
              </>
            ) : (
              <span>
                Page {currentIndex + 1} of {doc.pages.length} · US Letter 612 × 792 pt · columns 60–295 / 313–552 · double-click text to edit ·{' '}
                <kbd>*word*</kbd> = Gelasio accent
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

const HANDLES: { id: Handle; style: React.CSSProperties }[] = [
  { id: 'nw', style: { left: -5, top: -5, cursor: 'nwse-resize' } },
  { id: 'n', style: { left: 'calc(50% - 5px)', top: -5, cursor: 'ns-resize' } },
  { id: 'ne', style: { right: -5, top: -5, cursor: 'nesw-resize' } },
  { id: 'e', style: { right: -5, top: 'calc(50% - 5px)', cursor: 'ew-resize' } },
  { id: 'se', style: { right: -5, bottom: -5, cursor: 'nwse-resize' } },
  { id: 's', style: { left: 'calc(50% - 5px)', bottom: -5, cursor: 'ns-resize' } },
  { id: 'sw', style: { left: -5, bottom: -5, cursor: 'nesw-resize' } },
  { id: 'w', style: { left: -5, top: 'calc(50% - 5px)', cursor: 'ew-resize' } },
]

function SelectionBox({
  el,
  zoom: z,
  single,
  onHandle,
}: {
  el: BpEl
  zoom: number
  single: boolean
  onHandle: (e: React.PointerEvent, h: Handle) => void
}) {
  return (
    <div
      className={`sel-box ${el.locked ? 'locked' : ''}`}
      style={{
        left: el.x * z,
        top: el.y * z,
        width: el.w * z,
        height: el.h * z,
        transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
      }}
    >
      {single && !el.locked && (
        <>
          <div className="rot-handle" style={{ left: 'calc(50% - 8px)', top: -34 }} onPointerDown={(e) => onHandle(e, 'rot')} title="Drag to rotate · hold Shift for 15° steps">
            <svg width="16" height="16" viewBox="0 0 16 16">
              <path d="M8 3 A5 5 0 1 1 3 7.4" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M5.2 1.4 L8.2 3.1 L5.2 4.9 Z" fill="#fff" />
            </svg>
          </div>
          {HANDLES.map((h) => (
            <div key={h.id} className="handle" style={h.style} onPointerDown={(e) => onHandle(e, h.id)} />
          ))}
        </>
      )}
      {el.locked && <span className="lock-badge">locked</span>}
    </div>
  )
}

function TextEditor({
  el,
  zoom: z,
  onChange,
  onDone,
  onBegin,
}: {
  el: BpTextEl
  zoom: number
  onChange: (text: string) => void
  onDone: () => void
  onBegin: () => void
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    onBegin()
    const node = ref.current
    if (!node) return
    node.focus()
    node.setSelectionRange(node.value.length, node.value.length)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const leadingPx = (el.leading ?? el.size * el.lineSpacing) * z
  return (
    <textarea
      ref={ref}
      data-bp-editing={el.id}
      className="inline-text"
      defaultValue={el.text}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onDone}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          onDone()
        }
      }}
      style={{
        left: el.x * z,
        top: el.y * z,
        width: el.w * z,
        height: el.h * z,
        transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
        fontFamily: BP_FONT_STACK[el.font] ?? el.font,
        fontSize: el.size * z,
        lineHeight: `${leadingPx}px`,
        fontWeight: el.weight,
        fontStyle: el.italic ? 'italic' : 'normal',
        color: el.color,
        textAlign: el.align,
        textTransform: el.uppercase ? 'uppercase' : undefined,
        padding: el.padding * z,
        letterSpacing: `${el.charSpacing * z}px`,
      }}
    />
  )
}
