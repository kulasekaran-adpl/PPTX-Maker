/* ------------------------------------------------------------------
 * Blueprint page templates — "New page from template".
 * Each builder returns a fully editable BpPage (minus id) built from
 * plain elements in points on the 612 × 792 pt Letter page.
 * ------------------------------------------------------------------ */

import type { BpEl, BpPage, BpPageBackground } from './types'
import { uid } from '../lib/util'
import { BP, COL_L, COL_R, CONTENT_W, CONTENT_X, FOOTER_Y } from './tokens'
import { IMG, L, R, SVGEL, TABLE, T } from './factories'
import { makeCallout, makeCapabilityTable, makeChip, makePictureBox, makePullQuote, makeStageBar } from './components'

export interface TemplateOpts {
  heading?: string
  caption?: string
  stageNumber?: number
  stageName?: string
  stageQuestion?: string
}

export interface BpTemplate {
  id: string
  name: string
  hint: string
  build: (opts?: TemplateOpts) => Omit<BpPage, 'id'>
}

const whiteBg = (): BpPageBackground => ({
  color: BP.white,
  imageSrc: '',
  imageFit: 'cover',
  overlay: null,
  overlayOpacity: 0.35,
})

const navyBg = (): BpPageBackground => ({ ...whiteBg(), color: BP.navy })

/** Footer furniture: left line + dynamic page number ({company} / {page}
 *  placeholders are substituted at render time, so reordering pages
 *  renumbers automatically). Omitted on cover and back cover. */
export function footerEls(): BpEl[] {
  return [
    T(CONTENT_X, FOOTER_Y + 4, 380, 10, '{company}  |  Blueprint for the Order-First Enterprise', 'footer', {
      name: 'Footer',
    }),
    T(498, FOOTER_Y - 4, 54, 28, '{page}', 'page-number', { name: 'Page number' }),
  ]
}

function headingBlock(eyebrow: string, title: string): BpEl[] {
  return [
    T(CONTENT_X, 60, CONTENT_W, 12, eyebrow, 'eyebrow', { name: 'Eyebrow' }),
    T(CONTENT_X, 80, CONTENT_W, 32, title, 'heading', { name: 'Heading' }),
    R(CONTENT_X, 118, 36, 3, BP.blueBright, { name: 'Heading rule' }),
  ]
}

function logoPlaceholder(x: number, y: number, ink: string): BpEl[] {
  return [
    R(x, y, 132, 36, null, { name: 'Logo placeholder', stroke: ink, strokeWidth: 1, dash: 'dash', fillOpacity: 0 }),
    T(x, y + 11, 132, 14, 'LOGO', 'footer', { name: 'Logo text', color: ink, align: 'center' }),
  ]
}

/* ------------------------------- cover ------------------------------- */

const cover: BpTemplate = {
  id: 'cover',
  name: 'Cover',
  hint: 'Full-bleed image, title, tagline, edition',
  build: () => ({
    templateId: 'cover',
    name: 'Cover',
    bg: navyBg(),
    elements: [
      R(0, 0, 612, 792, BP.navy, { name: 'Cover field' }),
      IMG(0, 0, 612, 792, '', { name: 'Cover background image', alt: 'Cover background' }),
      R(0, 0, 612, 792, BP.navy, { name: 'Cover overlay', fillOpacity: 0.38 }),
      R(438, -84, 272, 272, null, { name: 'Cover ring large', shape: 'ellipse', stroke: BP.blueBright, strokeWidth: 1.2, fillOpacity: 0, opacity: 0.55 }),
      R(486, -36, 176, 176, null, { name: 'Cover ring small', shape: 'ellipse', stroke: BP.yellow, strokeWidth: 1, fillOpacity: 0, opacity: 0.5 }),
      ...logoPlaceholder(60, 54, BP.white),
      T(60, 196, 492, 20, '2026 Edition', 'cover-edition', { name: 'Edition line', color: BP.yellow }),
      T(60, 228, 492, 168, 'Blueprint for the *Order-First* Enterprise', 'cover-title', {
        name: 'Cover title',
        color: BP.white,
        accentGelasio: true,
      }),
      R(60, 408, 54, 4, BP.yellow, { name: 'Accent rule' }),
      T(60, 432, 460, 54, 'Put order first — and let everything else follow.', 'cover-tagline', {
        name: 'Cover tagline',
        color: BP.white,
      }),
      T(60, 504, 440, 42, 'A practical blueprint for leaders who want fewer, clearer decisions — and the operating rhythm to hold them.', 'cover-subtitle', {
        name: 'Cover subtitle',
        color: BP.white,
      }),
      T(60, 700, 400, 16, 'Prepared for  ·  Client name', 'body', { name: 'Prepared for', color: BP.white, size: 9 }),
      T(60, 722, 400, 16, 'September 2026', 'body', { name: 'Date line', color: BP.white, size: 9 }),
      ...logoPlaceholder(420, 700, BP.white),
    ],
  }),
}

