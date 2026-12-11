import { useState } from 'react'
import { motion } from 'motion/react'
import { useI18n } from '../App'
import { activities, entities, phases, statusOf, type Claims, type Status } from '../data'
import type { Key } from '../i18n'

const order: Status[] = ['contested', 'unclaimed', 'noA', 'agreed']

export default function Reveal({ claims, next }: { claims: Claims; next: () => void }) {
  const { t, L, other } = useI18n()
  const [filter, setFilter] = useState<Status | 'all'>('all')
  const rows = activities.map((a) => ({ a, s: statusOf(a.id, claims) }))
  const count = (s: Status) => rows.filter((r) => r.s === s).length
  const done = entities.filter((e) => Object.keys(claims[e.id] ?? {}).length === activities.length).length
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

      <p className="submitted"><b>{done}/{entities.length}</b> {t('submitted')}</p>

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
          const claimed = entities.filter((e) => ['A', 'R'].includes(claims[e.id]?.[a.id] ?? ''))
          return (
            <motion.li key={a.id} className={`reveal-row row-${s}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.5), duration: 0.25 }}>
              <div className="reveal-title">
                <span className="tag">{L(phases.find((p) => p.id === a.phase)!.name)}</span>
                <b>{L(a.title)}</b>
                <small>{other(a.title)}</small>
              </div>
              <div className="chips">
                {claimed.length === 0 && <span className="muted small">{t('noClaims')}</span>}
                {claimed.map((e) => {
                  const role = claims[e.id][a.id]
                  return (
                    <span key={e.id} className={`chip chip-${role}`} style={{ ['--c' as string]: e.color }}>
                      <i className="letter">{role}</i>
                      {L(e.short)}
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
