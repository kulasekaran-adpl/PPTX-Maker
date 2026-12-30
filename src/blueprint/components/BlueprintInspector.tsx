import React, { useRef } from 'react'
import type { BpBgOrb, BpButtonEl, BpEl, BpImageEl, BpLineEl, BpPageBackground, BpRectEl, BpSvgEl, BpTableEl, BpTextEl } from '../types'
import { BUTTON_VARIANTS } from '../components'
import { normalizeHref } from './BpElementView'
import { useBlueprintStore } from '../state/useBlueprintStore'
import { BP, BP_FONTS, BP_FONT_STACK, BP_SWATCHES, PAGE_H, PAGE_W, PARAGRAPH_STYLES, type BpParagraphStyle } from '../tokens'
import { T } from '../factories'
import { downloadBlob, normalizeUpload, safeFileName } from '../../lib/util'
import { ColorField, Field, IconBtn, NumberInput, Row, Section, Seg, Select, TextInput, Toggle } from '../../components/ui'

const G = {
  bold: <b>B</b>,
  italic: <i>I</i>,
  underline: <u>U</u>,
  bullet: <span>•≡</span>,
  accent: <i>G</i>,
}

export function BlueprintInspector() {
  const store = useBlueprintStore()
  const { selection, selectedEls } = store
  if (selection.length > 0 && selectedEls.length > 0) return <ElementInspector />
  return <PageAndDocSettings />
}

/* ================================================================== */
/*  ELEMENT INSPECTOR                                                 */
/* ================================================================== */