/* ------------------------------ contents ------------------------------ */

const contents: BpTemplate = {
  id: 'contents',
  name: 'Contents',
  hint: 'Numbered contents list',
  build: (opts) => {
    const items: [string, string][] = [
      ['Why disorder is expensive', 'The hidden cost of unclear ownership and drifting priorities'],
      ['Order first: the principles', 'Seven rules that keep decisions small, visible and reversible'],
      ['Stage 1 · Discover', 'See the current system as it really is'],
      ['Stage 2 · Design', 'Design the target operating model on one page'],
      ['Stage 3 · Deliver', 'Move from blueprint to backlog without losing the thread'],
      ['Stage 4 · Adopt', 'Make the new rhythm stick — governance, metrics, habits'],
    ]
    const els: BpEl[] = [
      ...headingBlock('Contents', opts?.heading ?? "What's *inside*"),
      L(116, 176, 0, 472, '#D8DEE4', { name: 'Contents spine' }),
      ...footerEls(),
    ]
    items.forEach(([title, desc], i) => {
      const y = 168 + i * 86
      els.push(
        T(CONTENT_X, y, 56, 36, String(i + 1).padStart(2, '0'), 'toc-number', { name: `TOC ${i + 1} number` }),
        T(128, y + 2, 424, 18, title, 'toc-title', { name: `TOC ${i + 1} title` }),
        T(128, y + 24, 424, 16, desc, 'toc-desc', { name: `TOC ${i + 1} description` }),
        L(128, y + 60, 424, 0, '#D8DEE4', { name: 'TOC rule' }),
      )
    })
    return { templateId: 'contents', name: 'Contents', bg: whiteBg(), elements: els }
  },
}

/* ---------------------------- two-column ---------------------------- */

const twoColumn: BpTemplate = {
  id: 'two-column',
  name: 'Two-column',
  hint: 'Heading, left + right text, callout',
  build: (opts) => ({
    templateId: 'two-column',
    name: 'Two-column',
    bg: whiteBg(),
    elements: [
      ...headingBlock('Overview', opts?.heading ?? 'A headline that makes the *point*'),
      T(COL_L.x, 150, COL_L.w, 18, 'Left column heading', 'subhead', { name: 'Left subhead' }),
      T(
        COL_L.x,
        176,
        COL_L.w,
        240,
        'Explain the point in a short paragraph. Two or three sentences is usually enough — the bullets below carry the specifics.\n\n- First supporting point\n- Second supporting point\n- Third supporting point',
        'body',
        { name: 'Left text', bullets: false },
      ),
      T(COL_R.x, 150, COL_R.w, 18, 'Right column heading', 'subhead', { name: 'Right subhead' }),
      T(
        COL_R.x,
        176,
        COL_R.w,
        240,
        'Give the reader the evidence, not adjectives. Name the owner, the date and the measure so the page can be acted on without a meeting.\n\n- Evidence one\n- Evidence two\n- Evidence three',
        'body',
        { name: 'Right text' },
      ),
      ...makePictureBox(COL_L.x, 432, COL_L.w, 104, { caption: 'Supporting visual — replace the picture' }),
      ...makePullQuote(COL_R.x, 432, COL_R.w, '“The page should be usable in the meeting, without anyone presenting it.”', '— Programme sponsor', 104),
      ...makeCallout(CONTENT_X, 560, CONTENT_W, 92, 'The takeaway', 'Close the page with the single sentence you want carried into the next conversation.'),
      ...footerEls(),
    ],
  }),
}

