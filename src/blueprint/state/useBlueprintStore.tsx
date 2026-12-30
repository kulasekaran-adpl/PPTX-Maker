/* ------------------------------------------------------------------
 * Blueprint store: mirrors the PPTX store's patterns (useHistory +
 * localStorage + patchEls with begin/live/end) but owns a completely
 * separate document — a BlueprintDoc of Letter pages in points.
 * ------------------------------------------------------------------ */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { BpEl, BpImageEl, BpPage, BlueprintDoc } from '../types'
import { buildStarterDoc, buildTemplatePage, templateById, type TemplateOpts } from '../templates'
import { PAGE_H, PAGE_W } from '../tokens'
import { clamp, loadImageSize, normalizeUpload, uid } from '../../lib/util'
import { useHistory } from '../../state/useHistory'

const STORAGE_KEY = 'adpl-blueprint:project:v1'
const PREF_KEY = 'adpl-blueprint:prefs:v1'

export interface BpPrefs {
  snap: boolean
  showGuides: boolean
  showGrid: boolean
}

interface BpToast {
  id: string
  msg: string
  tone: 'info' | 'ok' | 'warn'
}

export interface BpStore {
  doc: BlueprintDoc
  currentIndex: number
  currentPage: BpPage
  selection: string[]
  selectedEls: BpEl[]
  busy: string | null
  toasts: BpToast[]
  canUndo: boolean
  canRedo: boolean
  prefs: BpPrefs
  patchDoc: (patch: Partial<BlueprintDoc>, label?: string) => void
  selectPage: (i: number) => void
  addPageFromTemplate: (templateId: string, opts?: TemplateOpts) => void
  applyTemplateToCurrent: (templateId: string) => void
  duplicatePage: (i?: number) => void
  deletePage: (i?: number) => void
  movePage: (from: number, to: number) => void
  patchPage: (patch: Partial<BpPage>, label?: string) => void
  select: (ids: string[]) => void
  addElement: (el: BpEl, selectIt?: boolean) => void
  addElements: (els: BpEl[], selectIt?: boolean) => void
  patchEls: (
    ids: string[],
    patch: Partial<BpEl> | ((el: BpEl) => Partial<BpEl>) | null,
    mode?: 'commit' | 'live' | 'begin' | 'end',
  ) => void
  deleteSelection: () => void
  duplicateSelection: () => void
  copySelection: () => void
  paste: () => void
  nudge: (dx: number, dy: number) => void
  reorder: (dir: 'front' | 'back' | 'forward' | 'backward') => void
  align: (mode: 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom') => void
  insertImageFiles: (files: File[], target?: { x: number; y: number; w: number; h: number }) => Promise<void>
  undo: () => void
  redo: () => void
  resetDoc: (mode: 'starter' | 'blank') => void
  loadStarter: () => void
  setBusy: (msg: string | null) => void
  toast: (msg: string, tone?: BpToast['tone']) => void
  setPrefs: (patch: Partial<BpPrefs>) => void
  project: () => { app: string; savedAt: number; doc: BlueprintDoc }
  loadProject: (doc: BlueprintDoc) => void
  selectAll: () => void
}

const Ctx = createContext<BpStore | null>(null)

export const useBlueprintStore = (): BpStore => {
  const s = useContext(Ctx)
  if (!s) throw new Error('BlueprintStoreProvider missing')
  return s
}

export function makeStarterDoc(): BlueprintDoc {
  const starter = buildStarterDoc()
  return {
    schema: 1,
    id: uid('bpdoc'),
    title: starter.title,
    company: starter.company,
    pages: starter.pages,
  }
}

/**
 * Migrate documents saved before the {title} placeholder existed: the old
 * Cover template hard-coded the starter title as element text. Swap that
 * exact string for '{title}' so Document → Title drives the cover, and
 * give the untouched default title its Gelasio accent markup.
 */
export function migrateTitlePlaceholders(doc: BlueprintDoc): BlueprintDoc {
  const pages = doc.pages.map((pg) => ({
    ...pg,
    elements: pg.elements.map((el) =>
      el.kind === 'text' && el.text === 'Blueprint for the *Order-First* Enterprise'
        ? { ...el, text: '{title}' }
        : el,
    ),
  }))
  const title =
    doc.title === 'Blueprint for the Order-First Enterprise'
      ? 'Blueprint for the *Order-First* Enterprise'
      : doc.title
  return { ...doc, title, pages }
}

function freshPageIds(page: BpPage): BpPage {
  return {
    ...page,
    id: uid('pg'),
    name: `${page.name} copy`,
    bg: { ...page.bg },
    elements: page.elements.map((e) => ({ ...e, id: uid('bp') })),
  }
}

export function BlueprintStoreProvider({
  children,
  active = true,
}: {
  children: React.ReactNode
  active?: boolean
}) {
  const hist = useHistory<BlueprintDoc>(makeStarterDoc(), 90, active)
  const doc = hist.state
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selection, setSelection] = useState<string[]>([])
  const [clipboard, setClipboard] = useState<BpEl[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [toasts, setToasts] = useState<BpToast[]>([])
  const [prefs, setPrefsState] = useState<BpPrefs>({ snap: true, showGuides: true, showGrid: false })
  const hydrated = useRef(false)

  /* ------------------------- persistence ------------------------- */

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed?.doc?.pages?.length) {
          hist.reset(migrateTitlePlaceholders({ ...makeStarterDoc(), ...parsed.doc }))
        }
      }
      const p = localStorage.getItem(PREF_KEY)
      if (p) setPrefsState((prev) => ({ ...prev, ...JSON.parse(p) }))
    } catch {
      /* corrupted store — start from the starter blueprint */
    }
    hydrated.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!hydrated.current || !active) return
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ app: 'adpl-blueprint', savedAt: Date.now(), doc }))
      } catch {
        /* quota — document still safe in memory */
      }
    }, 400)
    return () => clearTimeout(t)
  }, [doc, active])

  useEffect(() => {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(prefs))
    } catch {
      /* ignore */
    }
  }, [prefs])

  /* ---------------------------- helpers ---------------------------- */

  const toast = useCallback((msg: string, tone: BpToast['tone'] = 'info') => {
    const id = uid('t')
    setToasts((prev) => [...prev, { id, msg, tone }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2600)
  }, [])

  const setPrefs = useCallback((patch: Partial<BpPrefs>) => setPrefsState((p) => ({ ...p, ...patch })), [])

  const safeIndex = clamp(currentIndex, 0, Math.max(0, doc.pages.length - 1))
  const currentPage = doc.pages[safeIndex]
  const selectedEls = useMemo(
    () => (currentPage ? currentPage.elements.filter((e) => selection.includes(e.id)) : []),
    [currentPage, selection],
  )

  const select = useCallback((ids: string[]) => setSelection(Array.from(new Set(ids))), [])

  const mutatePage = useCallback(
    (fn: (p: BpPage) => BpPage, label: string) => {
      hist.set((d) => {
        const i = clamp(currentIndex, 0, d.pages.length - 1)
        const next = d.pages.slice()
        next[i] = fn(next[i])
        return { ...d, pages: next }
      }, label)
    },
    [hist, currentIndex],
  )

  const mutatePageTransient = useCallback(
    (fn: (p: BpPage) => BpPage) => {
      hist.setTransient((d) => {
        const i = clamp(currentIndex, 0, d.pages.length - 1)
        const next = d.pages.slice()
        next[i] = fn(next[i])
        return { ...d, pages: next }
      })
    },
    [hist, currentIndex],
  )

  /* ----------------------------- doc ops ----------------------------- */

  const patchDoc = useCallback(
    (patch: Partial<BlueprintDoc>, label = 'Document settings') => hist.set((d) => ({ ...d, ...patch }), label),
    [hist],
  )

  const selectPage = useCallback(
    (i: number) => {
      setCurrentIndex(clamp(i, 0, doc.pages.length - 1))
      setSelection([])
    },
    [doc.pages.length],
  )

  const addPageFromTemplate = useCallback(
    (templateId: string, opts?: TemplateOpts) => {
      const page = buildTemplatePage(templateId, opts)
      const index = currentIndex + 1
      hist.set((d) => {
        const next = d.pages.slice()
        next.splice(clamp(index, 0, next.length), 0, page)
        return { ...d, pages: next }
      }, `Add ${templateById(templateId).name} page`)
      setCurrentIndex(clamp(index, 0, doc.pages.length))
      setSelection([])
      toast(`Added “${templateById(templateId).name}” page`, 'ok')
    },
    [hist, currentIndex, doc.pages.length, toast],
  )

  const applyTemplateToCurrent = useCallback(
    (templateId: string) => {
      mutatePage((p) => ({ ...buildTemplatePage(templateId), id: p.id }), `Apply ${templateById(templateId).name}`)
      setSelection([])
      toast(`Template applied: ${templateById(templateId).name}`, 'ok')
    },
    [mutatePage, toast],
  )

  const duplicatePage = useCallback(
    (i?: number) => {
      const idx = i ?? currentIndex
      const src = doc.pages[idx]
      if (!src) return
      const copy = freshPageIds(src)
      hist.set((d) => {
        const next = d.pages.slice()
        next.splice(idx + 1, 0, copy)
        return { ...d, pages: next }
      }, 'Duplicate page')
      setCurrentIndex(idx + 1)
      toast('Page duplicated', 'ok')
    },
    [hist, currentIndex, doc.pages, toast],
  )

  const deletePage = useCallback(
    (i?: number) => {
      const idx = i ?? currentIndex
      if (doc.pages.length <= 1) {
        toast('A blueprint needs at least one page', 'warn')
        return
      }
      hist.set((d) => ({ ...d, pages: d.pages.filter((_, k) => k !== idx) }), 'Delete page')
      setCurrentIndex(clamp(idx - (idx === doc.pages.length - 1 ? 1 : 0), 0, doc.pages.length - 2))
      setSelection([])
      toast('Page deleted')
    },
    [hist, currentIndex, doc.pages.length, toast],
  )

  const movePage = useCallback(
    (from: number, to: number) => {
      if (from === to) return
      hist.set((d) => {
        const next = d.pages.slice()
        const [moved] = next.splice(from, 1)
        next.splice(clamp(to, 0, next.length), 0, moved)
        return { ...d, pages: next }
      }, 'Reorder pages')
      setCurrentIndex(clamp(to, 0, doc.pages.length - 1))
    },
    [hist, doc.pages.length],
  )

  const patchPage = useCallback(
    (patch: Partial<BpPage>, label = 'Page settings') => mutatePage((p) => ({ ...p, ...patch }), label),
    [mutatePage],
  )

  /* --------------------------- element ops --------------------------- */

  const addElements = useCallback(
    (els: BpEl[], selectThem = true) => {
      if (!els.length) return
      mutatePage((p) => ({ ...p, elements: [...p.elements, ...els] }), 'Insert')
      if (selectThem) setSelection(els.map((e) => e.id))
    },
    [mutatePage],
  )

  const addElement = useCallback((el: BpEl, selectIt = true) => addElements([el], selectIt), [addElements])

  const patchEls = useCallback<BpStore['patchEls']>(
    (ids, patch, mode = 'commit') => {
      if (mode === 'begin') {
        hist.begin()
        return
      }
      if (mode === 'end') {
        hist.end('Edit')
        return
      }
      if (!patch || ids.length === 0) return
      const apply = (p: BpPage): BpPage => ({
        ...p,
        elements: p.elements.map((el) => {
          if (!ids.includes(el.id)) return el
          const part = typeof patch === 'function' ? patch(el) : patch
          const merged = { ...el, ...part } as BpEl
          merged.w = Math.max(8, merged.w)
          merged.h = Math.max(4, merged.h)
          return merged
        }),
      })
      if (mode === 'live') mutatePageTransient(apply)
      else mutatePage(apply, 'Edit')
    },
    [hist, mutatePage, mutatePageTransient],
  )

  const deleteSelection = useCallback(() => {
    if (!selection.length) return
    mutatePage((p) => ({ ...p, elements: p.elements.filter((e) => !selection.includes(e.id)) }), 'Delete')
    setSelection([])
  }, [mutatePage, selection])

  const duplicateSelection = useCallback(() => {
    if (!selectedEls.length) return
    const copies = selectedEls.map((e) => ({
      ...e,
      id: uid('bp'),
      x: clamp(e.x + 14, 0, PAGE_W - e.w),
      y: clamp(e.y + 14, 0, PAGE_H - e.h),
      name: e.name ? `${e.name} copy` : undefined,
    })) as BpEl[]
    addElements(copies)
  }, [selectedEls, addElements])

  const copySelection = useCallback(() => {
    if (!selectedEls.length) return
    setClipboard(selectedEls.map((e) => ({ ...e })))
    toast(`Copied ${selectedEls.length} object${selectedEls.length > 1 ? 's' : ''}`)
  }, [selectedEls, toast])

  const paste = useCallback(() => {
    if (!clipboard?.length || !active) return
    addElements(clipboard.map((e) => ({ ...e, id: uid('bp'), x: e.x + 18, y: e.y + 18 })) as BpEl[])
  }, [clipboard, addElements, active])

  const nudge = useCallback(
    (dx: number, dy: number) => {
      if (!selection.length) return
      patchEls(selection, (el) => ({ x: el.x + dx, y: el.y + dy }))
    },
    [patchEls, selection],
  )

  const reorder = useCallback<BpStore['reorder']>(
    (dir) => {
      if (!selection.length) return
      mutatePage((p) => {
        const els = p.elements.slice()
        const picked = els.filter((e) => selection.includes(e.id))
        if (!picked.length) return p
        const rest = els.filter((e) => !selection.includes(e.id))
        if (dir === 'front') return { ...p, elements: [...rest, ...picked] }
        if (dir === 'back') return { ...p, elements: [...picked, ...rest] }
        const step = dir === 'forward' ? 1 : -1
        const out = els.slice()
        const order = step > 0 ? [...out.keys()].reverse() : [...out.keys()]
        for (const i of order) {
          if (!selection.includes(out[i].id)) continue
          const j = i + step
          if (j < 0 || j >= out.length || selection.includes(out[j].id)) continue
          const tmp = out[i]
          out[i] = out[j]
          out[j] = tmp
        }
        return { ...p, elements: out }
      }, 'Reorder')
    },
    [mutatePage, selection],
  )

  const align = useCallback<BpStore['align']>(
    (mode) => {
      if (!selection.length) return
      const els = selectedEls
      if (!els.length) return
      const l = Math.min(...els.map((e) => e.x))
      const r = Math.max(...els.map((e) => e.x + e.w))
      const t = Math.min(...els.map((e) => e.y))
      const b = Math.max(...els.map((e) => e.y + e.h))
      patchEls(selection, (el) => {
        switch (mode) {
          case 'left':
            return { x: l }
          case 'right':
            return { x: r - el.w }
          case 'hcenter':
            return { x: (l + r) / 2 - el.w / 2 }
          case 'top':
            return { y: t }
          case 'bottom':
            return { y: b - el.h }
          case 'vcenter':
            return { y: (t + b) / 2 - el.h / 2 }
          default:
            return {}
        }
      })
    },
    [patchEls, selectedEls, selection],
  )

  /* ------------------------------ media ------------------------------ */

  const insertImageFiles = useCallback<BpStore['insertImageFiles']>(
    async (files, target) => {
      const imgs = files.filter((f) => f.type.startsWith('image/'))
      if (!imgs.length) {
        toast('Those files are not images', 'warn')
        return
      }
      const created: BpEl[] = []
      for (const file of imgs) {
        const src = await normalizeUpload(file)
        const { w: iw, h: ih } = await loadImageSize(src)
        const aspect = iw / Math.max(1, ih)
        const box = target ?? { x: 156, y: 220, w: 300, h: 200 }
        let w = box.w
        let h = w / aspect
        if (h > box.h) {
          h = box.h
          w = h * aspect
        }
        const el: BpImageEl = {
          id: uid('bpi'),
          kind: 'image',
          name: file.name.replace(/\.[a-z0-9]+$/i, ''),
          src,
          x: Math.round(box.x + (box.w - w) / 2),
          y: Math.round(box.y + (box.h - h) / 2),
          w: Math.round(w),
          h: Math.round(h),
          rotation: 0,
          opacity: 1,
          fit: 'cover',
          radius: 0,
          borderColor: null,
          borderWidth: 0,
          alt: file.name,
        }
        created.push(el)
      }
      addElements(created)
      toast(`Added ${created.length} image${created.length > 1 ? 's' : ''}`, 'ok')
    },
    [addElements, toast],
  )

  /* ----------------------------- doc level ----------------------------- */

  const resetDoc = useCallback(
    (mode: 'starter' | 'blank') => {
      const next: BlueprintDoc =
        mode === 'starter'
          ? makeStarterDoc()
          : {
              schema: 1,
              id: uid('bpdoc'),
              title: 'Untitled blueprint',
              company: '[COMPANY]',
              pages: [buildTemplatePage('cover'), buildTemplatePage('blank')],
            }
      hist.reset(next)
      setCurrentIndex(0)
      setSelection([])
      toast(mode === 'starter' ? '16-page starter blueprint restored' : 'New blank blueprint created', 'ok')
    },
    [hist, toast],
  )

  const loadStarter = useCallback(() => {
    if (confirm('Replace this blueprint with the 16-page starter? Your current pages will be replaced.')) {
      resetDoc('starter')
    }
  }, [resetDoc])

  const loadProject = useCallback(
    (incoming: BlueprintDoc) => {
      if (!incoming?.pages?.length) {
        toast('That file is not a blueprint project', 'warn')
        return
      }
      hist.set(migrateTitlePlaceholders({ ...makeStarterDoc(), ...incoming }), 'Open project')
      setCurrentIndex(0)
      setSelection([])
      toast('Blueprint loaded', 'ok')
    },
    [hist, toast],
  )

  const project = useCallback(() => ({ app: 'adpl-blueprint', savedAt: Date.now(), doc }), [doc])

  const selectAll = useCallback(() => {
    setSelection(currentPage.elements.map((e) => e.id))
  }, [currentPage])

  /* ---------------------------- shortcuts ---------------------------- */

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      const meta = e.metaKey || e.ctrlKey
      if (typing) {
        if (meta && e.key.toLowerCase() === 'a') return
        if (e.key === 'Escape') t.blur()
        return
      }
      if (meta && e.key.toLowerCase() === 'c') copySelection()
      else if (meta && e.key.toLowerCase() === 'v') paste()
      else if (meta && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        duplicateSelection()
      } else if (meta && e.key.toLowerCase() === 'a') {
        e.preventDefault()
        selectAll()
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        deleteSelection()
      } else if (e.key === 'Escape') setSelection([])
      else if (e.key.startsWith('Arrow')) {
        if (!selection.length) return
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        if (e.key === 'ArrowLeft') nudge(-step, 0)
        if (e.key === 'ArrowRight') nudge(step, 0)
        if (e.key === 'ArrowUp') nudge(0, -step)
        if (e.key === 'ArrowDown') nudge(0, step)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, copySelection, paste, duplicateSelection, deleteSelection, nudge, selectAll, selection.length])

  const value: BpStore = useMemo(
    () => ({
      doc,
      currentIndex: safeIndex,
      currentPage,
      selection,
      selectedEls,
      busy,
      toasts,
      canUndo: hist.canUndo,
      canRedo: hist.canRedo,
      prefs,
      patchDoc,
      selectPage,
      addPageFromTemplate,
      applyTemplateToCurrent,
      duplicatePage,
      deletePage,
      movePage,
      patchPage,
      select,
      addElement,
      addElements,
      patchEls,
      deleteSelection,
      duplicateSelection,
      copySelection,
      paste,
      nudge,
      reorder,
      align,
      insertImageFiles,
      undo: hist.undo,
      redo: hist.redo,
      resetDoc,
      loadStarter,
      setBusy,
      toast,
      setPrefs,
      project,
      loadProject,
      selectAll,
    }),
    [
      doc, safeIndex, currentPage, selection, selectedEls, busy, toasts, hist.canUndo, hist.canRedo, prefs,
      patchDoc, selectPage, addPageFromTemplate, applyTemplateToCurrent, duplicatePage, deletePage, movePage,
      patchPage, select, addElement, addElements, patchEls, deleteSelection, duplicateSelection, copySelection,
      paste, nudge, reorder, align, insertImageFiles, hist.undo, hist.redo, resetDoc, loadStarter, setBusy,
      toast, setPrefs, project, loadProject, selectAll,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