function ElementInspector() {
  const store = useBlueprintStore()
  const { selectedEls, selection, patchEls, deleteSelection, duplicateSelection, reorder, align } = store
  const first = selectedEls[0]
  const many = selectedEls.length > 1
  const text = first.kind === 'text' ? (first as BpTextEl) : null
  const image = first.kind === 'image' ? (first as BpImageEl) : null
  const rect = first.kind === 'rect' ? (first as BpRectEl) : null
  const line = first.kind === 'line' ? (first as BpLineEl) : null
  const table = first.kind === 'table' ? (first as BpTableEl) : null
  const svg = first.kind === 'svg' ? (first as BpSvgEl) : null
  const button = first.kind === 'button' ? (first as BpButtonEl) : null
  const fileRef = useRef<HTMLInputElement>(null)
  const svgFileRef = useRef<HTMLInputElement>(null)

  const apply = (patch: Partial<BpEl> | ((el: BpEl) => Partial<BpEl>)) => patchEls(selection, patch)

  /* Multi-colour text: colour just the selected words inside the inline
     editor by wrapping the textarea selection in {#HEX}…{/#} markup.
     With no live selection it falls back to colouring the whole box. */
  const applySelectionColor = (hex: string | null) => {
    if (!text) return
    const ta = document.querySelector<HTMLTextAreaElement>('textarea.inline-text')
    if (ta && ta.dataset.bpEditing === text.id && ta.selectionStart !== ta.selectionEnd) {
      const s = ta.selectionStart
      const e = ta.selectionEnd
      const sel = ta.value.slice(s, e)
      const wrapped = hex
        ? sel
            .split('\n')
            .map((l) => (l ? `{#${hex.replace('#', '')}}${l}{/#}` : l))
            .join('\n')
        : sel.replace(/\{#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\}|\{\/#\}/g, '')
      const next = ta.value.slice(0, s) + wrapped + ta.value.slice(e)
      apply({ text: next } as Partial<BpEl>)
      ta.value = next
      ta.focus()
      ta.setSelectionRange(s, s + wrapped.length)
      return
    }
    if (hex) apply({ color: hex } as Partial<BpEl>)
  }

  const kindLabel = many
    ? `${selectedEls.length} objects`
    : text
      ? 'Text'
      : image
        ? 'Picture'
        : rect
          ? 'Rectangle'
          : line
            ? 'Line'
            : table
              ? 'Table'
              : button
                ? 'Button'
                : 'SVG'

  const applyBrandColor = (hex: string) => {
    if (text) apply({ color: hex } as Partial<BpEl>)
    else if (rect) apply({ fill: hex } as Partial<BpEl>)
    else if (line) apply({ color: hex } as Partial<BpEl>)
    else if (table) apply({ headerFill: hex } as Partial<BpEl>)
    else if (image) apply({ borderColor: hex } as Partial<BpEl>)
    else store.toast('Brand colours apply to text, shapes, lines and tables')
  }

  const applyStyle = (st: BpParagraphStyle) => {
    apply({
      styleId: st.id,
      font: st.font,
      weight: st.weight,
      bold: st.weight >= 700,
      italic: st.italic,
      size: st.size,
      leading: st.leading,
      color: st.color,
      uppercase: !!st.uppercase,
      accentGelasio: !!st.accentGelasio,
      accentScale: st.accentScale ?? 1,
      charSpacing: st.charSpacing,
      ...(st.align ? { align: st.align } : {}),
    } as Partial<BpEl>)
    store.toast(`Style applied: ${st.label}`)
  }

  return (
    <div className="panel-body">
      <div className="el-head">
        <div className="el-title">
          <span className={`dot kind-${first.kind}`} />
          <b>{kindLabel}</b>
        </div>
        <div className="el-actions">
          <IconBtn title="Duplicate (Ctrl+D)" onClick={duplicateSelection}>
            ⧉
          </IconBtn>
          <IconBtn title={first.hidden ? 'Show' : 'Hide'} onClick={() => apply({ hidden: !first.hidden })}>
            {first.hidden ? '◌' : '◉'}
          </IconBtn>
          <IconBtn title={first.locked ? 'Unlock' : 'Lock'} onClick={() => apply({ locked: !first.locked })} active={first.locked}>
            {first.locked ? '🔒' : '🔓'}
          </IconBtn>
          <IconBtn title="Delete" onClick={deleteSelection} danger>
            🗑
          </IconBtn>
        </div>
      </div>

      <Section title="Position & size (pt)">
        <Row>
          <Field label="X">
            <NumberInput value={first.x} step={1} onChange={(v) => apply({ x: v })} suffix="pt" />
          </Field>
          <Field label="Y">
            <NumberInput value={first.y} step={1} onChange={(v) => apply({ y: v })} suffix="pt" />
          </Field>
          <Field label="Width">
            <NumberInput value={first.w} step={1} min={8} onChange={(v) => apply({ w: v })} suffix="pt" />
          </Field>
          <Field label="Height">
            <NumberInput value={first.h} step={1} min={4} onChange={(v) => apply({ h: v })} suffix="pt" />
          </Field>
        </Row>
        <Row>
          <Field label="Rotation">
            <NumberInput value={first.rotation} step={1} onChange={(v) => apply({ rotation: ((v % 360) + 360) % 360 })} suffix="°" />
          </Field>
          <Field label="Opacity">
            <input
              className="range"
              type="range"
              min={5}
              max={100}
              value={Math.round(first.opacity * 100)}
              onChange={(e) => apply({ opacity: Number(e.target.value) / 100 })}
            />
          </Field>
        </Row>
        <div className="quick-grid bp-quick">
          <button className="btn tiny" onClick={() => apply({ x: 60 })}>
            Left margin · 60
          </button>
          <button className="btn tiny" onClick={() => apply({ x: 313 })}>
            Right column · 313
          </button>
          <button className="btn tiny" onClick={() => apply({ x: Math.round((PAGE_W - first.w) / 2) })}>
            Centre H
          </button>
          <button className="btn tiny" onClick={() => apply({ x: Math.round(552 - first.w) })}>
            Right margin · 552
          </button>
          <button className="btn tiny" onClick={() => apply({ y: Math.round((PAGE_H - first.h) / 2) })}>
            Centre V
          </button>
          <button className="btn tiny" onClick={() => apply({ x: 60, w: 492 })}>
            Full width
          </button>
        </div>
      </Section>

      <Section title="Arrange · layers">
        <div className="row" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <IconBtn title="Bring to front" onClick={() => reorder('front')}>
            ⤒
          </IconBtn>
          <IconBtn title="Bring forward" onClick={() => reorder('forward')}>
            ↑
          </IconBtn>
          <IconBtn title="Send backward" onClick={() => reorder('backward')}>
            ↓
          </IconBtn>
          <IconBtn title="Send to back" onClick={() => reorder('back')}>
            ⤓
          </IconBtn>
        </div>
        {many && (
          <div className="row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <IconBtn title="Align left" onClick={() => align('left')}>
              ⇤
            </IconBtn>
            <IconBtn title="Align centre" onClick={() => align('hcenter')}>
              ⇔
            </IconBtn>
            <IconBtn title="Align right" onClick={() => align('right')}>
              ⇥
            </IconBtn>
          </div>
        )}
        <Row cols={1}>
          <Field label="Layer name">
            <TextInput value={first.name ?? ''} placeholder={kindLabel} onChange={(v) => apply({ name: v })} />
          </Field>
        </Row>
        <LayerList />
      </Section>

      {text && (
        <Section title="Text">
          <div className="field">
            <span className="field-label">Paragraph style — one click applies the token</span>
            <div className="bp-style-list">
              {PARAGRAPH_STYLES.map((st) => (
                <button
                  key={st.id}
                  className="bp-style-btn"
                  data-active={text.styleId === st.id}
                  title={`${st.label} · ${st.font} ${st.size}pt${st.leading ? ` / ${st.leading}` : ''}`}
                  onClick={() => applyStyle(st)}
                >
                  <span
                    className="bp-style-preview"
                    style={{
                      fontFamily: BP_FONT_STACK[st.font],
                      fontStyle: st.italic ? 'italic' : 'normal',
                      fontWeight: st.weight,
                      fontSize: Math.min(st.size, 17),
                      textTransform: st.uppercase ? 'uppercase' : undefined,
                    }}
                  >
                    Ag
                  </span>
                  <span className="bp-style-name">{st.label}</span>
                  <span className="bp-style-meta">
                    {st.font === 'Montserrat' ? 'M' : 'G'} {st.size}
                    {st.leading ? `/${st.leading}` : ''}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <Row cols={1}>
            <Field label="Content">
              <textarea
                className="input textarea"
                value={many ? '' : text.text}
                placeholder={many ? 'Multiple text boxes selected' : 'Type your text…'}
                onFocus={() => patchEls(selection, null, 'begin')}
                onChange={(e) => patchEls(selection, { text: e.target.value } as Partial<BpEl>, 'live')}
                onBlur={() => patchEls([], null, 'end')}
              />
            </Field>
          </Row>
          <p className="hint">
            Character overrides: <code>**bold**</code> <code>*accent*</code> (Gelasio in Heading styles) <code>^Gelasio^</code>{' '}
            <code>__underline__</code>. Start a line with <code>- </code> for a bullet. <code>{'{page}'}</code> prints the page number.
          </p>

          <Row>
            <Field label="Font">
              <Select
                value={text.font}
                onChange={(v) => apply({ font: v, styleId: text.styleId } as Partial<BpEl>)}
                options={BP_FONTS.map((f) => ({ value: f, label: f }))}
              />
            </Field>
            <Field label="Weight">
              <Select
                value={String(text.weight)}
                onChange={(v) => apply({ weight: Number(v), bold: Number(v) >= 700 } as Partial<BpEl>)}
                options={[300, 400, 500, 600, 700, 800].map((w) => ({ value: String(w), label: String(w) }))}
              />
            </Field>
          </Row>
          <Row>
            <Field label="Size">
              <NumberInput value={text.size} min={4} max={160} step={0.5} onChange={(v) => apply({ size: v, styleId: 'custom' } as Partial<BpEl>)} suffix="pt" />
            </Field>
            <Field label="Leading (0 = auto)">
              <NumberInput
                value={text.leading ?? 0}
                min={0}
                max={200}
                step={0.5}
                onChange={(v) => apply({ leading: v > 0 ? v : null } as Partial<BpEl>)}
                suffix="pt"
              />
            </Field>
          </Row>
          <Row>
            <div className="field">
              <span className="field-label">Character</span>
              <div className="row" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
                <IconBtn title="Bold" active={text.bold} onClick={() => apply({ bold: !text.bold, weight: !text.bold ? 700 : 400 } as Partial<BpEl>)}>
                  {G.bold}
                </IconBtn>
                <IconBtn title="Italic" active={text.italic} onClick={() => apply({ italic: !text.italic })}>
                  {G.italic}
                </IconBtn>
                <IconBtn title="Underline" active={text.underline} onClick={() => apply({ underline: !text.underline })}>
                  {G.underline}
                </IconBtn>
                <IconBtn title="Bullets" active={text.bullets} onClick={() => apply({ bullets: !text.bullets })}>
                  {G.bullet}
                </IconBtn>
                <IconBtn title="Gelasio accents: *italic* runs render in Gelasio Italic" active={text.accentGelasio} onClick={() => apply({ accentGelasio: !text.accentGelasio })}>
                  {G.accent}
                </IconBtn>
              </div>
            </div>
            <ColorField label="Colour" value={text.color} swatches={BP_SWATCHES} placeholder="#0F1A2D" onChange={(v) => apply({ color: v ?? BP.navy })} />
          </Row>
          <Row cols={1}>
            <div className="field">
              <span className="field-label">Selected text colour</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {BP_SWATCHES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    title={`${s.name} — colour the selected words (double-click the text box and select first)`}
                    onMouseDown={(ev) => {
                      ev.preventDefault()
                      applySelectionColor(s.value)
                    }}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      border: '1px solid rgba(15,26,45,0.25)',
                      background: s.value,
                      cursor: 'pointer',
                      padding: 0,
                      flex: 'none',
                    }}
                  />
                ))}
                <button
                  type="button"
                  className="btn tiny"
                  title="Remove colour markup from the selected words"
                  onMouseDown={(ev) => {
                    ev.preventDefault()
                    applySelectionColor(null)
                  }}
                >
                  Clear
                </button>
              </div>
              <span className="hint">
                Double-click the text box, select a few words, then tap a colour — that part changes colour, the rest stays. No selection → whole box
                recolours.
              </span>
            </div>
          </Row>
          <Row>
            <div className="field">
              <span className="field-label">Horizontal</span>
              <Seg
                value={text.align}
                onChange={(v) => apply({ align: v } as Partial<BpEl>)}
                options={[
                  { value: 'left', label: '⬅' },
                  { value: 'center', label: '⬌' },
                  { value: 'right', label: '➡' },
                  { value: 'justify', label: '☰' },
                ]}
              />
            </div>
            <div className="field">
              <span className="field-label">Vertical</span>
              <Seg
                value={text.valign}
                onChange={(v) => apply({ valign: v } as Partial<BpEl>)}
                options={[
                  { value: 'top', label: '⬆' },
                  { value: 'middle', label: '⇕' },
                  { value: 'bottom', label: '⬇' },
                ]}
              />
            </div>
          </Row>
          <Row>
            <Field label="Letter spacing">
              <NumberInput value={text.charSpacing} step={0.2} min={-2} max={12} onChange={(v) => apply({ charSpacing: v })} suffix="pt" />
            </Field>
            <Field label="Box padding">
              <NumberInput value={text.padding} step={1} min={0} max={60} onChange={(v) => apply({ padding: v })} suffix="pt" />
            </Field>
          </Row>
          <Toggle label="ALL CAPS" checked={text.uppercase} onChange={(on) => apply({ uppercase: on })} />
          <Row>
            <ColorField label="Text fill" value={text.fill} swatches={BP_SWATCHES} placeholder="#E8F4FB" allowNone onChange={(v) => apply({ fill: v })} />
            <Field label="Accent scale">
              <NumberInput value={text.accentScale} step={0.05} min={0.7} max={1.6} onChange={(v) => apply({ accentScale: v })} />
            </Field>
          </Row>
        </Section>
      )}

      {image && (
        <Section title="Picture">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const src = await normalizeUpload(file, 2400)
              apply({ src, name: file.name.replace(/\.[a-z0-9]+$/i, '') } as Partial<BpEl>)
              e.target.value = ''
            }}
          />
          <button className="btn tiny wide" onClick={() => fileRef.current?.click()}>
            {image.src ? 'Replace picture…' : 'Add a picture (e.g. cover background)…'}
          </button>
          <div className="field">
            <span className="field-label">Fit</span>
            <Seg
              value={image.fit}
              onChange={(v) => apply({ fit: v } as Partial<BpEl>)}
              options={[
                { value: 'cover', label: 'Fill', title: 'Cover — crops to fill the box' },
                { value: 'contain', label: 'Fit', title: 'Contain — nothing cropped' },
                { value: 'stretch', label: 'Stretch', title: 'Stretch to the box' },
              ]}
            />
          </div>
          <Row>
            <Field label="Corner radius">
              <NumberInput value={image.radius} step={1} min={0} max={200} onChange={(v) => apply({ radius: v })} suffix="pt" />
            </Field>
            <Field label="Border width">
              <NumberInput value={image.borderWidth} step={0.25} min={0} max={12} onChange={(v) => apply({ borderWidth: v })} suffix="pt" />
            </Field>
          </Row>
          <Row>
            <ColorField label="Border" value={image.borderColor} swatches={BP_SWATCHES} placeholder="#0F1A2D" allowNone onChange={(v) => apply({ borderColor: v })} />
            <Field label="Alt text">
              <TextInput value={image.alt} onChange={(v) => apply({ alt: v })} placeholder="Describes the image" />
            </Field>
          </Row>
          <div className="field">
            <span className="field-label">Frame style</span>
            <Seg
              value={image.frame ?? 'clean'}
              onChange={(v) => apply({ frame: v } as Partial<BpEl>)}
              options={[
                { value: 'clean', label: 'Clean', title: 'Picture fills the box, nothing else' },
                { value: 'keyline', label: 'Keyline', title: 'Fine border around the picture' },
                { value: 'card', label: 'Card', title: 'White mount + soft shadow, like a printed card' },
                { value: 'caption', label: 'Caption', title: 'Keyline with a caption strip along the bottom' },
                { value: 'overlay', label: 'Overlay', title: 'Caption in white over a navy gradient at the bottom' },
              ]}
            />
          </div>
          <Row cols={1}>
            <Field label="Caption (Caption / Overlay frames)">
              <TextInput
                value={image.caption ?? ''}
                onChange={(v) => apply({ caption: v } as Partial<BpEl>)}
                placeholder="e.g. Figure 1 · The operating model on one page"
              />
            </Field>
          </Row>
          <Row>
            <Field label="Focal X">
              <NumberInput value={image.focalX ?? 50} step={5} min={0} max={100} onChange={(v) => apply({ focalX: v } as Partial<BpEl>)} suffix="%" />
            </Field>
            <Field label="Focal Y">
              <NumberInput value={image.focalY ?? 50} step={5} min={0} max={100} onChange={(v) => apply({ focalY: v } as Partial<BpEl>)} suffix="%" />
            </Field>
          </Row>
          <Toggle label="Drop shadow" checked={!!image.shadow} onChange={(on) => apply({ shadow: on } as Partial<BpEl>)} />
          <div className="quick-grid">
            <button className="btn tiny" onClick={() => apply({ radius: 0 })}>Sharp</button>
            <button className="btn tiny" onClick={() => apply({ radius: 6 })}>Soft · 6</button>
            <button className="btn tiny" onClick={() => apply({ radius: 14 })}>Round · 14</button>
            <button
              className="btn tiny"
              onClick={() => apply({ frame: 'card', shadow: true, radius: 10 } as Partial<BpEl>)}
            >
              Premium card
            </button>
          </div>
        </Section>
      )}

      {rect && (
        <Section title="Rectangle">
          <div className="field">
            <span className="field-label">Shape</span>
            <Seg
              value={rect.shape}
              onChange={(v) => apply({ shape: v } as Partial<BpEl>)}
              options={[
                { value: 'rect', label: 'Rect' },
                { value: 'roundRect', label: 'Rounded' },
                { value: 'ellipse', label: 'Oval' },
              ]}
            />
          </div>
          <Row>
            <ColorField label="Fill" value={rect.fill} swatches={BP_SWATCHES} placeholder="#0081BC" allowNone onChange={(v) => apply({ fill: v })} />
            <Field label="Fill opacity">
              <input
                className="range"
                type="range"
                min={0}
                max={100}
                value={Math.round(rect.fillOpacity * 100)}
                onChange={(e) => apply({ fillOpacity: Number(e.target.value) / 100 })}
              />
            </Field>
          </Row>
          <Row>
            <ColorField label="Stroke" value={rect.stroke} swatches={BP_SWATCHES} placeholder="#0F1A2D" allowNone onChange={(v) => apply({ stroke: v })} />
            <Field label="Stroke width">
              <NumberInput value={rect.strokeWidth} step={0.25} min={0} max={24} onChange={(v) => apply({ strokeWidth: v })} suffix="pt" />
            </Field>
          </Row>
          <Row>
            <ColorField
              label="Gradient to"
              value={rect.gradientTo ?? null}
              swatches={BP_SWATCHES}
              placeholder="#00457B"
              allowNone
              onChange={(v) => apply({ gradientTo: v })}
            />
            <div className="field">
              <span className="field-label">Angle</span>
              <Seg
                value={String(rect.gradientAngle ?? 135)}
                onChange={(v) => apply({ gradientAngle: Number(v) } as Partial<BpEl>)}
                options={[
                  { value: '90', label: '→' },
                  { value: '135', label: '↘' },
                  { value: '180', label: '↓' },
                  { value: '225', label: '↙' },
                ]}
              />
            </div>
          </Row>
          <Row cols={1}>
            <button
              type="button"
              className={`btn tiny wide ${rect.shadow ? 'bp-on' : ''}`}
              onClick={() => apply({ shadow: !rect.shadow })}
            >
              {rect.shadow ? '✓ ' : ''}Drop shadow
            </button>
          </Row>
          <Row>
            <div className="field">
              <span className="field-label">Dash</span>
              <Seg
                value={rect.dash}
                onChange={(v) => apply({ dash: v } as Partial<BpEl>)}
                options={[
                  { value: 'solid', label: '——' },
                  { value: 'dash', label: '– –' },
                  { value: 'dot', label: '· ·' },
                ]}
              />
            </div>
            {rect.shape === 'roundRect' && (
              <Field label="Corner radius">
                <NumberInput value={rect.radius} step={1} min={0} max={120} onChange={(v) => apply({ radius: v })} suffix="pt" />
              </Field>
            )}
          </Row>
        </Section>
      )}

      {line && (
        <Section title="Line">
          <Row>
            <ColorField label="Colour" value={line.color} swatches={BP_SWATCHES} placeholder="#D8DEE4" onChange={(v) => apply({ color: v ?? BP.navy })} />
            <Field label="Thickness">
              <NumberInput value={line.width} step={0.25} min={0.25} max={24} onChange={(v) => apply({ width: v })} suffix="pt" />
            </Field>
          </Row>
          <div className="field">
            <span className="field-label">Dash</span>
            <Seg
              value={line.dash}
              onChange={(v) => apply({ dash: v } as Partial<BpEl>)}
              options={[
                { value: 'solid', label: '——' },
                { value: 'dash', label: '– –' },
                { value: 'dot', label: '· ·' },
              ]}
            />
          </div>
          <p className="hint">Tip: a 3 pt bright-blue vertical line at the left edge turns this into a callout rule.</p>
        </Section>
      )}

      {table && <TableInspector table={table} apply={apply} />}

      {button && (
        <Section title="Button">
          <Row cols={1}>
            <Field label="Label">
              <TextInput value={button.label} onChange={(v) => apply({ label: v } as Partial<BpEl>)} />
            </Field>
            <Field label="Link (opens in a new tab)">
              <TextInput
                value={button.href}
                placeholder="https://example.com"
                onChange={(v) => apply({ href: v } as Partial<BpEl>)}
              />
            </Field>
          </Row>
          <Row cols={1}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                className="btn tiny"
                disabled={!button.href.trim()}
                onClick={() => window.open(normalizeHref(button.href), '_blank', 'noopener,noreferrer')}
              >
                Test link ↗
              </button>
              <span className="hint" style={{ margin: 0 }}>
                Clickable in Preview and in the exported PDF.
              </span>
            </div>
          </Row>
          <div className="field">
            <span className="field-label">Style preset</span>
            <div className="bp-bg-presets">
              {Object.entries(BUTTON_VARIANTS).map(([name, preset]) => (
                <button
                  key={name}
                  type="button"
                  className="bp-bg-preset"
                  onClick={() => apply(preset as Partial<BpEl>)}
                >
                  <span
                    className="bp-bg-swatch"
                    style={{
                      background: preset.fill
                        ? `linear-gradient(120deg, ${preset.fill}, ${preset.gradientTo ?? preset.fill})`
                        : 'transparent',
                    }}
                  />
                  <span style={{ textTransform: 'capitalize' }}>{name}</span>
                </button>
              ))}
            </div>
          </div>
          <Row>
            <ColorField label="Fill" value={button.fill} swatches={BP_SWATCHES} placeholder="#0081BC" allowNone onChange={(v) => apply({ fill: v } as Partial<BpEl>)} />
            <ColorField label="Gradient to" value={button.gradientTo ?? null} swatches={BP_SWATCHES} placeholder="#00457B" allowNone onChange={(v) => apply({ gradientTo: v } as Partial<BpEl>)} />
          </Row>
          <Row>
            <ColorField label="Text colour" value={button.ink} swatches={BP_SWATCHES} placeholder="#FFFFFF" onChange={(v) => apply({ ink: v ?? BP.white } as Partial<BpEl>)} />
            <div className="field">
              <span className="field-label">Angle</span>
              <Seg
                value={String(button.gradientAngle ?? 120)}
                onChange={(v) => apply({ gradientAngle: Number(v) } as Partial<BpEl>)}
                options={[
                  { value: '90', label: '→' },
                  { value: '120', label: '↘' },
                  { value: '180', label: '↓' },
                  { value: '225', label: '↙' },
                ]}
              />
            </div>
          </Row>
          <Row>
            <Field label="Text size">
              <NumberInput value={button.fontSize} min={6} max={40} step={0.5} onChange={(v) => apply({ fontSize: v } as Partial<BpEl>)} suffix="pt" />
            </Field>
            <Field label="Letter spacing">
              <NumberInput value={button.charSpacing} min={-1} max={8} step={0.2} onChange={(v) => apply({ charSpacing: v } as Partial<BpEl>)} suffix="pt" />
            </Field>
          </Row>
          <Row>
            <Toggle label="Bold" checked={button.bold} onChange={(on) => apply({ bold: on } as Partial<BpEl>)} />
            <Toggle label="ALL CAPS" checked={button.uppercase} onChange={(on) => apply({ uppercase: on } as Partial<BpEl>)} />
          </Row>
          <Row>
            <Field label="Corner radius (999 = pill)">
              <NumberInput value={button.radius} min={0} max={999} step={1} onChange={(v) => apply({ radius: v } as Partial<BpEl>)} suffix="pt" />
            </Field>
            <div className="field">
              <span className="field-label">Corners</span>
              <div className="row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <button className="btn tiny" onClick={() => apply({ radius: 999 } as Partial<BpEl>)}>Pill</button>
                <button className="btn tiny" onClick={() => apply({ radius: 10 } as Partial<BpEl>)}>Rounded</button>
                <button className="btn tiny" onClick={() => apply({ radius: 0 } as Partial<BpEl>)}>Square</button>
              </div>
            </div>
          </Row>
          <Row>
            <div className="field">
              <span className="field-label">Label align</span>
              <Seg
                value={button.align}
                onChange={(v) => apply({ align: v } as Partial<BpEl>)}
                options={[
                  { value: 'left', label: '⬅' },
                  { value: 'center', label: '⬌' },
                  { value: 'right', label: '➡' },
                ]}
              />
            </div>
            <Toggle label="Drop shadow" checked={button.shadow} onChange={(on) => apply({ shadow: on } as Partial<BpEl>)} />
          </Row>
          <Row>
            <ColorField label="Stroke" value={button.stroke} swatches={BP_SWATCHES} placeholder="#0F1A2D" allowNone onChange={(v) => apply({ stroke: v } as Partial<BpEl>)} />
            <Field label="Stroke width">
              <NumberInput value={button.strokeWidth} min={0} max={12} step={0.25} onChange={(v) => apply({ strokeWidth: v } as Partial<BpEl>)} suffix="pt" />
            </Field>
          </Row>
        </Section>
      )}

      {svg && (
        <Section title="SVG artwork">
          <input
            ref={svgFileRef}
            type="file"
            accept=".svg,image/svg+xml"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const markup = await file.text()
              apply({ markup, name: file.name.replace(/\.[a-z0-9]+$/i, '') } as Partial<BpEl>)
              e.target.value = ''
            }}
          />
          <button className="btn tiny wide" onClick={() => svgFileRef.current?.click()}>
            Load .svg file…
          </button>
          <Field label="SVG markup">
            <textarea
              className="input textarea bp-code"
              value={svg.markup}
              placeholder="<svg …>…</svg>"
              onFocus={() => patchEls(selection, null, 'begin')}
              onChange={(e) => patchEls(selection, { markup: e.target.value } as Partial<BpEl>, 'live')}
              onBlur={() => patchEls([], null, 'end')}
            />
          </Field>
          <p className="hint">Paste inline SVG (e.g. from Illustrator/Figma “copy SVG”) or load an .svg file. It scales to the box.</p>
        </Section>
      )}

      <Section title="Brand swatches">
        <div className="bp-brand-grid">
          {BP_SWATCHES.map((s) => (
            <button
              key={s.value}
              className="bp-brand-sw"
              style={{ background: s.value }}
              title={`${s.name} · ${s.value} — click to apply`}
              onClick={() => applyBrandColor(s.value)}
            />
          ))}
        </div>
        <p className="hint">One click applies the token to the selected text / shape / line / table header.</p>
      </Section>
    </div>
  )
}