/* ------------------------------- stage ------------------------------- */

const stage: BpTemplate = {
  id: 'stage',
  name: 'Stage',
  hint: 'Stage number, question, narrative + table',
  build: (opts) => {
    const n = opts?.stageNumber ?? 1
    const name = opts?.stageName ?? 'Discover'
    const question = opts?.stageQuestion ?? 'What is really going wrong — and for whom?'
    return {
      templateId: 'stage',
      name: `Stage ${n} · ${name}`,
      bg: whiteBg(),
      elements: [
        T(396, 28, 180, 150, String(n), 'stage-number', { name: 'Stage ghost number', color: BP.blueBright, opacity: 0.1, size: 150, align: 'right' }),
        T(CONTENT_X, 52, 150, 84, String(n), 'stage-number', { name: 'Stage number' }),
        ...makeChip(204, 78, `Stage ${n}`, 'navy'),
        T(CONTENT_X, 148, CONTENT_W, 48, name, 'stage-name', { name: 'Stage name' }),
        T(CONTENT_X, 204, CONTENT_W, 18, `“${question}”`, 'stage-question', { name: 'Stage question' }),
        ...makeStageBar(CONTENT_X, 238, CONTENT_W, `${name} — the work of this stage`, BP.blueDark, 34),
        T(COL_L.x, 300, COL_L.w, 18, 'The narrative', 'subhead', { name: 'Narrative heading' }),
        T(
          COL_L.x,
          326,
          COL_L.w,
          260,
          'Describe what this stage surfaces and why it matters now. Keep the story concrete: who feels the problem, where it shows up, and what it costs when it is ignored.\n\n- What we will look at\n- Who we will involve\n- What “done” looks like',
          'body',
          { name: 'Narrative text' },
        ),
        T(COL_R.x, 300, COL_R.w, 18, 'Capabilities built', 'subhead', { name: 'Table heading' }),
        ...makeCapabilityTable(COL_R.x, 326, COL_R.w, 196, [
          ['Capability', 'Outcome'],
          ['Interviews', 'Heard problems, in users’ words'],
          ['Data review', 'Baseline metrics agreed'],
          ['Mapping', 'One-page picture of today'],
          ['Synthesis', 'Prioritised problem list'],
        ]),
        T(COL_R.x, 538, COL_R.w, 60, 'Exit criteria and the decision this stage feeds are stated here, in one or two lines.', 'body', {
          name: 'Exit criteria',
        }),
        ...footerEls(),
      ],
    }
  },
}

/* ------------------------------ diagram ------------------------------ */

const diagram: BpTemplate = {
  id: 'diagram',
  name: 'Diagram',
  hint: 'Canvas for shapes / vector art + caption',
  build: (opts) => ({
    templateId: 'diagram',
    name: 'Diagram',
    bg: whiteBg(),
    elements: [
      ...headingBlock('Diagram', opts?.heading ?? 'How the pieces *fit* together'),
      R(CONTENT_X, 150, CONTENT_W, 380, BP.calloutTint, { name: 'Diagram canvas', fillOpacity: 0.5, stroke: '#D8DEE4', strokeWidth: 0.75, dash: 'dash' }),
      SVGEL(CONTENT_X + 16, 190, CONTENT_W - 32, 300),
      T(CONTENT_X, 552, CONTENT_W, 28, opts?.caption ?? 'Figure 1 · Replace this diagram with your own shapes or paste vector art (Insert → SVG).', 'caption', {
        name: 'Caption',
        align: 'center',
      }),
      T(CONTENT_X, 600, CONTENT_W, 60, 'Use the space above for the visual narrative, then close with one sentence that tells the reader what to notice.', 'body', {
        name: 'Diagram note',
      }),
      ...footerEls(),
    ],
  }),
}

