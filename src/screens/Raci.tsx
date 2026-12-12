import { Fragment, useState } from 'react'
import { NeedsSetup, useI18n, useProject } from '../App'
import { finalRoles, finalStatus, type Role } from '../types'
import type { Key } from '../i18n'

const roles: Role[] = ['R', 'A', 'C', 'I']

export default function Raci({ toSetup }: { toSetup: () => void }) {
  const { t, L, other, date } = useI18n()
  const { project: p } = useProject()
  const [sel, setSel] = useState<{ a: string; e: string } | null>(null)
  if (!p.entities.length || !p.activities.length) return <NeedsSetup toSetup={toSetup} />

  const cell = (a: string, e: string): { role: Role; from: 'claim' | 'resolved' } | null => {
    const role = finalRoles(p, a)[e]
    return role ? { role, from: p.resolved[a]?.[e] ? 'resolved' : 'claim' } : null
  }
  const noR = (a: string) => !Object.values(finalRoles(p, a)).includes('R')

  const flagged = p.activities.filter((a) => finalStatus(p, a.id) !== 'agreed').length
  const selAct = sel && p.activities.find((a) => a.id === sel.a)
  const selEnt = sel && p.entities.find((e) => e.id === sel.e)
  const selCell = sel && cell(sel.a, sel.e)
  const selContested = !!sel && selCell?.role === 'A' && finalStatus(p, sel.a) === 'contested'
  const selWhen = sel && (selCell?.from === 'claim' ? p.claimMeta[sel.e]?.[sel.a] : p.done[sel.a])
  const selNote = sel && p.notes[sel.a]?.trim()

  return (
    <div className="page wide">
      <div className="page-head">
        <div>
          <h1>{t('raciTitle')}</h1>
          <p className="muted">{t('raciHelp')}</p>
        </div>
        <button className="btn btn-primary" disabled title={t('exportSoon')}>{t('export')}</button>
      </div>

      <div className="raci-meta">
        <div className="legend">
          {roles.map((r) => (
            <span key={r}><i className={`rc rc-${r}`}>{r}</i>{t(`legend_${r}` as Key)}</span>
          ))}
        </div>
        {flagged > 0 && <span className="status status-contested">{flagged} {t('rowsFlagged')}</span>}
      </div>

      <div className="raci-layout">
        <div className="table-wrap">
          <table className="raci">
            <thead>
              <tr>
                <th className="col-act">{t('activity')}</th>
                {p.entities.map((e) => (
                  <th key={e.id} style={{ ['--c' as string]: e.color }}><i className="dot" />{L(e.short) || L(e.name)}</th>
                ))}
                <th>{t('check')}</th>
              </tr>
            </thead>
            <tbody>
              {p.phases.map((ph) => {
                const acts = p.activities.filter((a) => a.phase === ph.id)
                if (!acts.length) return null
                return (
                  <Fragment key={ph.id}>
                    <tr className="phase-row"><th colSpan={p.entities.length + 2}>{L(ph.name)}</th></tr>
                    {acts.map((a) => {
                      const s = finalStatus(p, a.id)
                      return (
                        <tr key={a.id} className={s !== 'agreed' ? 'flag' : ''}>
                          <th className="col-act" scope="row">
                            <b>{L(a.title)}</b>{a.decision && <i className="decision">{t('decision')}</i>}
                            {other(a.title) && <small>{other(a.title)}</small>}
                          </th>
                          {p.entities.map((e) => {
                            const c = cell(a.id, e.id)
                            const on = sel?.a === a.id && sel?.e === e.id
                            return (
                              <td key={e.id}>
                                {c && (
                                  <button className={`rc rc-${c.role} ${on ? 'on' : ''} ${c.role === 'A' && s === 'contested' ? 'clash' : ''}`} onClick={() => setSel(on ? null : { a: a.id, e: e.id })} aria-label={`${L(a.title)}, ${L(e.name)}, ${t(`legend_${c.role}` as Key)}`}>
                                    {c.role}
                                  </button>
                                )}
                              </td>
                            )
                          })}
                          <td><span className={`status status-${s === 'agreed' && noR(a.id) ? 'noA' : s}`}>{s === 'agreed' ? (noR(a.id) ? t('st_noR') : t('ok')) : t(`st_${s}` as Key)}</span></td>
                        </tr>
                      )
                    })}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>

        <aside className="trace" aria-live="polite">
          <h3>{t('trace')}</h3>
          {!sel || !selCell || !selAct || !selEnt ? (
            <p className="muted">{t('traceEmpty')}</p>
          ) : (
            <>
              <p className="trace-head">
                <i className={`rc rc-${selCell.role}`}>{selCell.role}</i>
                <span><b>{L(selEnt.name)}</b><br />{L(selAct.title)}</span>
              </p>
              <p>{t(selCell.from === 'claim' ? 'traceClaim' : 'traceResolved')}</p>
              {selContested && <p className="warn">{t('traceContested')}</p>}
              <dl>
                <dt>{t('source')}</dt><dd>{t(selCell.from === 'claim' ? 'step_claim' : 'step_resolve')}</dd>
                {selWhen && (<><dt>{t('when')}</dt><dd>{date(selWhen, true)}</dd></>)}
                {selNote && (<><dt>{t('traceNote')}</dt><dd className="note-text">{selNote}</dd></>)}
              </dl>
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