function LayerList() {
  const store = useBlueprintStore()
  const { currentPage, selection, select, patchEls } = store
  const reversed = [...currentPage.elements].reverse()
  return (
    <div className="bp-layers">
      {reversed.map((el) => (
        <div key={el.id} className={`bp-layer ${selection.includes(el.id) ? 'active' : ''} ${el.hidden ? 'hidden-el' : ''}`}>
          <button className="bp-layer-main" onClick={() => select([el.id])} title={`${el.kind} — click to select`}>
            <span className="bp-layer-kind">{el.kind}</span>
            <span className="bp-layer-name">{el.name || el.kind}</span>
          </button>
          <button
            className="bp-layer-btn"
            title={el.hidden ? 'Show' : 'Hide'}
            onClick={() => patchEls([el.id], { hidden: !el.hidden })}
          >
            {el.hidden ? '◌' : '◉'}
          </button>
          <button
            className="bp-layer-btn"
            title={el.locked ? 'Unlock' : 'Lock'}
            onClick={() => patchEls([el.id], { locked: !el.locked })}
          >
            {el.locked ? '🔒' : '🔓'}
          </button>
        </div>
      ))}
      {reversed.length === 0 && <p className="hint">No elements on this page yet.</p>}
    </div>
  )
}

/* ------------------------------ table ------------------------------ */