/* ------------------------------- table ------------------------------- */

const capabilityRows: string[][] = [
  ['Capability', 'What it covers', 'Owner', 'Outcome'],
  ['Discovery', 'Interviews, data review and mapping', 'Insight lead', 'Agreed problem statement'],
  ['Design', 'Target operating model and roadmap', 'Design lead', 'Funded blueprint'],
  ['Delivery', 'Build, migrate and integrate in sequence', 'Delivery lead', 'Capability live in production'],
  ['Adoption', 'Training, habits and operating rhythm', 'Change lead', 'Teams using it daily'],
  ['Governance', 'Decision rights, metrics and reviews', 'Sponsor', 'Order that holds over time'],
]

const tablePage: BpTemplate = {
  id: 'table',
  name: 'Table',
  hint: 'Heading + full-width capability table',
  build: (opts) => ({
    templateId: 'table',
    name: 'Table',
    bg: whiteBg(),
    elements: [
      ...headingBlock('Reference', opts?.heading ?? 'The capability *map*'),
      T(CONTENT_X, 140, CONTENT_W, 28, 'Every capability has one owner and one outcome. If a row has neither, it is a wish, not a plan.', 'body', {
        name: 'Intro',
      }),
      TABLE(CONTENT_X, 186, CONTENT_W, 252, capabilityRows, {
        name: 'Capability table',
        columns: [0.2, 0.38, 0.18, 0.24],
      }),
      T(CONTENT_X, 462, CONTENT_W, 48, 'Read the table down the Outcome column first: it is the shortest honest summary of the whole blueprint.', 'body', {
        name: 'Table note',
      }),
      ...footerEls(),
    ],
  }),
}

/* -------------------------------- faq -------------------------------- */

const faq: BpTemplate = {
  id: 'faq',
  name: 'FAQ grid',
  hint: 'Two-column questions and answers',
  build: (opts) => {
    const qa: [string, string][] = [
      ['Where do we start?', 'With one page. Map the current system honestly, then choose the first decision to make order-first.'],
      ['How long does it take?', 'Discovery is weeks, not months. The blueprint is designed to be agreed in one working session per stage.'],
      ['Who owns it?', 'One named owner per capability. The sponsor holds the outcome; the owner holds the detail.'],
      ['What does it cost?', 'Mostly attention. The expensive option is another year of disorder disguised as flexibility.'],
      ['How do we measure it?', 'Fewer open decisions, shorter hand-offs, and outcomes you can name in one sentence each.'],
      ['What if priorities change?', 'Order-first makes change cheaper: decisions are small, visible and reversible by design.'],
    ]
    const els: BpEl[] = [...headingBlock('Questions', opts?.heading ?? 'Asked *frequently*'), ...footerEls()]
    qa.forEach(([q, a], i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const x = col === 0 ? COL_L.x : COL_R.x
      const w = col === 0 ? COL_L.w : COL_R.w
      const y = 164 + row * 172
      els.push(
        R(x, y, 26, 26, BP.navy, { name: `FAQ ${i + 1} disc`, shape: 'ellipse' }),
        T(x, y + 5, 26, 17, String(i + 1), 'chip', { name: `FAQ ${i + 1} number`, color: BP.yellow, align: 'center' }),
        T(x + 38, y + 3, w - 38, 20, q, 'subhead', { name: `FAQ ${i + 1} question` }),
        T(x + 38, y + 36, w - 38, 84, a, 'body', { name: `FAQ ${i + 1} answer` }),
      )
    })
    return { templateId: 'faq', name: 'FAQ grid', bg: whiteBg(), elements: els }
  },
}

/* ----------------------------- back cover ----------------------------- */

