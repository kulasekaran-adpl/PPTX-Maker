import React from 'react'

export type AppMode = 'pptx' | 'blueprint'

const MODE_KEY = 'adpl:app-mode:v1'

export function loadMode(): AppMode {
  try {
    return localStorage.getItem(MODE_KEY) === 'blueprint' ? 'blueprint' : 'pptx'
  } catch {
    return 'pptx'
  }
}

export function saveMode(mode: AppMode) {
  try {
    localStorage.setItem(MODE_KEY, mode)
  } catch {
    /* ignore */
  }
}

/** Top-level product switch: PPTX Maker | Blueprint Editor. */
export function ModeSwitch({
  mode,
  onChange,
}: {
  mode: AppMode
  onChange: (mode: AppMode) => void
}) {
  return (
    <div className="mode-switch seg" role="tablist" aria-label="Product mode">
      <button
        type="button"
        className="btn tiny"
        data-active={mode === 'pptx'}
        onClick={() => onChange('pptx')}
        title="PowerPoint deck editor"
      >
        PPTX Maker
      </button>
      <button
        type="button"
        className="btn tiny"
        data-active={mode === 'blueprint'}
        onClick={() => onChange('blueprint')}
        title="Letter-size blueprint document editor with PDF export"
      >
        Blueprint Editor
      </button>
    </div>
  )
}
