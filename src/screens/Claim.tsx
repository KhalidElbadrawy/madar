import { useState } from 'react'
import { DndContext, DragOverlay, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { NeedsSetup, useI18n, useProject } from '../App'
import { sampleAnswers } from '../sample'
import type { Activity, Claim as ClaimT } from '../types'
import type { Key } from '../i18n'

const lanes: ClaimT[] = ['A', 'R', 'N']

function CardFace({ a, lifted }: { a: Activity; lifted?: boolean }) {
  const { t, L, other } = useI18n()
  const { project } = useProject()
  const phase = project.phases.find((p) => p.id === a.phase)
  return (
    <div className={`card ${lifted ? 'lifted' : ''}`}>
      <span className="tag">{phase ? L(phase.name) : ''}{a.decision && <i className="decision">{t('decision')}</i>}</span>
      <b>{L(a.title) || ' '}</b>
      {other(a.title) && <small>{other(a.title)}</small>}
    </div>
  )
}

function DragCard({ a, onQuick }: { a: Activity; onQuick?: (l: ClaimT) => void }) {
  const { t } = useI18n()
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: a.id })
  return (
    <div ref={setNodeRef} className={`card-wrap ${isDragging ? 'ghost' : ''}`} {...listeners} {...attributes}>
      <CardFace a={a} />
      {onQuick && (
        <div className="quick">
          {lanes.map((l) => (
            <button key={l} className={`q q-${l}`} title={t(`lane_${l}` as Key)} aria-label={t(`lane_${l}` as Key)} onPointerDown={(e) => e.stopPropagation()} onClick={() => onQuick(l)}>
              {l === 'N' ? '×' : l}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Lane({ id, items }: { id: ClaimT; items: Activity[] }) {
  const { t } = useI18n()
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <section ref={setNodeRef} className={`lane lane-${id} ${isOver ? 'over' : ''}`}>
      <header>
        <h3>{t(`lane_${id}` as Key)} <span className="count">{items.length}</span></h3>
        <p>{t(`lane_${id}_hint` as Key)}</p>
      </header>
      <div className="lane-body">
        {items.map((a) => <DragCard key={a.id} a={a} />)}
        {items.length === 0 && <div className="empty">{t('dropHere')}</div>}
      </div>
    </section>
  )
}

function Deck({ items, total, filter, onQuick }: { items: Activity[]; total: number; filter: React.ReactNode; onQuick: (id: string, l: ClaimT) => void }) {
  const { t } = useI18n()
  const { setNodeRef, isOver } = useDroppable({ id: 'deck' })
  return (
    <section ref={setNodeRef} className={`deck ${isOver ? 'over' : ''}`}>
      <header>
        <h3>{t('deck')} <span className="count">{total}</span></h3>
        {filter}
      </header>
      <div className="deck-body">
        {items.map((a) => <DragCard key={a.id} a={a} onQuick={(l) => onQuick(a.id, l)} />)}
        {total === 0 && <div className="empty done">{t('deckEmpty')}</div>}
      </div>
    </section>
  )
}

export default function Claim({ next, toSetup }: { next: () => void; toSetup: () => void }) {
  const { t, L } = useI18n()
  const { project: p, update } = useProject()
  const firstOpen = p.entities.find((e) => Object.keys(p.claims[e.id] ?? {}).length < p.activities.length) ?? p.entities[0]
  const [entityId, setEntityId] = useState(firstOpen?.id ?? '')
  const [phase, setPhase] = useState('all')
  const [dragId, setDragId] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  const entity = p.entities.find((e) => e.id === entityId) ?? p.entities[0]
  if (!entity || !p.activities.length) return <NeedsSetup toSetup={toSetup} />
  const mine = p.claims[entity.id] ?? {}

  const setMine = (claims: Record<string, ClaimT>) =>
    update((x) => {
      const now = Date.now()
      const old = x.claimMeta[entity.id] ?? {}
      const meta = Object.fromEntries(Object.keys(claims).map((k) => [k, x.claims[entity.id]?.[k] === claims[k] ? old[k] ?? now : now]))
      return { ...x, claims: { ...x.claims, [entity.id]: claims }, claimMeta: { ...x.claimMeta, [entity.id]: meta } }
    })
  const place = (activityId: string, lane: ClaimT | 'deck') => {
    const nextClaims = { ...mine }
    if (lane === 'deck') delete nextClaims[activityId]
    else nextClaims[activityId] = lane
    setMine(nextClaims)
  }

  const unplaced = p.activities.filter((a) => !mine[a.id])
  const dragged = p.activities.find((a) => a.id === dragId)
  const sample = p.sample ? sampleAnswers(p, entity.id) : null

  return (
    <div className="page wide">
      <div className="page-head">
        <div>
          <h1>{t('claimTitle')}</h1>
          <p className="muted">{t('claimHelp')}</p>
        </div>
        <button className="btn btn-primary" onClick={next}>{t('toReveal')}</button>
      </div>

      <div className="entity-bar">
        <span className="muted small">{t('claimingFor')}</span>
        {p.entities.map((e) => {
          const n = Object.keys(p.claims[e.id] ?? {}).length
          return (
            <button key={e.id} className={`entity-tab ${e.id === entity.id ? 'on' : ''}`} style={{ ['--c' as string]: e.color }} onClick={() => setEntityId(e.id)}>
              <i className="dot" />
              {L(e.name) || t('entityName')}
              <span className={`mini ${n === p.activities.length ? 'full' : ''}`}>{n}/{p.activities.length}</span>
            </button>
          )
        })}
        <div className="spacer" />
        {sample && <button className="btn btn-quiet" onClick={() => setMine(sample)}>{t('loadSample')}</button>}
        <button className="btn btn-quiet" onClick={() => setMine({})}>{t('clear')}</button>
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={(e) => setDragId(String(e.active.id))}
        onDragCancel={() => setDragId(null)}
        onDragEnd={(e) => {
          setDragId(null)
          if (e.over) place(String(e.active.id), e.over.id as ClaimT | 'deck')
        }}
      >
        <div className="board" style={{ ['--c' as string]: entity.color }}>
          <Deck
            total={unplaced.length}
            items={unplaced.filter((a) => phase === 'all' || a.phase === phase)}
            onQuick={place}
            filter={p.phases.length > 1 && (
              <div className="phase-filter">
                <button className={phase === 'all' ? 'on' : ''} onClick={() => setPhase('all')}>{t('allPhases')}</button>
                {p.phases.map((ph) => (
                  <button key={ph.id} className={phase === ph.id ? 'on' : ''} onClick={() => setPhase(ph.id)}>
                    {L(ph.name)} <span className="mini">{unplaced.filter((a) => a.phase === ph.id).length}</span>
                  </button>
                ))}
              </div>
            )}
          />
          <div className="lanes">
            {lanes.map((l) => <Lane key={l} id={l} items={p.activities.filter((a) => mine[a.id] === l)} />)}
          </div>
        </div>
        <DragOverlay dropAnimation={{ duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' }}>
          {dragged ? <CardFace a={dragged} lifted /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
