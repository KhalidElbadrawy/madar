import type { Lang, Project } from '../types'
import { buildModel } from './om'
import { colors } from './report'

const RIGHTS_PER_SLIDE = 6
const FORUMS_PER_SLIDE = 4
const CHECKS_PER_SLIDE = 9

export async function exportModelPptx(p: Project, lang: Lang) {
  const Pptx = (await import('pptxgenjs')).default
  const r = buildModel(p, lang)
  const rtl = r.rtl
  const t = r.t
  const pptx = new Pptx()
  pptx.layout = 'LAYOUT_WIDE' // 13.33 x 7.5 in
  pptx.rtlMode = rtl
  pptx.title = `${r.title} - ${t('m_title')}`
  const font = 'Arial'
  const W = 13.33
  const M = 0.5
  const start = rtl ? 'right' : 'left'
  /** Mirrors a horizontal position for right-to-left slides. */
  const mx = (x: number, w: number) => (rtl ? W - x - w : x)

  type Cell = { text: string; options: Record<string, unknown> }
  const c = (text: string, o: Record<string, unknown> = {}): Cell => ({ text, options: { fontFace: font, fontSize: 10, valign: 'top', align: start, color: colors.dark, rtlMode: rtl, ...o } })
  const head = (text: string, o: Record<string, unknown> = {}) => c(text, { bold: true, fontSize: 11, valign: 'middle', color: colors.white, fill: { color: colors.dark }, ...o })
  // PowerPoint tables do not mirror for right-to-left, so the column order is reversed for Arabic.
  const dir = <T,>(cells: T[]) => (rtl ? [...cells].reverse() : cells)
  const border = { type: 'solid', pt: 0.5, color: colors.line }
  const dash = (s: string) => s || '-'
  /** A numbered label. The mark keeps the number on the leading side in right-to-left text. */
  const num = (n: number, name: string) => `${rtl ? '\u200F' : ''}${n}. ${name}`

  const slide = (title: string, sub?: string) => {
    const s = pptx.addSlide()
    s.background = { color: colors.white }
    s.addShape('rect', { x: 0, y: 0, w: W, h: 0.12, fill: { color: colors.blue } })
    s.addText(title, { x: M, y: 0.35, w: W - 2 * M, h: 0.6, fontFace: font, fontSize: 24, bold: true, color: colors.blue, align: start, rtlMode: rtl })
    if (sub) s.addText(sub, { x: M, y: 0.9, w: W - 2 * M, h: 0.35, fontFace: font, fontSize: 12, color: colors.muted, align: start, rtlMode: rtl })
    s.addText(`${r.title}  |  ${r.date}${r.draft ? `  |  ${t('mx_draft')}` : ''}`, { x: M, y: 7.05, w: W - 2 * M, h: 0.3, fontFace: font, fontSize: 9, color: colors.muted, align: start, rtlMode: rtl })
    return s
  }
  type Slide = ReturnType<typeof slide>
  /** A titled box with a coloured top edge and a list of lines. */
  const box = (s: Slide, x: number, y: number, w: number, h: number, title: string, lines: { head: string; sub?: string }[], color = colors.cobalt, size = 10) => {
    const bx = mx(x, w)
    s.addShape('rect', { x: bx, y, w, h, fill: { color: 'F4F6FA' }, line: { color: colors.line, width: 0.75 } })
    s.addShape('rect', { x: bx, y, w, h: 0.07, fill: { color } })
    s.addText(title, { x: bx + 0.12, y: y + 0.12, w: w - 0.24, h: 0.3, fontFace: font, fontSize: 11, bold: true, color, align: start, rtlMode: rtl })
    const runs = lines.flatMap((l) => [
      ...(l.head ? [{ text: l.head, options: { bold: true, fontSize: size, color: colors.dark, breakLine: true } }] : []),
      ...(l.sub ? [{ text: l.sub, options: { fontSize: l.head ? size - 1 : size, color: colors.muted, breakLine: true } }] : []),
    ])
    if (runs.length) s.addText(runs as never, { x: bx + 0.12, y: y + 0.45, w: w - 0.24, h: h - 0.55, fontFace: font, valign: 'top', align: start, rtlMode: rtl, paraSpaceAfter: 3, fit: 'shrink' } as never)
  }
  const more = (n: number) => (n > 0 ? [{ head: t('mc_more').replace('{n}', String(n)) }] : [])

  // Title slide
  const ts = pptx.addSlide()
  ts.background = { color: colors.blue }
  ts.addText(r.title, { x: M + 0.3, y: 2.3, w: W - 2 * M - 0.6, h: 1.2, fontFace: font, fontSize: 40, bold: true, color: colors.white, align: start, rtlMode: rtl })
  ts.addText(t('m_title'), { x: M + 0.3, y: 3.5, w: W - 2 * M - 0.6, h: 0.6, fontFace: font, fontSize: 20, color: colors.lightBlue, align: start, rtlMode: rtl })
  ts.addText([r.client, r.date].filter(Boolean).join('  |  '), { x: M + 0.3, y: 4.3, w: W - 2 * M - 0.6, h: 0.4, fontFace: font, fontSize: 14, color: colors.white, align: start, rtlMode: rtl })

  // Canvas: the model on one slide
  const cv = slide(t('mt_canvas'), r.draft ? t('mx_draft') : t('m_canvasHelp'))
  const full = W - 2 * M
  const gap = 0.15
  const nE = Math.max(1, r.entities.length)
  const ew = (full - gap * (nE - 1)) / nE
  r.entities.forEach((e, i) => {
    box(cv, M + i * (ew + gap), 1.4, ew, 1.85, e.short, [...e.accountable.slice(0, 3).map((a) => ({ head: a })), ...more(e.accountable.length - 3)].map((l) => ({ head: '', sub: l.head })), e.color, nE > 6 ? 9 : 10)
  })
  const bw = (full - gap * 3) / 4
  const by = 3.4
  const bh = 3.5
  box(cv, M, by, bw, bh, t('mc_decisions'), [...r.decisions.slice(0, 5).map((d) => ({ head: d.title, sub: [d.decides || t('m_noAccountable'), d.where].filter(Boolean).join(' · ') })), ...more(r.decisions.length - 5)])
  box(cv, M + (bw + gap), by, bw, bh, t('mc_forums'), r.forums.slice(0, 5).map((f) => ({ head: f.name, sub: [f.cadence, f.chair && `${t('m_chair')}: ${f.chair}`].filter(Boolean).join(' · ') })), colors.purple)
  box(cv, M + 2 * (bw + gap), by, bw, bh, t('mc_escalation'), r.escalation.slice(0, 5).map((l) => ({ head: num(l.n, l.name), sub: [l.owner, l.days].filter(Boolean).join(' · ') })), colors.blue)
  box(cv, M + 3 * (bw + gap), by, bw, bh, r.checks.length ? `${t('mc_open')} (${r.checks.length})` : t('mc_interactions'),
    r.checks.length
      ? [...r.checks.slice(0, 4).map((x) => ({ head: x.subject, sub: x.text })), ...more(r.checks.length - 4)]
      : r.pairs.slice(0, 5).map((x) => ({ head: `${x.a} ↔ ${x.b}`, sub: t('m_shared').replace('{n}', String(x.n)) })),
    r.checks.length ? colors.bad : colors.ok)

  // Structure
  const st = slide(t('mt_structure'))
  st.addTable(
    [
      dir([head(t('x_entity')), head(t('mx_units')), head(t('mx_lines')), head(t('m_sitsOn')), head('A', { align: 'center' }), head('R', { align: 'center' })]),
      ...r.entities.map((e) =>
        dir([
          c(e.name, { bold: true, fontSize: 11 }),
          c(dash(e.units.map((u) => (u.roles.length ? `${u.name} (${u.roles.join(r.sep)})` : u.name)).join('\n'))),
          c(dash(e.lines.join('\n'))),
          c(dash(e.seats.join('\n'))),
          c(String(e.nA), { align: 'center', bold: true, fontSize: 12 }),
          c(String(e.nR), { align: 'center', bold: true, fontSize: 12 }),
        ]),
      ),
    ] as never,
    { x: M, y: 1.4, w: full, colW: dir([2.6, 3.4, 2.9, 2.23, 0.6, 0.6]), border } as never,
  )

  // Decision rights
  for (let i = 0; i < r.decisions.length; i += RIGHTS_PER_SLIDE) {
    const s = slide(`${t('mt_rights')}${i ? ` (${t('x_cont')})` : ''}`, t('m_rightsHelp'))
    s.addTable(
      [
        dir([head(t('mx_decision')), head(t('m_decides')), head(t('m_where')), head(t('m_performs')), head(t('legend_C')), head(t('legend_I')), head(t('m_ifStuck'))]),
        ...r.decisions.slice(i, i + RIGHTS_PER_SLIDE).map((d) =>
          dir([
            c(d.title, { bold: true, fontSize: 11 }),
            d.decides ? c(d.heldBy ? `${d.decides}\n${d.heldBy}` : d.decides, { bold: true, fill: { color: 'E4EAFF' }, color: colors.blue }) : c(t('m_noAccountable'), { bold: true, fill: { color: colors.warnBg }, color: colors.warn }),
            d.where ? c(d.where) : c(t('m_notPlaced'), { bold: true, fill: { color: colors.badBg }, color: colors.bad }),
            c(dash(d.performs)), c(dash(d.consulted)), c(dash(d.informed)), c(dash(d.stuck)),
          ]),
        ),
      ] as never,
      { x: M, y: 1.4, w: full, colW: dir([2.7, 1.7, 1.9, 1.6, 1.4, 1.4, 1.63]), border } as never,
    )
  }

  // Forums
  for (let i = 0; i < Math.max(1, r.forums.length); i += FORUMS_PER_SLIDE) {
    const s = slide(`${t('mc_forums')}${i ? ` (${t('x_cont')})` : ''}`)
    if (!r.forums.length) {
      s.addText(t('mf_noForums'), { x: M, y: 1.6, w: full, h: 0.5, fontFace: font, fontSize: 14, color: colors.bad, align: start, rtlMode: rtl })
      break
    }
    s.addTable(
      [
        dir([head(t('mx_forum')), head(t('m_purpose')), head(t('m_cadence')), head(t('m_chair')), head(t('m_members')), head(t('mt_decisions')), head(t('m_escalatesTo'))]),
        ...r.forums.slice(i, i + FORUMS_PER_SLIDE).map((f) =>
          dir([c(f.name, { bold: true, fontSize: 11 }), c(dash(f.purpose)), c(f.cadence), c(dash(f.chair), { bold: true }), c(dash(f.members)), c(dash(f.decisions.join('\n'))), c(dash(f.escalatesTo))]),
        ),
      ] as never,
      { x: M, y: 1.4, w: full, colW: dir([2.0, 2.7, 1.2, 1.2, 1.9, 2.1, 1.23]), border } as never,
    )
  }

  // Escalation: a staircase, one step per level
  const es = slide(t('mc_escalation'), t('m_escHelp'))
  const levels = r.escalation.slice(0, 6)
  if (!levels.length) es.addText(t('mf_e_none'), { x: M, y: 1.6, w: full, h: 0.5, fontFace: font, fontSize: 14, color: colors.bad, align: start, rtlMode: rtl })
  const sw = Math.min(3.2, (full - 0.2 * (levels.length - 1)) / Math.max(1, levels.length))
  const top = 1.6
  const bottom = r.routes.length ? 5.3 : 6.6
  const stepH = levels.length > 1 ? Math.min(0.75, (bottom - top - 1.5) / (levels.length - 1)) : 0
  levels.forEach((l, i) => {
    const x = mx(M + i * (sw + 0.2), sw)
    const y = bottom - 1.5 - i * stepH
    es.addShape('rect', { x, y, w: sw, h: bottom - y, fill: { color: i === levels.length - 1 ? colors.blue : 'E4EAFF' }, line: { color: colors.blue, width: 0.75 } })
    const fg = i === levels.length - 1 ? colors.white : colors.blue
    es.addText(
      [
        { text: num(l.n, l.name), options: { bold: true, fontSize: 14, color: fg, breakLine: true } },
        { text: dash(l.owner), options: { fontSize: 12, color: fg, breakLine: true } },
        { text: l.days, options: { fontSize: 11, color: fg } },
      ] as never,
      { x: x + 0.1, y: y + 0.1, w: sw - 0.2, h: 1.3, fontFace: font, valign: 'top', align: start, rtlMode: rtl, fit: 'shrink' } as never,
    )
  })
  if (r.routes.length) {
    es.addText(t('m_forumRoutes'), { x: M, y: 5.5, w: full, h: 0.3, fontFace: font, fontSize: 12, bold: true, color: colors.cobalt, align: start, rtlMode: rtl })
    es.addText(r.routes.map((x) => `${x.from} ${rtl ? '←' : '→'} ${x.to}`).join('     '), { x: M, y: 5.8, w: full, h: 0.9, fontFace: font, fontSize: 12, color: colors.dark, align: start, valign: 'top', rtlMode: rtl })
  }

  // Interactions: how many activities each pair of entities shares
  const it = slide(t('mt_interactions'), t('mx_intHelp'))
  const shade = (n: number) => (n <= 0 ? colors.white : ['E4EAFF', 'B9C8F7', '7F99EE', colors.cobalt][Math.min(3, Math.ceil((n / r.maxPair) * 4) - 1)])
  const cw = Math.min(1.5, (7.4 - 2.2) / nE)
  it.addTable(
    [
      dir([head(''), ...r.entities.map((e) => head(e.short, { align: 'center', fontSize: 9 }))]),
      ...r.entities.map((e, i) =>
        dir([
          c(e.short, { bold: true, valign: 'middle' }),
          ...r.grid[i].map((n) => (n < 0 ? c('', { fill: { color: colors.none } }) : c(n ? String(n) : '', { align: 'center', valign: 'middle', bold: true, fontSize: 13, fill: { color: shade(n) }, color: n / r.maxPair > 0.5 ? colors.white : colors.blue }))),
        ]),
      ),
    ] as never,
    { x: mx(M, 2.2 + cw * nE), y: 1.6, w: 2.2 + cw * nE, colW: dir([2.2, ...r.entities.map(() => cw)]), rowH: 0.55, border } as never,
  )
  const px = M + 2.2 + cw * nE + 0.4
  if (W - M - px > 2) box(it, px, 1.6, W - M - px, 4.6, t('m_strongest'), r.pairs.slice(0, 6).map((x) => ({ head: `${x.a} ↔ ${x.b}`, sub: t('m_shared').replace('{n}', String(x.n)) })))

  // Open points
  for (let i = 0; i < Math.max(1, r.checks.length); i += CHECKS_PER_SLIDE) {
    const s = slide(`${t('mc_open')}${i ? ` (${t('x_cont')})` : ''}`)
    if (!r.checks.length) {
      s.addText(t('m_checksOk'), { x: M, y: 1.6, w: full, h: 0.5, fontFace: font, fontSize: 14, bold: true, color: colors.ok, align: start, rtlMode: rtl })
      break
    }
    s.addTable(
      [
        dir([head(t('mx_subject')), head(t('mx_finding'))]),
        ...r.checks.slice(i, i + CHECKS_PER_SLIDE).map((x) =>
          dir([c(x.subject, { bold: true, fontSize: 11, valign: 'middle' }), c(x.text, { fontSize: 11, valign: 'middle', fill: { color: x.hard ? colors.badBg : colors.warnBg }, color: x.hard ? colors.bad : colors.warn })]),
        ),
      ] as never,
      { x: M, y: 1.4, w: full, colW: dir([4.3, 8.03]), rowH: 0.45, border } as never,
    )
  }

  await pptx.writeFile({ fileName: `${r.fileBase} - ${t('m_title')}.pptx` })
}
