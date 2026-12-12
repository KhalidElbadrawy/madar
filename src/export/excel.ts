import type { Lang, Project } from '../types'
import { buildReport, colors, download, roleStyle } from './report'

const argb = (hex: string) => `FF${hex}`

export async function exportExcel(p: Project, lang: Lang) {
  const ExcelJS = (await import('exceljs/dist/exceljs.min.js')).default
  const r = buildReport(p, lang)
  const wb = new ExcelJS.Workbook()
  wb.created = new Date()
  const font = { name: 'Arial', size: 10 }
  const thin = { style: 'thin' as const, color: { argb: argb(colors.line) } }
  const border = { top: thin, bottom: thin, left: thin, right: thin }
  const sheet = (name: string, widths: number[], freezeCols = 0) => {
    const ws = wb.addWorksheet(name.slice(0, 31), { views: [{ rightToLeft: r.rtl, state: 'frozen', xSplit: freezeCols, ySplit: 1 }] })
    ws.columns = widths.map((width) => ({ width }))
    return ws
  }
  const header = (ws: ReturnType<typeof sheet>, cells: string[]) => {
    const row = ws.addRow(cells)
    row.height = 24
    row.eachCell((c) => {
      c.font = { ...font, bold: true, color: { argb: argb(colors.white) } }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(colors.dark) } }
      c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      c.border = border
    })
    row.getCell(1).alignment = { vertical: 'middle', wrapText: true }
  }
  const body = (ws: ReturnType<typeof sheet>, cells: (string | number)[]) => {
    const row = ws.addRow(cells)
    row.eachCell({ includeEmpty: true }, (c) => {
      c.font = font
      c.alignment = { vertical: 'top', wrapText: true }
      c.border = border
    })
    return row
  }

  // RACI
  const nE = r.entities.length
  const raci = sheet(r.t('step_raci'), [44, 38, ...r.entities.map(() => 16), 20], 1)
  header(raci, [r.t('activity'), r.t('x_other'), ...r.entities.map((e) => e.short), r.t('check')])
  for (const ph of r.phases) {
    const pr = raci.addRow([ph.name])
    raci.mergeCells(pr.number, 1, pr.number, nE + 3)
    pr.getCell(1).font = { ...font, bold: true, color: { argb: argb(colors.blue) } }
    pr.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(colors.phase) } }
    for (const a of ph.rows) {
      const row = body(raci, [a.decision ? `${a.title} (${r.t('decision')})` : a.title, a.alt, ...r.entities.map((e) => a.roles[e.id] ?? ''), a.statusLabel])
      row.getCell(1).font = { ...font, bold: true }
      r.entities.forEach((e, i) => {
        const role = a.roles[e.id]
        const c = row.getCell(3 + i)
        c.alignment = { vertical: 'middle', horizontal: 'center' }
        if (role) {
          c.font = { ...font, bold: true, size: 11, color: { argb: argb(roleStyle[role].color) } }
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(roleStyle[role].fill) } }
        }
      })
      const st = row.getCell(nE + 3)
      st.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      st.font = { ...font, bold: true, color: { argb: argb(a.status === 'agreed' ? colors.ok : a.status === 'noR' ? colors.warn : colors.bad) } }
      st.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(a.status === 'agreed' ? colors.okBg : a.status === 'noR' ? colors.warnBg : colors.badBg) } }
    }
  }
  raci.addRow([])
  raci.addRow([r.t('x_legend')]).getCell(1).font = { ...font, italic: true, color: { argb: argb(colors.muted) } }
  if (r.draft) raci.addRow([r.t('x_draft')]).getCell(1).font = { ...font, bold: true, color: { argb: argb(colors.bad) } }

  // Resolution record
  const log = sheet(r.t('x_log'), [40, 18, 40, 40, 50, 16, 22])
  header(log, [r.t('activity'), r.t('check'), r.t('x_claims'), r.t('x_decision'), r.t('x_reason'), r.t('x_status'), r.t('when')])
  for (const l of r.log) body(log, [l.title, l.claimStatus, l.claims, l.decision, l.note, l.statusLabel, l.when])

  // Trace: one row per cell of the matrix
  const tr = sheet(r.t('x_trace'), [40, 34, 20, 18, 22, 50])
  header(tr, [r.t('activity'), r.t('x_entity'), r.t('x_role'), r.t('source'), r.t('when'), r.t('traceNote')])
  for (const x of r.trace) body(tr, [x.activity, x.entity, x.role, x.source, x.when, x.note])
  tr.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 6 } }

  // Checks
  const ck = sheet(r.t('tab_checks'), [44, 80])
  header(ck, [r.t('activity') + ' / ' + r.t('x_entity'), r.t('check')])
  if (!r.checks.length) body(ck, [r.t('checksOk'), ''])
  for (const c of r.checks) body(ck, [c.subject, c.text])

  // Sign-off
  const so = sheet(r.t('tab_signoff'), [40, 30, 30, 22, 50])
  header(so, [r.t('x_entity'), r.t('x_status'), r.t('x_by'), r.t('when'), r.t('comment')])
  for (const s of r.signoff) body(so, [s.entity, s.status, s.by, s.when, s.comment])

  const buf = await wb.xlsx.writeBuffer()
  download(buf, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', `${r.fileBase} - RACI.xlsx`)
}
