/* ------------------------------------------------------------------
 * Blueprint page templates — "New page from template".
 * Each builder returns a fully editable BpPage (minus id) built from
 * plain elements in points on the 612 × 792 pt Letter page.
 * ------------------------------------------------------------------ */

import type { BpEl, BpPage, BpPageBackground } from './types'
import { uid } from '../lib/util'
import { BP, COL_L, COL_R, CONTENT_W, CONTENT_X, FOOTER_Y } from './tokens'
import { IMG, L, R, SVGEL, TABLE, T } from './factories'
import {
  makeBlueprintArt,
  makeCallout,
  makeCapabilityTable,
  makeChartPanel,
  makeChip,
  makeFeatureRow,
  makeGraphPaper,
  makeOutcomeBlock,
  makePatternCards,
  makePictureBox,
  makePullQuote,
  makeSquareMosaic,
  makeStageBar,
  makeStageHeader,
  makeStatRowDark,
  makeWheel,
} from './components'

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
  gradientTo: null,
  gradientAngle: 135,
  orbs: [],
  blueprint: false,
  blueprintSeed: 7,
  grid: false,
  vignette: false,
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
    bg: { ...navyBg(), gradientTo: BP.blueDark, gradientAngle: 135, vignette: true, orbs: [ { x: 0, y: 0.12, r: 0.34, color: BP.blueBright, opacity: 0.45 }, { x: 1, y: 0.88, r: 0.3, color: BP.blueMid, opacity: 0.4 } ] },
    elements: [
      R(0, 0, 612, 792, BP.navy, { name: 'Cover field' }),
      IMG(0, 0, 612, 792, '', { name: 'Cover background image', alt: 'Cover background' }),
      R(0, 0, 612, 792, BP.navy, { name: 'Cover overlay', fillOpacity: 0.38 }),
      ...makeBlueprintArt(0, 0, 612, 792, true, { seed: 11 }),
      ...makeBlueprintArt(310, -140, 440, 440, true, { seed: 4, rotation: 8, opacity: 0.65 }),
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
        T(x, y, 26, 26, String(i + 1), 'chip', { name: `FAQ ${i + 1} number`, color: BP.yellow, align: 'center', valign: 'middle' }),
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
    bg: { ...navyBg(), gradientTo: BP.blueDark, gradientAngle: 135, vignette: true, orbs: [ { x: 0, y: 0.85, r: 0.32, color: BP.blueBright, opacity: 0.4 }, { x: 1, y: 0.1, r: 0.26, color: BP.orange, opacity: 0.3 } ] },
    elements: [
      R(0, 0, 612, 792, BP.navy, { name: 'Back cover field' }),
      IMG(0, 0, 612, 792, '', { name: 'Back cover image', alt: 'Back cover background' }),
      R(0, 0, 612, 792, BP.navy, { name: 'Back cover overlay', fillOpacity: 0.42 }),
      ...makeBlueprintArt(0, 0, 612, 792, true, { seed: 5 }),
      ...makeWheel(-170, 430, 410).map((e) => ({ ...e, opacity: 0.3 })),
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

/* ----------------------- premium vector templates ----------------------- */

/** Graph-paper header band with bordered heading (reference style). */
function graphHeader(title: string): BpEl[] {
  return [
    ...makeGraphPaper(CONTENT_X, 56, CONTENT_W, 78),
    T(CONTENT_X + 24, 82, CONTENT_W - 48, 28, title, 'heading', { name: 'Header title', size: 20 }),
  ]
}

/** Bordered intro strip used above tables and card groups. */
function introStrip(y: number, text: string, h = 38): BpEl[] {
  return [
    R(CONTENT_X, y, CONTENT_W, h, null, { name: 'Intro border', stroke: '#D8DEE4', strokeWidth: 1 }),
    T(CONTENT_X + 16, y + 7, CONTENT_W - 32, h - 10, text, 'body', { name: 'Intro text', size: 9.5, leading: 13 }),
  ]
}

/* ---------------------------- square mosaic ---------------------------- */

const mosaic: BpTemplate = {
  id: 'mosaic',
  name: 'Square mosaic',
  hint: 'Multi-square tile grid with two-column text',
  build: (opts) => ({
    templateId: 'mosaic',
    name: 'Square mosaic',
    bg: whiteBg(),
    elements: [
      ...graphHeader(opts?.heading ?? 'Everything, *connected*'),
      ...makeSquareMosaic(CONTENT_X, 154, CONTENT_W, 288),
      T(CONTENT_X, 450, CONTENT_W, 14, 'Figure 1 · Eight levers, one operating model — every square is a decision, not a department.', 'caption', { name: 'Figure caption' }),
      T(COL_L.x, 486, COL_L.w, 16, 'How to read it', 'subhead', { name: 'How to read heading' }),
      T(COL_L.x, 510, COL_L.w, 150, 'Start with the navy tile: the outcome everything else serves. Around it, the supporting levers — people, data, platform, security — each owned, each measured.\n\nThe squares are deliberately unequal. Bigger means more leverage, not more effort.', 'body', { name: 'How to read text' }),
      T(COL_R.x, 486, COL_R.w, 16, 'Start where it hurts', 'subhead', { name: 'Start heading' }),
      T(COL_R.x, 510, COL_R.w, 150, 'You do not adopt all eight at once. Pick the lever that is currently blocking the outcome, fix it, then move clockwise.\n\n- Name the owner\n- Agree the measure\n- Review monthly', 'body', { name: 'Start text' }),
      ...footerEls(),
    ],
  }),
}

/* ---------------------------- maturity chart ---------------------------- */

const chart: BpTemplate = {
  id: 'chart',
  name: 'Maturity chart',
  hint: 'Dark chart panel with root-cause columns',
  build: (opts) => ({
    templateId: 'chart',
    name: 'Maturity chart',
    bg: whiteBg(),
    elements: [
      ...headingBlock('Diagnosis', opts?.heading ?? 'The *value paradox*'),
      T(CONTENT_X, 136, CONTENT_W, 48, 'Tools are not the constraint. Organisations that buy capability without changing how work flows get a brief spike — then a plateau. The chart below shows the two paths we see in every programme.', 'body', { name: 'Intro text', size: 9.5, leading: 13.5 }),
      ...makeChartPanel(CONTENT_X, 196, CONTENT_W, 268),
      T(CONTENT_X, 472, CONTENT_W, 14, 'Figure 2 · Orchestration maturity, not tool count, decides whether value compounds.', 'caption', { name: 'Figure caption' }),
      R(COL_L.x, 508, COL_L.w, 5, BP.blueDark, { name: 'Root cause one rule' }),
      T(COL_L.x, 522, COL_L.w, 16, 'Root cause one — No shared context', 'subhead', { name: 'Root cause one heading', size: 10.5 }),
      T(COL_L.x, 542, COL_L.w, 110, 'Teams build on different facts. Without a trusted, shared view of the work, every new tool adds its own version of the truth — and meetings multiply to reconcile them.', 'body', { name: 'Root cause one text' }),
      R(COL_R.x, 508, COL_R.w, 5, BP.orange, { name: 'Root cause two rule' }),
      T(COL_R.x, 522, COL_R.w, 16, 'Root cause two — No operating rhythm', 'subhead', { name: 'Root cause two heading', size: 10.5 }),
      T(COL_R.x, 542, COL_R.w, 110, 'Decisions drift because nothing forces them. There is no weekly heartbeat that asks: what changed, what is blocked, what do we stop? See the stage pages that follow.', 'body', { name: 'Root cause two text' }),
      ...footerEls(),
    ],
  }),
}

/* ------------------------------ stage wheel ------------------------------ */

const wheel: BpTemplate = {
  id: 'wheel',
  name: 'Stage wheel',
  hint: 'Dark blueprint page with circular stage wheel',
  build: (opts) => ({
    templateId: 'wheel',
    name: 'Stage wheel',
    bg: { ...navyBg(), gradientTo: BP.blueDark, gradientAngle: 135, blueprint: true, blueprintSeed: 23, vignette: true, orbs: [ { x: 0, y: 0.5, r: 0.3, color: BP.blueBright, opacity: 0.35 }, { x: 1, y: 0.14, r: 0.26, color: BP.orange, opacity: 0.28 } ] },
    elements: [
      ...makeBlueprintArt(0, 0, 612, 792, true, { seed: 23 }),
      R(CONTENT_X, 56, CONTENT_W, 78, null, { name: 'Wheel header border', stroke: 'rgba(255,255,255,0.35)', strokeWidth: 1 }),
      T(CONTENT_X + 24, 82, CONTENT_W - 48, 28, opts?.heading ?? 'One journey, *four stages*', 'heading', { name: 'Wheel heading', color: BP.white, size: 20 }),
      ...['Discover', 'Design', 'Deliver', 'Adopt'].flatMap((s, i) => {
        const fills = [BP.blueMid, BP.blueBright, BP.orange, BP.blueDark]
        const cx = CONTENT_X + i * (117 + 8)
        return [
          R(cx, 150, 117, 26, fills[i], { name: `Stage chip ${s}` }),
          T(cx, 150, 117, 26, s, 'chip', { name: 'Stage chip label', size: 9, valign: 'middle' }),
        ]
      }),
      ...makeWheel(116, 192, 380),
      R(CONTENT_X, 592, 296, 76, BP.blueDark, { name: 'Foundation note card' }),
      T(CONTENT_X + 16, 604, 264, 14, 'Built on foundation', 'subhead', { name: 'Foundation note title', color: BP.yellow, size: 10 }),
      T(CONTENT_X + 16, 622, 264, 40, 'Governance, architecture, security and data readiness run underneath every stage — invisible when they work.', 'small', { name: 'Foundation note text', color: BP.white, size: 8.5, leading: 12 }),
      T(372, 600, 180, 60, 'The wheel turns until the new way is simply the way work gets done.', 'pull-quote', { name: 'Wheel quote', color: BP.white, size: 13, leading: 17 }),
    ],
  }),
}

/* ----------------------------- stage opener ----------------------------- */

const stageOpener: BpTemplate = {
  id: 'stage-opener',
  name: 'Stage opener',
  hint: 'Ruled stage header, narrative + capability table',
  build: (opts) => {
    const n = opts?.stageNumber ?? 1
    const name = opts?.stageName ?? 'Discover'
    const question = opts?.stageQuestion ?? 'What is really going wrong — and for whom?'
    return {
      templateId: 'stage-opener',
      name: `Stage ${n} · ${name}`,
      bg: whiteBg(),
      elements: [
        ...makeStageHeader(CONTENT_X, 56, CONTENT_W, n, name, question),
        T(COL_L.x, 228, COL_L.w, 16, 'The narrative', 'subhead', { name: 'Narrative heading' }),
        T(COL_L.x, 252, COL_L.w, 280, 'Describe what this stage surfaces and why it matters now. Keep the story concrete: who feels the problem, where it shows up, and what it costs when it is ignored.\n\n- What we will look at\n- Who we will involve\n- What “done” looks like', 'body', { name: 'Narrative text' }),
        T(COL_R.x, 228, COL_R.w, 16, 'Capabilities built', 'subhead', { name: 'Table heading' }),
        ...makeCapabilityTable(COL_R.x, 252, COL_R.w, 280, [
          ['Capability', 'What it delivers'],
          [`${String(n).padStart(2, '0')}.1 · Baseline`, 'Current-state map and pain points'],
          [`${String(n).padStart(2, '0')}.2 · Stakeholders`, 'Owners named for every decision'],
          [`${String(n).padStart(2, '0')}.3 · Evidence`, 'Data behind the problem statement'],
          [`${String(n).padStart(2, '0')}.4 · Priorities`, 'Ranked list, funded top three'],
          [`${String(n).padStart(2, '0')}.5 · Success view`, 'Measures agreed before building'],
        ]),
        ...makePullQuote(CONTENT_X, 552, CONTENT_W, '“A stage is finished when the next stage can start without reconvening the room.”', '— Programme lead', 88),
        ...footerEls(),
      ],
    }
  },
}

/* --------------------------- across every stage --------------------------- */

const acrossStages: BpTemplate = {
  id: 'across-stages',
  name: 'Across every stage',
  hint: 'Two top cards, body columns and a CTA block',
  build: (opts) => ({
    templateId: 'across-stages',
    name: 'Across every stage',
    bg: whiteBg(),
    elements: [
      ...graphHeader(opts?.heading ?? 'What runs across *every stage*'),
      R(CONTENT_X, 150, COL_L.w, 132, BP.white, { name: 'Fluency card', stroke: '#D8DEE4', strokeWidth: 1 }),
      T(CONTENT_X + 18, 166, COL_L.w - 36, 16, 'AI fluency', 'subhead', { name: 'Fluency card title' }),
      T(CONTENT_X + 18, 188, COL_L.w - 36, 80, 'Everyone who touches the work can explain what the system does, what it must not do, and how to check its output.', 'body', { name: 'Fluency card text' }),
      R(COL_R.x, 150, COL_R.w, 132, BP.navy, { name: 'Foundation card' }),
      T(COL_R.x + 18, 166, COL_R.w - 36, 16, 'Foundation', 'subhead', { name: 'Foundation card title', color: BP.white }),
      T(COL_R.x + 18, 188, COL_R.w - 36, 80, 'Governance, architecture, security and data readiness — the quiet layer that makes the visible work safe to scale.', 'body', { name: 'Foundation card text', color: BP.white }),
      T(COL_L.x, 304, COL_L.w, 16, 'People first', 'subhead', { name: 'People heading' }),
      T(COL_L.x, 328, COL_L.w, 170, '**Skills before tools.** Short, practical sessions tied to real tasks — not awareness theatre.\n\n**Confidence to challenge.** People who can spot a wrong answer are worth more than people who merely receive one.', 'body', { name: 'People text' }),
      T(COL_R.x, 304, COL_R.w, 16, 'Guardrails that enable', 'subhead', { name: 'Guardrails heading' }),
      T(COL_R.x, 328, COL_R.w, 170, '**Clear ownership.** Every capability has a named owner and a measure.\n\n**Standards, lightly applied.** Enough governance to be safe; never so much that nothing ships.', 'body', { name: 'Guardrails text' }),
      ...makePullQuote(COL_L.x, 516, COL_L.w, '“Fluency is not a training day. It is a hundred small correct decisions.”', '— Programme lead', 82),
      R(COL_R.x, 516, COL_R.w, 82, BP.navy, { name: 'CTA block' }),
      T(COL_R.x + 18, 530, COL_R.w - 36, 14, 'Ready when the basics are', 'subhead', { name: 'CTA block title', color: BP.white, size: 11 }),
      R(COL_R.x + 18, 552, 132, 30, BP.yellow, { name: 'CTA button' }),
      T(COL_R.x + 18, 552, 132, 30, 'Start the conversation', 'chip', { name: 'CTA button label', color: BP.navy, size: 8.5, valign: 'middle' }),
      ...footerEls(),
    ],
  }),
}

/* -------------------------------- outcomes -------------------------------- */

const outcomes: BpTemplate = {
  id: 'outcomes',
  name: 'Outcomes',
  hint: 'Three outcome stories with stage chips',
  build: (opts) => ({
    templateId: 'outcomes',
    name: 'Outcomes',
    bg: whiteBg(),
    elements: [
      ...graphHeader(opts?.heading ?? 'Outcomes that *compound*'),
      ...makeOutcomeBlock(CONTENT_X, 152, CONTENT_W, {
        eyebrow: 'Retail · Order operations',
        title: 'From weekly chaos to a *daily* rhythm',
        chips: ['Discover', 'Design'],
        outcome: 'Order exceptions fell by two-thirds in one quarter, and the Monday meeting became a 20-minute confirmation instead of a reconstruction.',
        how: 'One owner per order flow, one shared board, one daily check-in at the same time.',
        why: 'The problem was never effort — it was visibility. Once the work was visible, the fixes were obvious.',
      }),
      ...makeOutcomeBlock(CONTENT_X, 330, CONTENT_W, {
        eyebrow: 'Healthcare · Claims processing',
        title: 'Claims cleared at *twice* the pace',
        chips: ['Design', 'Deliver'],
        card: true,
        outcome: 'Average claim cycle time halved, backlog cleared, and audit findings dropped to zero — with the same team.',
        how: 'A single intake, standard evidence packs, and automated checks before human review.',
        why: 'Removing handoffs beat adding headcount. The work stopped waiting in queues.',
      }),
      ...makeOutcomeBlock(CONTENT_X, 534, CONTENT_W, {
        eyebrow: 'Financial services · Compliance',
        title: 'Governance that *speeds up* delivery',
        chips: ['Deliver', 'Adopt'],
        outcome: 'Reviews that took three weeks now take three days, because the evidence is assembled as the work happens.',
        how: 'Guardrails embedded in the workflow, not bolted on after.',
        why: 'Compliance stopped being a gate at the end and became a property of every step.',
      }),
      ...footerEls(),
    ],
  }),
}

/* -------------------------- dark stats & lessons -------------------------- */

const darkStats: BpTemplate = {
  id: 'dark-stats',
  name: 'Dark stats & lessons',
  hint: 'Navy page — stat numerals, lesson cells, CTA',
  build: (opts) => {
    const lessons: [string, string][] = [
      ['Start with the decision', 'Name the outcome and its owner before touching any tool. Vague goals produce vague rollouts.'],
      ['Keep one source of truth', 'Shared context beats more dashboards. If facts disagree, work stops.'],
      ['Small batches, visible', 'Short cycles with a demo beat long plans with milestones nobody can see.'],
      ['Guardrails early', 'Design controls into the flow; retrofitting safety is slower and weaker.'],
      ['Measure what changed', 'Baseline first, then track the same numbers monthly. No baseline, no claim.'],
      ['Adoption is the product', 'Training tied to real tasks, in the flow of work, repeated until it sticks.'],
    ]
    const cells: BpEl[] = []
    lessons.forEach(([title, body], i) => {
      const cx = i % 2 === 0 ? COL_L.x : COL_R.x
      const cw = i % 2 === 0 ? COL_L.w : COL_R.w
      const cy = 300 + Math.floor(i / 2) * 96
      cells.push(
        L(cx, cy, cw, 0, 'rgba(255,255,255,0.3)', { name: `Lesson ${i + 1} rule` }),
        T(cx, cy + 10, cw, 12, `LESSON ${String(i + 1).padStart(2, '0')}`, 'caption', { name: `Lesson ${i + 1} label`, color: BP.yellow, bold: true, italic: false, weight: 700, size: 8, uppercase: true }),
        T(cx, cy + 26, cw, 16, title, 'subhead', { name: `Lesson ${i + 1} title`, color: BP.white, size: 11 }),
        T(cx, cy + 46, cw, 44, body, 'small', { name: `Lesson ${i + 1} text`, color: '#C9D6E4', size: 8.5, leading: 12 }),
      )
    })
    return {
      templateId: 'dark-stats',
      name: 'Dark stats & lessons',
      bg: { ...navyBg(), gradientTo: BP.blueDark, gradientAngle: 135, blueprint: true, blueprintSeed: 31, vignette: true, orbs: [ { x: 0, y: 0.1, r: 0.28, color: BP.blueBright, opacity: 0.35 }, { x: 1, y: 0.9, r: 0.28, color: BP.blueMid, opacity: 0.35 } ] },
      elements: [
        ...makeBlueprintArt(0, 0, 612, 792, true, { seed: 31 }),
        ...makeGraphPaper(CONTENT_X, 56, CONTENT_W, 70, true),
        T(CONTENT_X + 24, 78, CONTENT_W - 48, 26, opts?.heading ?? 'Lessons from the *field*', 'heading', { name: 'Header title', color: BP.white, size: 20 }),
        T(CONTENT_X, 142, CONTENT_W, 40, 'Patterns that repeat in every engagement — the short version, written for teams about to start.', 'body', { name: 'Intro text', color: BP.white, size: 10.5, leading: 15, weight: 600 }),
        ...makeStatRowDark(CONTENT_X, 198, CONTENT_W),
        ...cells,
        T(CONTENT_X, 604, 240, 16, 'Ready to start?', 'subhead', { name: 'CTA title', color: BP.white, size: 12 }),
        R(CONTENT_X, 628, 168, 34, BP.yellow, { name: 'CTA button' }),
        T(CONTENT_X, 628, 168, 34, 'Book a session', 'chip', { name: 'CTA button label', color: BP.navy, size: 9.5, valign: 'middle' }),
        T(COL_R.x, 604, COL_R.w, 58, '“Every lesson above was bought once. Learn from ours for free.”', 'pull-quote', { name: 'Closing quote', color: BP.white, size: 13, leading: 17 }),
      ],
    }
  },
}

/* ------------------------- readiness & patterns ------------------------- */

const readiness: BpTemplate = {
  id: 'readiness',
  name: 'Readiness & patterns',
  hint: 'Readiness table, pattern band and three cards',
  build: (opts) => ({
    templateId: 'readiness',
    name: 'Readiness & patterns',
    bg: whiteBg(),
    elements: [
      ...graphHeader(opts?.heading ?? 'Ready for *AI-first*?'),
      ...introStrip(150, 'Six dimensions, assessed honestly. Rate each from “not started” to “embedded” — the pattern that fits is usually obvious by the third row.', 38),
      TABLE(CONTENT_X, 202, CONTENT_W, 206, [
        ['#', 'Dimension', 'What we assess', 'Why it matters'],
        ['1', 'Strategy & outcomes', 'Named outcomes, owners, measures', 'Without an owner, nothing compounds'],
        ['2', 'Data readiness', 'Trusted, governed, shared data', 'Models amplify whatever data they meet'],
        ['3', 'Platform & integration', 'Connected tools, single sign-on', 'Silos quietly tax every workflow'],
        ['4', 'Security & governance', 'Controls embedded in the flow', 'Trust lost early is rarely regained'],
        ['5', 'People & skills', 'Fluency tied to real tasks', 'Adoption decides the returns'],
        ['6', 'Operating rhythm', 'Cadence, reviews, decision rights', 'Order decays without a heartbeat'],
      ], {
        name: 'Readiness table',
        columns: [0.05, 0.22, 0.36, 0.37],
        headerFill: BP.calloutTint,
        headerColor: BP.navy,
        fontSize: 8.5,
      }),
      R(CONTENT_X, 424, CONTENT_W, 32, BP.calloutTint, { name: 'Pattern band' }),
      T(CONTENT_X, 424, CONTENT_W, 32, 'THREE OPERATING PATTERNS THAT SCALE', 'eyebrow', { name: 'Pattern band label', color: BP.navy, align: 'center', valign: 'middle', size: 10 }),
      ...makePatternCards(CONTENT_X, 470, CONTENT_W, 186),
      ...footerEls(),
    ],
  }),
}

/* -------------------------------- partners -------------------------------- */

const partners: BpTemplate = {
  id: 'partners',
  name: 'Partnerships',
  hint: 'Oversized count, intro strip and partner tables',
  build: (opts) => ({
    templateId: 'partners',
    name: 'Partnerships',
    bg: whiteBg(),
    elements: [
      T(CONTENT_X, 56, 320, 84, '800+', 'stat-numeral', { name: 'Partner count', color: BP.blueMid, size: 76, align: 'left' }),
      T(CONTENT_X, 150, CONTENT_W, 34, opts?.heading ?? 'Technology partnerships. *Zero lock-in.*', 'heading', { name: 'Partners heading', size: 24 }),
      ...introStrip(196, 'We integrate with the platforms you already run — and keep you free to change them. Two columns: the partners we build on most, and what each is best for.', 40),
      TABLE(CONTENT_X, 252, COL_L.w, 196, [
        ['Partner', 'Best for'],
        ['Cloud A', 'Core infrastructure'],
        ['Data platform', 'Governed data products'],
        ['CRM suite', 'Customer workflows'],
        ['Identity', 'Access & audit'],
        ['Observability', 'Reliability signals'],
      ], { name: 'Partner table one', headerFill: BP.calloutTint, headerColor: BP.navy, columns: [0.42, 0.58], fontSize: 8.5 }),
      TABLE(COL_R.x, 252, COL_R.w, 196, [
        ['Partner', 'Best for'],
        ['Model provider', 'Reasoning & generation'],
        ['Automation', 'Workflow orchestration'],
        ['Security', 'Controls & compliance'],
        ['Analytics', 'Decision support'],
        ['Collaboration', 'Adoption & habits'],
      ], { name: 'Partner table two', headerFill: BP.calloutTint, headerColor: BP.navy, columns: [0.42, 0.58], fontSize: 8.5 }),
      ...makeFeatureRow(CONTENT_X, 472, CONTENT_W, 'No resale agenda', 'Recommendations follow fit, not margin. If your current stack is right, we say so.'),
      ...makeFeatureRow(CONTENT_X, 524, CONTENT_W, 'Portable by design', 'Data models and prompts documented so any partner can operate what we build.'),
      ...makeFeatureRow(CONTENT_X, 576, CONTENT_W, 'Exit-ready', 'Every engagement leaves you able to continue without us — that is the point.'),
      ...footerEls(),
    ],
  }),
}

/* ---------------------------- colour divider ---------------------------- */

/** Full-colour section divider for mid-document pages (e.g. page 8 of 16):
 *  gradient + blurred side glows + order-blueprint art, all from the page
 *  background layer — no elements needed, edit everything in Page settings. */
const colorDivider: BpTemplate = {
  id: 'color-divider',
  name: 'Color divider',
  hint: 'Full-colour page — gradient, blur glows, blueprint art',
  build: (opts) => ({
    templateId: 'color-divider',
    name: 'Color divider',
    bg: {
      color: BP.navy,
      imageSrc: '',
      imageFit: 'cover',
      overlay: null,
      overlayOpacity: 0.35,
      gradientTo: BP.blueDark,
      gradientAngle: 135,
      orbs: [
        { x: 0.0, y: 0.16, r: 0.36, color: BP.blueBright, opacity: 0.5 },
        { x: 1.0, y: 0.84, r: 0.32, color: BP.orange, opacity: 0.35 },
        { x: 0.86, y: 0.08, r: 0.18, color: BP.yellow, opacity: 0.28 },
      ],
      blueprint: true,
      blueprintSeed: 17,
      grid: false,
      vignette: true,
    },
    elements: [
      T(60, 298, 492, 14, 'SECTION', 'eyebrow', { name: 'Divider eyebrow', color: BP.yellow, align: 'center', size: 11, charSpacing: 4 }),
      T(60, 322, 492, 64, opts?.heading ?? 'A new *chapter*', 'heading', { name: 'Divider title', color: BP.white, align: 'center', size: 44 }),
      R(276, 398, 60, 4, BP.yellow, { name: 'Divider rule', gradientTo: BP.orange, gradientAngle: 90 }),
      T(116, 422, 380, 44, 'One framing sentence for the section that follows — short, confident, and impossible to misread.', 'body', { name: 'Divider text', color: '#C9D6E4', align: 'center', size: 11, leading: 16 }),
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

export const BP_TEMPLATES: BpTemplate[] = [
  cover,
  contents,
  mosaic,
  chart,
  twoColumn,
  wheel,
  colorDivider,
  stageOpener,
  acrossStages,
  outcomes,
  darkStats,
  readiness,
  partners,
  stage,
  diagram,
  tablePage,
  faq,
  backCover,
  blank,
]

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
    buildTemplatePage('mosaic', { heading: 'The operating model on *one page*' }),
    buildTemplatePage('chart', { heading: 'The *value paradox*' }),
    buildTemplatePage('two-column', { heading: 'How we *deliver*' }),
    buildTemplatePage('wheel', { heading: 'One journey, *four stages*' }),
    buildTemplatePage('stage-opener', { stageNumber: 1, stageName: 'Discover', stageQuestion: 'What is really going wrong — and for whom?' }),
    buildTemplatePage('stage-opener', { stageNumber: 2, stageName: 'Design', stageQuestion: 'What would good look like on one page?' }),
    buildTemplatePage('stage-opener', { stageNumber: 3, stageName: 'Deliver', stageQuestion: 'How do we land this without losing the thread?' }),
    buildTemplatePage('across-stages', { heading: 'What runs across *every stage*' }),
    buildTemplatePage('outcomes', { heading: 'Outcomes that *compound*' }),
    buildTemplatePage('dark-stats', { heading: 'Lessons from the *field*' }),
    buildTemplatePage('readiness', { heading: 'Ready for *AI-first*?' }),
    buildTemplatePage('partners'),
    buildTemplatePage('faq'),
    buildTemplatePage('back-cover'),
  ]
  return { title: 'Blueprint for the Order-First Enterprise', company: '[COMPANY]', pages }
}