function TableInspector({
  table,
  apply,
}: {
  table: BpTableEl
  apply: (patch: Partial<BpEl> | ((el: BpEl) => Partial<BpEl>)) => void
}) {
  const store = useBlueprintStore()
  const { selection, patchEls } = store
  const cols = Math.max(1, ...table.rows.map((r) => r.length))
  const textValue = table.rows.map((r) => r.join(' | ')).join('\n')

  const setRows = (rows: string[][]) => {
    const width = Math.max(1, ...rows.map((r) => r.length))
    apply({
      rows: rows.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? '')),
      columns: Array.from({ length: width }, (_, i) => table.columns[i] ?? 1 / width),
    } as Partial<BpEl>)
  }

  return (
    <Section title={`Table · ${table.rows.length} × ${cols}`}>
      <Field label="Cells (one row per line, cells separated by | )">
        <textarea
          className="input textarea"
          value={textValue}
          onFocus={() => patchEls(selection, null, 'begin')}
          onChange={(e) => {
            const rows = e.target.value.split('\n').map((ln) => ln.split('|').map((c) => c.trim()))
            patchEls(selection, { rows } as Partial<BpEl>, 'live')
          }}
          onBlur={() => patchEls([], null, 'end')}
        />
      </Field>
      <div className="quick-grid bp-quick">
        <button className="btn tiny" onClick={() => setRows([...table.rows, Array.from({ length: cols }, () => 'Cell')])}>
          + Row
        </button>
        <button className="btn tiny" disabled={table.rows.length <= 1} onClick={() => setRows(table.rows.slice(0, -1))}>
          − Row
        </button>
        <button className="btn tiny" onClick={() => setRows(table.rows.map((r) => [...r, 'Cell']))}>
          + Column
        </button>
        <button className="btn tiny" disabled={cols <= 1} onClick={() => setRows(table.rows.map((r) => r.slice(0, -1)))}>
          − Column
        </button>
      </div>
      <Toggle label="Header row (navy, white 6 pt caps)" checked={table.headerRow} onChange={(on) => apply({ headerRow: on })} />
      <Toggle label="First column bold navy" checked={table.firstColBold} onChange={(on) => apply({ firstColBold: on })} />
      <Row>
        <ColorField label="Header fill" value={table.headerFill} swatches={BP_SWATCHES} placeholder="#0F1A2D" onChange={(v) => apply({ headerFill: v ?? BP.navy })} />
        <ColorField label="Header text" value={table.headerColor} swatches={BP_SWATCHES} placeholder="#FFFFFF" onChange={(v) => apply({ headerColor: v ?? BP.white })} />
      </Row>
      <Row>
        <ColorField label="Row rules" value={table.ruleColor} swatches={BP_SWATCHES} placeholder="#D8DEE4" onChange={(v) => apply({ ruleColor: v ?? '#D8DEE4' })} />
        <Field label="Cell padding">
          <NumberInput value={table.cellPadding} step={1} min={2} max={24} onChange={(v) => apply({ cellPadding: v })} suffix="pt" />
        </Field>
      </Row>
      <Row>
        <Field label="Body size">
          <NumberInput value={table.fontSize} step={0.5} min={5} max={20} onChange={(v) => apply({ fontSize: v })} suffix="pt" />
        </Field>
        <Field label="Header size">
          <NumberInput value={table.headerSize} step={0.5} min={4} max={14} onChange={(v) => apply({ headerSize: v })} suffix="pt" />
        </Field>
      </Row>
    </Section>
  )
}

