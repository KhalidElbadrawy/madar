import { useState } from 'react'
import { motion } from 'motion/react'
import { NeedsSetup, useI18n, useProject } from '../App'
import { statusOf, type Status } from '../types'
import type { Key } from '../i18n'

const order: Status[] = ['contested', 'unclaimed', 'noA', 'agreed']

export default function Reveal({ next, toSetup }: { next: () => void; toSetup: () => void }) {
  const { t, L, other } = useI18n()
  const { project: p } = useProject()
  const [filter, setFilter] = useState<Status | 'all'>('all')
  if (!p.entities.length || !p.activities.length) return <NeedsSetup toSetup={toSetup} />

  const rows = p.activities.map((a) => ({ a, s: statusOf(p, a.id) }))
  const count = (s: Status) => rows.filter((r) => r.s === s).length
  const done = p.entities.filter((e) => Object.keys(p.claims[e.id] ?? {}).length === p.activities.length).length
  const shown = rows
    .filter((r) => filter === 'all' || r.s === filter)
    .sort((x, y) => order.indexOf(x.s) - order.indexOf(y.s))

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t('revealTitle')}</h1>
          <p className="muted">{t('revealHelp')}</p>
        </div>
        <button className="btn btn-primary" onClick={next}>{t('toRaci')}</button>
      </div>

      <p className="submitted"><b>{done}/{p.entities.length}</b> {t('submitted')}</p>

      <div className="tiles">
        {order.map((s) => (
          <button key={s} className={`tile tile-${s} ${filter === s ? 'on' : ''}`} onClick={() => setFilter(filter === s ? 'all' : s)} aria-pressed={filter === s}>
            <span className="tile-n">{count(s)}</span>
            <b>{t(`st_${s}` as Key)}</b>
            <span className="muted small">{t(`st_${s}_d` as Key)}</span>
          </button>
        ))}
      </div>

      <ul className="reveal-list">
        {shown.map(({ a, s }, i) => {
          const claimed = p.entities.filter((e) => ['A', 'R'].includes(p.claims[e.id]?.[a.id] ?? ''))
          const phase = p.phases.find((x) => x.id === a.phase)
          return (
            <motion.li key={a.id} className={`reveal-row row-${s}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.5), duration: 0.25 }}>
              <div className="reveal-title">
                <span className="tag">{phase ? L(phase.name) : ''}{a.decision && <i className="decision">{t('decision')}</i>}</span>
                <b>{L(a.title)}</b>
                {other(a.title) && <small>{other(a.title)}</small>}
              </div>
              <div className="chips">
                {claimed.length === 0 && <span className="muted small">{t('noClaims')}</span>}
                {claimed.map((e) => {
                  const role = p.claims[e.id][a.id]
                  return (
                    <span key={e.id} className={`chip chip-${role}`} style={{ ['--c' as string]: e.color }}>
                      <i className="letter">{role}</i>
                      {L(e.short) || L(e.name)}
                    </span>
                  )
                })}
              </div>
              <span className={`status status-${s}`}>{t(`st_${s}` as Key)}</span>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}
