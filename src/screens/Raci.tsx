import { Fragment, useState } from 'react'
import { useI18n } from '../App'
import { activities, entities, phases, resolved, statusOf, type Claims, type Role } from '../data'
import type { Key } from '../i18n'

const roles: Role[] = ['R', 'A', 'C', 'I']

export default function Raci({ claims }: { claims: Claims }) {
  const { t, L, other } = useI18n()
  const [sel, setSel] = useState<{ a: string; e: string } | null>(null)

  const cell = (a: string, e: string): { role: Role; from: 'claim' | 'resolved' } | null => {
    const c = claims[e]?.[a]
    if (c === 'A' || c === 'R') return { role: c, from: 'claim' }
    const r = resolved[a]?.[e]
    return r ? { role: r, from: 'resolved' } : null
  }

  const flagged = activities.filter((a) => statusOf(a.id, claims) !== 'agreed').length
  const selAct = sel && activities.find((a) => a.id === sel.a)!
  const selEnt = sel && entities.find((e) => e.id === sel.e)!
  const selCell = sel && cell(sel.a, sel.e)
  const selContested = !!sel && selCell?.role === 'A' && statusOf(sel.a, claims) === 'contested'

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
                {entities.map((e) => (
                  <th key={e.id} style={{ ['--c' as string]: e.color }}><i className="dot" />{L(e.short)}</th>
                ))}
                <th>{t('check')}</th>
              </tr>
            </thead>
            <tbody>
              {phases.map((p) => (
                <Fragment key={p.id}>
                  <tr className="phase-row"><th colSpan={entities.length + 2}>{L(p.name)}</th></tr>
                  {activities.filter((a) => a.phase === p.id).map((a) => {
                    const s = statusOf(a.id, claims)
                    return (
                      <tr key={a.id} className={s !== 'agreed' ? 'flag' : ''}>
                        <th className="col-act" scope="row">
                          <b>{L(a.title)}</b>
                          <small>{other(a.title)}</small>
                        </th>
                        {entities.map((e) => {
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
                        <td><span className={`status status-${s}`}>{s === 'agreed' ? t('ok') : t(`st_${s}` as Key)}</span></td>
                      </tr>
                    )
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="trace" aria-live="polite">
          <h3>{t('trace')}</h3>
          {!sel || !selCell ? (
            <p className="muted">{t('traceEmpty')}</p>
          ) : (
            <>
              <p className="trace-head">
                <i className={`rc rc-${selCell.role}`}>{selCell.role}</i>
                <span><b>{L(selEnt!.name)}</b><br />{L(selAct!.title)}</span>
              </p>
              <p>{t(selCell.from === 'claim' ? 'traceClaim' : 'traceResolved')}</p>
              {selContested && <p className="warn">{t('traceContested')}</p>}
              <dl>
                <dt>{t('source')}</dt><dd>{t('session')}, {t(selCell.from === 'claim' ? 'step_claim' : 'step_reveal')}</dd>
                <dt>{t('enteredBy')}</dt><dd>{t(selCell.from === 'claim' ? 'delegate' : 'facilitator')}</dd>
                <dt>{t('when')}</dt><dd dir="ltr">2026-12-09 {selCell.from === 'claim' ? '10:14' : '10:52'}</dd>
              </dl>
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