/* ================================================================== */
/*  PAGE + DOCUMENT SETTINGS (nothing selected)                       */
/* ================================================================== */

function PageAndDocSettings() {
  const store = useBlueprintStore()
  const { currentPage, currentIndex, doc, patchPage, patchDoc, addElement, loadStarter, resetDoc, project, loadProject, toast } = store
  const bgRef = useRef<HTMLInputElement>(null)
  const openRef = useRef<HTMLInputElement>(null)

  const insertStyled = (st: BpParagraphStyle) => {
    const el = T(60, 300, 492, Math.max(24, st.size * 1.6), st.id === 'heading' ? 'A heading with a *Gelasio* accent' : 'Type the words here…', st.id, { name: st.label })
    addElement(el)
    toast(`Inserted “${st.label}” text — edit it on the canvas`, 'ok')
  }

  /* -------- cover-page background editor (no image uploads needed) -------- */
  const bg = currentPage.bg
  const patchBg = (patch: Partial<BpPageBackground>, label: string) =>
    patchPage({ bg: { ...bg, ...patch } }, label)

  const GRADIENTS: { name: string; from: string; to: string | null; angle: number }[] = [
    { name: 'None', from: BP.white, to: null, angle: 135 },
    { name: 'Midnight', from: BP.navy, to: BP.blueDark, angle: 135 },
    { name: 'Royal', from: BP.blueDark, to: BP.blueMid, angle: 90 },
    { name: 'Lagoon', from: BP.blueMid, to: BP.blueBright, angle: 135 },
    { name: 'Ember', from: BP.yellow, to: BP.orange, angle: 135 },
    { name: 'Frost', from: BP.white, to: BP.calloutTint, angle: 135 },
  ]
  const GLOWS: { name: string; orbs: BpBgOrb[] }[] = [
    { name: 'None', orbs: [] },
    {
      name: 'Side glows',
      orbs: [
        { x: 0, y: 0.16, r: 0.36, color: BP.blueBright, opacity: 0.5 },
        { x: 1, y: 0.84, r: 0.32, color: BP.orange, opacity: 0.35 },
      ],
    },
    {
      name: 'Corners',
      orbs: [
        { x: 0, y: 0, r: 0.3, color: BP.blueMid, opacity: 0.4 },
        { x: 1, y: 0, r: 0.26, color: BP.blueBright, opacity: 0.35 },
        { x: 0, y: 1, r: 0.26, color: BP.yellow, opacity: 0.25 },
        { x: 1, y: 1, r: 0.3, color: BP.orange, opacity: 0.3 },
      ],
    },
    { name: 'Top aura', orbs: [{ x: 0.5, y: 0, r: 0.48, color: BP.blueBright, opacity: 0.4 }] },
    { name: 'Bottom aura', orbs: [{ x: 0.5, y: 1, r: 0.48, color: BP.blueMid, opacity: 0.4 }] },
  ]
  const COVER_PRESETS: { name: string; patch: Partial<BpPageBackground> }[] = [
    {
      name: 'Midnight Blueprint',
      patch: {
        color: BP.navy, gradientTo: BP.blueDark, gradientAngle: 135, blueprint: true, blueprintSeed: 23,
        grid: false, vignette: true,
        orbs: [
          { x: 0, y: 0.14, r: 0.34, color: BP.blueBright, opacity: 0.45 },
          { x: 1, y: 0.86, r: 0.3, color: BP.orange, opacity: 0.3 },
        ],
      },
    },
    {
      name: 'Aurora Blur',
      patch: {
        color: BP.navy, gradientTo: BP.blueMid, gradientAngle: 120, blueprint: false,
        grid: false, vignette: true,
        orbs: [
          { x: 0.05, y: 0.2, r: 0.42, color: BP.blueBright, opacity: 0.55 },
          { x: 0.95, y: 0.75, r: 0.38, color: BP.yellow, opacity: 0.35 },
          { x: 0.8, y: 0.1, r: 0.22, color: BP.orange, opacity: 0.3 },
        ],
      },
    },
    {
      name: 'Royal Gradient',
      patch: { color: BP.blueDark, gradientTo: BP.blueMid, gradientAngle: 90, blueprint: false, grid: false, vignette: false, orbs: [] },
    },
    {
      name: 'Frost Graph',
      patch: { color: BP.white, gradientTo: BP.calloutTint, gradientAngle: 135, blueprint: false, grid: true, vignette: false, orbs: [] },
    },
    {
      name: 'Ember Edge',
      patch: {
        color: BP.navy, gradientTo: BP.blueDark, gradientAngle: 160, blueprint: true, blueprintSeed: 41,
        grid: false, vignette: true,
        orbs: [
          { x: 1, y: 0.6, r: 0.34, color: BP.orange, opacity: 0.5 },
          { x: 0, y: 0.1, r: 0.26, color: BP.yellow, opacity: 0.3 },
        ],
      },
    },
    {
      name: 'Slate Paper',
      patch: {
        color: BP.calloutTint, gradientTo: BP.white, gradientAngle: 150, blueprint: true, blueprintSeed: 9,
        grid: true, vignette: false, orbs: [],
      },
    },
  ]
  const bgToggle = (label: string, on: boolean, onClick: () => void) => (
    <button type="button" className={`btn tiny bp-bg-toggle ${on ? 'bp-on' : ''}`} onClick={onClick}>
      {on ? '✓ ' : ''}{label}
    </button>
  )

  return (
    <div className="panel-body">
      <Section title={`Page ${currentIndex + 1} · ${currentPage.name}`}>
        <Row cols={1}>
          <Field label="Page name">
            <TextInput value={currentPage.name} onChange={(v) => patchPage({ name: v }, 'Rename page')} />
          </Field>
        </Row>
        <p className="hint">
          Template: <b>{currentPage.templateId}</b> · {currentPage.elements.length} elements · Letter portrait 612 × 792 pt, margins 60 pt.
        </p>
        <p className="hint" style={{ marginTop: 0 }}>
          Cover editor — colour, gradient and blur glows sit under the page elements and adapt automatically (the blueprint ink switches for dark
          pages). No image upload needed.
        </p>
        <ColorField
          label="Page background"
          value={bg.color}
          swatches={BP_SWATCHES}
          placeholder="#FFFFFF"
          onChange={(v) => patchBg({ color: v ?? BP.white }, 'Page background')}
        />
        <div className="field">
          <span className="field-label">Gradient</span>
          <div className="bp-bg-presets">
            {GRADIENTS.map((g) => (
              <button
                key={g.name}
                type="button"
                className={`bp-bg-preset ${(bg.gradientTo ?? null) === g.to && (g.to === null || bg.color === g.from) ? 'bp-on' : ''}`}
                title={g.name}
                onClick={() => patchBg({ color: g.from, gradientTo: g.to, gradientAngle: g.angle }, `Gradient ${g.name}`)}
              >
                <span className="bp-bg-swatch" style={{ background: g.to ? `linear-gradient(135deg, ${g.from}, ${g.to})` : g.from }} />
                <span>{g.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="field-label">Gradient angle</span>
          <Seg
            value={String(bg.gradientAngle ?? 135)}
            onChange={(v) => patchBg({ gradientAngle: Number(v) }, 'Gradient angle')}
            options={[
              { value: '90', label: '→' },
              { value: '135', label: '↘' },
              { value: '180', label: '↓' },
              { value: '225', label: '↙' },
            ]}
          />
        </div>
        <div className="field">
          <span className="field-label">Blur glows — soft colour blooms</span>
          <div className="bp-bg-presets">
            {GLOWS.map((g) => (
              <button
                key={g.name}
                type="button"
                className={`bp-bg-preset ${(bg.orbs?.length ?? 0) === g.orbs.length ? 'bp-on' : ''}`}
                onClick={() => patchBg({ orbs: g.orbs }, `Blur glows ${g.name}`)}
              >
                <span>{g.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="field-label">Effects</span>
          <div className="bp-bg-toggles">
            {bgToggle('Blueprint art', !!bg.blueprint, () => patchBg({ blueprint: !bg.blueprint }, 'Blueprint art'))}
            {bgToggle('Graph grid', !!bg.grid, () => patchBg({ grid: !bg.grid }, 'Graph grid'))}
            {bgToggle('Vignette', !!bg.vignette, () => patchBg({ vignette: !bg.vignette }, 'Vignette'))}
          </div>
        </div>
        <div className="field">
          <span className="field-label">Cover presets — one click</span>
          <div className="bp-bg-presets">
            {COVER_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                className="bp-bg-preset"
                onClick={() => patchBg(p.patch, `Cover preset ${p.name}`)}
              >
                <span
                  className="bp-bg-swatch"
                  style={{
                    background: p.patch.gradientTo
                      ? `linear-gradient(135deg, ${p.patch.color}, ${p.patch.gradientTo})`
                      : (p.patch.color ?? '#FFFFFF'),
                  }}
                />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        </div>
        <input
          ref={bgRef}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f) {
              const src = await normalizeUpload(f, 2400)
              patchBg({ imageSrc: src }, 'Page background image')
            }
            e.target.value = ''
          }}
        />
        <button className="btn tiny wide" onClick={() => bgRef.current?.click()}>
          {bg.imageSrc ? 'Choose a different background image…' : 'Upload background image…'}
        </button>
        {bg.imageSrc && (
          <>
            <img className="bg-thumb" src={bg.imageSrc} alt="" />
            <div className="row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <button className="btn tiny" onClick={() => patchBg({ imageFit: 'cover' }, 'Background fill')}>
                Fill
              </button>
              <button className="btn tiny" onClick={() => patchBg({ imageFit: 'contain' }, 'Background fit')}>
                Fit
              </button>
              <button className="btn tiny danger" onClick={() => patchBg({ imageSrc: '' }, 'Remove background image')}>
                Remove
              </button>
            </div>
          </>
        )}
      </Section>

      <Section title="Paragraph styles — insert text">
        <p className="hint" style={{ marginTop: 0 }}>
          Click a style to insert a text box in that exact token. Select any text element to re-style it in place.
        </p>
        <div className="bp-style-list">
          {PARAGRAPH_STYLES.map((st) => (
            <button key={st.id} className="bp-style-btn" title={`${st.label} · ${st.font} ${st.size}pt`} onClick={() => insertStyled(st)}>
              <span
                className="bp-style-preview"
                style={{
                  fontFamily: BP_FONT_STACK[st.font],
                  fontStyle: st.italic ? 'italic' : 'normal',
                  fontWeight: st.weight,
                  fontSize: Math.min(st.size, 17),
                  textTransform: st.uppercase ? 'uppercase' : undefined,
                }}
              >
                Ag
              </span>
              <span className="bp-style-name">{st.label}</span>
              <span className="bp-style-meta">
                {st.font === 'Montserrat' ? 'M' : 'G'} {st.size}
                {st.leading ? `/${st.leading}` : ''}
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Document" defaultOpen={false}>
        <Row cols={1}>
          <Field label="Title (shown on the cover)">
            <TextInput value={doc.title} onChange={(v) => patchDoc({ title: v }, 'Document title')} />
          </Field>
          <Field label="Company (used in the footer)">
            <TextInput value={doc.company} onChange={(v) => patchDoc({ company: v }, 'Company name')} />
          </Field>
        </Row>
        <p className="hint">
          {doc.pages.length} pages · wrap a word in *asterisks* in the title for a Gelasio italic accent on the cover.
        </p>
        <div className="quick-grid">
          <button className="btn tiny" onClick={loadStarter}>
            16-page starter
          </button>
          <button
            className="btn tiny"
            onClick={() => {
              if (confirm('Start a new blank blueprint? The current document will be replaced.')) resetDoc('blank')
            }}
          >
            New blank
          </button>
        </div>
      </Section>

      <Section title="Project" defaultOpen={false}>
        <div className="quick-grid">
          <button
            className="btn tiny"
            onClick={() => {
              downloadBlob(
                new Blob([JSON.stringify(project(), null, 2)], { type: 'application/json' }),
                `${safeFileName(doc.title)}.blueprint.json`,
              )
              toast('Blueprint saved as JSON', 'ok')
            }}
          >
            Save project
          </button>
          <button className="btn tiny" onClick={() => openRef.current?.click()}>
            Open project
          </button>
          <input
            ref={openRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              try {
                const parsed = JSON.parse(await f.text())
                if (parsed?.doc?.pages) loadProject(parsed.doc)
                else if (parsed?.deck) toast('That is a PPTX project — open it in PPTX Maker mode', 'warn')
                else toast('That file is not a blueprint project', 'warn')
              } catch {
                toast('Could not read that file', 'warn')
              }
              e.target.value = ''
            }}
          />
        </div>
        <p className="hint">Work autosaves in this browser (separately from your PPTX decks). Use Save project for a portable file.</p>
      </Section>
    </div>
  )
}