const backCover: BpTemplate = {
  id: 'back-cover',
  name: 'Back cover',
  hint: 'Image, closing heading, CTA band',
  build: () => ({
    templateId: 'back-cover',
    name: 'Back cover',
    bg: navyBg(),
    elements: [
      R(0, 0, 612, 792, BP.navy, { name: 'Back cover field' }),
      IMG(0, 0, 612, 792, '', { name: 'Back cover image', alt: 'Back cover background' }),
      R(0, 0, 612, 792, BP.navy, { name: 'Back cover overlay', fillOpacity: 0.42 }),
      R(438, -84, 272, 272, null, { name: 'Back cover ring large', shape: 'ellipse', stroke: BP.blueBright, strokeWidth: 1.2, fillOpacity: 0, opacity: 0.55 }),
      R(486, -36, 176, 176, null, { name: 'Back cover ring small', shape: 'ellipse', stroke: BP.yellow, strokeWidth: 1, fillOpacity: 0, opacity: 0.5 }),
      ...logoPlaceholder(60, 54, BP.white),
      T(60, 220, 492, 120, 'Start with *order*.', 'cover-title', { name: 'Back cover heading', color: BP.white, accentGelasio: true, size: 44, leading: 48 }),
      T(
        60,
        356,
        440,
        84,
        'You do not need a bigger binder. You need fewer, clearer decisions — and a rhythm that holds them. This blueprint is the first step.',
        'cover-subtitle',
        { name: 'Back cover body', color: BP.white },
      ),
      ...makeStageBar(60, 480, 360, 'Book a discovery session', BP.blueBright, 42),
      T(60, 700, 400, 16, '{company}  ·  yourcompany.com', 'footer', { name: 'Back cover footer', color: BP.white }),
      ...logoPlaceholder(420, 692, BP.white),
    ],
  }),
}

/* -------------------------------- blank -------------------------------- */

const blank: BpTemplate = {
  id: 'blank',
  name: 'Blank',
  hint: 'Empty page — build from scratch',
  build: () => ({ templateId: 'blank', name: 'Blank page', bg: whiteBg(), elements: [] }),
}

export const BP_TEMPLATES: BpTemplate[] = [cover, contents, twoColumn, stage, diagram, tablePage, faq, backCover, blank]

export const templateById = (id: string): BpTemplate => BP_TEMPLATES.find((t) => t.id === id) ?? blank

export function buildTemplatePage(templateId: string, opts?: TemplateOpts): BpPage {
  const built = templateById(templateId).build(opts)
  return { ...built, id: uid('pg') }
}

/** The 16-page starter blueprint used on first run. */
export function buildStarterDoc(): { title: string; company: string; pages: BpPage[] } {
  const pages: BpPage[] = [
    buildTemplatePage('cover'),
    buildTemplatePage('contents'),
    buildTemplatePage('two-column', { heading: 'Why disorder is *expensive*' }),
    buildTemplatePage('stage', { stageNumber: 1, stageName: 'Discover', stageQuestion: 'What is really going wrong — and for whom?' }),
    buildTemplatePage('two-column', { heading: 'Order first: the *principles*' }),
    buildTemplatePage('diagram', { heading: 'The order-first *operating model*', caption: 'Figure 1 · Three moves, repeated until order is the default.' }),
    buildTemplatePage('stage', { stageNumber: 2, stageName: 'Design', stageQuestion: 'What would good look like on one page?' }),
    buildTemplatePage('table'),
    buildTemplatePage('two-column', { heading: 'Governance that *holds*' }),
    buildTemplatePage('stage', { stageNumber: 3, stageName: 'Deliver', stageQuestion: 'How do we land this without losing the thread?' }),
    buildTemplatePage('faq'),
    buildTemplatePage('stage', { stageNumber: 4, stageName: 'Adopt', stageQuestion: 'How does the new rhythm become the normal rhythm?' }),
    buildTemplatePage('two-column', { heading: 'What good looks like in *90 days*' }),
    buildTemplatePage('diagram', { heading: 'From blueprint to *backlog*', caption: 'Figure 2 · Sequence the work so every step funds the next.' }),
    buildTemplatePage('table', { heading: 'The investment *view*' }),
    buildTemplatePage('back-cover'),
  ]
  return { title: 'Blueprint for the Order-First Enterprise', company: '[COMPANY]', pages }
}
