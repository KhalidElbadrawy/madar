import { useState } from 'react'
import { DndContext, DragOverlay, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { useI18n } from '../App'
import { activities, entities, fullClaims, phases, type Claim as ClaimT, type Claims } from '../data'
import type { Key } from '../i18n'

type Activity = (typeof activities)[number]
const lanes: ClaimT[] = ['A', 'R', 'N']

function CardFace({ a, lifted }: { a: Activity; lifted?: boolean }) {
  const { L, other } = useI18n()
  const phase = phases.find((p) => p.id === a.phase)!
  return (
    <div className={`card ${lifted ? 'lifted' : ''}`}>
      <span className="tag">{L(phase.name)}</span>
      <b>{L(a.title)}</b>
      <small>{other(a.title)}</small>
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

function Deck({ items, onQuick }: { items: Activity[]; onQuick: (id: string, l: ClaimT) => void }) {
  const { t } = useI18n()
  const { setNodeRef, isOver } = useDroppable({ id: 'deck' })
  return (
    <section ref={setNodeRef} className={`deck ${isOver ? 'over' : ''}`}>
      <header><h3>{t('deck')} <span className="count">{items.length}</span></h3></header>
      <div className="deck-body">
        {items.map((a) => <DragCard key={a.id} a={a} onQuick={(l) => onQuick(a.id, l)} />)}
        {items.length === 0 && <div className="empty done">{t('deckEmpty')}</div>}
      </div>
    </section>
  )
}

export default function Claim({ claims, setClaims, next }: { claims: Claims; setClaims: (f: (c: Claims) => Claims) => void; next: () => void }) {
  const { t, L } = useI18n()
  const [entityId, setEntityId] = useState('ssc')
  const [dragId, setDragId] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))
  const mine = claims[entityId] ?? {}
  const entity = entities.find((e) => e.id === entityId)!

  const place = (activityId: string, lane: ClaimT | 'deck') =>
    setClaims((c) => {
      const next = { ...(c[entityId] ?? {}) }
      if (lane === 'deck') delete next[activityId]
      else next[activityId] = lane
      return { ...c, [entityId]: next }
    })

  const dragged = activities.find((a) => a.id === dragId)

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
        {entities.map((e) => {
          const n = Object.keys(claims[e.id] ?? {}).length
          return (
            <button key={e.id} className={`entity-tab ${e.id === entityId ? 'on' : ''}`} style={{ ['--c' as string]: e.color }} onClick={() => setEntityId(e.id)}>
              <i className="dot" />
              {L(e.name)}
              <span className={`mini ${n === activities.length ? 'full' : ''}`}>{n}/{activities.length}</span>
            </button>
          )
        })}
        <div className="spacer" />
        <button className="btn btn-quiet" onClick={() => setClaims((c) => ({ ...c, [entityId]: fullClaims(entityId) }))}>{t('loadSample')}</button>
        <button className="btn btn-quiet" onClick={() => setClaims((c) => ({ ...c, [entityId]: {} }))}>{t('clear')}</button>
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
          <Deck items={activities.filter((a) => !mine[a.id])} onQuick={place} />
          <div className="lanes">
            {lanes.map((l) => <Lane key={l} id={l} items={activities.filter((a) => mine[a.id] === l)} />)}
          </div>
        </div>
        <DragOverlay dropAnimation={{ duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' }}>
          {dragged ? <CardFace a={dragged} lifted /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
