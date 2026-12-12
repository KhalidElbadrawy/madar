export type Lang = 'en' | 'ar'
export type Bi = { en: string; ar: string }
export type Claim = 'A' | 'R' | 'N'
export type Role = 'R' | 'A' | 'C' | 'I'
/** A role set on the shared screen, or '-' to remove a claimed role. */
export type Mark = Role | '-'

export type RoleDef = { id: string; name: Bi }
export type Unit = { id: string; name: Bi; roles: RoleDef[] }
export type Entity = { id: string; name: Bi; short: Bi; color: string; units: Unit[] }
export type Line = { id: string; from: string; to: string; type: 'reporting' | 'governance' }
export type Phase = { id: string; name: Bi }
export type Activity = { id: string; phase: string; title: Bi; decision: boolean }

export type Project = {
  id: string
  name: Bi
  client: Bi
  sample?: boolean
  createdAt: number
  updatedAt: number
  entities: Entity[]
  lines: Line[]
  phases: Phase[]
  activities: Activity[]
  /** claims[entityId][activityId]: what the entity said in the private round. */
  claims: Record<string, Record<string, Claim>>
  /** claimMeta[entityId][activityId]: when the claim was placed (ms since epoch). */
  claimMeta: Record<string, Record<string, number>>
  /** resolved[activityId][entityId]: roles set on the shared screen. They override the claims. */
  resolved: Record<string, Record<string, Mark>>
  /** notes[activityId]: the reasoning recorded during resolution. */
  notes: Record<string, string>
  /** done[activityId]: when the room marked the activity as resolved. */
  done: Record<string, number>
  /** Discussion order for the items that need attention (activity ids). */
  order: string[]
  /** When the facilitator revealed the claims to the room. */
  revealedAt?: number
}

export type Status = 'agreed' | 'contested' | 'noA' | 'unclaimed'

export const palette = ['#00338D', '#1E49E2', '#7213EA', '#0A7CB5', '#C4157A', '#0B7A4B', '#8A5A00', '#4A5568']

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const bi = (en = '', ar = ''): Bi => ({ en, ar })

export function statusOf(p: Project, activityId: string): Status {
  let a = 0
  let r = 0
  for (const e of p.entities) {
    const c = p.claims[e.id]?.[activityId]
    if (c === 'A') a++
    if (c === 'R') r++
  }
  if (a > 1) return 'contested'
  if (a === 1) return 'agreed'
  return r > 0 ? 'noA' : 'unclaimed'
}

/** The roles as they stand now: claims, overridden by anything set during resolution. */
export function finalRoles(p: Project, activityId: string): Record<string, Role> {
  const out: Record<string, Role> = {}
  for (const e of p.entities) {
    const c = p.claims[e.id]?.[activityId]
    const r = p.resolved[activityId]?.[e.id] ?? (c === 'A' || c === 'R' ? c : '-')
    if (r !== '-') out[e.id] = r
  }
  return out
}

export function finalStatus(p: Project, activityId: string): Status {
  const rs = Object.values(finalRoles(p, activityId))
  const a = rs.filter((r) => r === 'A').length
  if (a > 1) return 'contested'
  if (a === 1) return 'agreed'
  return rs.length ? 'noA' : 'unclaimed'
}

const rank: Record<Status, number> = { contested: 0, unclaimed: 1, noA: 2, agreed: 3 }

/** Activities the room must discuss (anything the claims did not settle), in discussion order. */
export function issues(p: Project): Activity[] {
  const pos = (id: string) => {
    const i = p.order.indexOf(id)
    return i < 0 ? 1000 + rank[statusOf(p, id)] : i
  }
  return p.activities.filter((a) => statusOf(p, a.id) !== 'agreed').sort((x, y) => pos(x.id) - pos(y.id))
}

/** An issue is resolved once the room marked it done and it has exactly one Accountable. */
export const isResolved = (p: Project, activityId: string) => !!p.done[activityId] && finalStatus(p, activityId) === 'agreed'

export function progressOf(p: Project): number {
  const total = p.entities.length * p.activities.length
  if (!total) return 0
  let placed = 0
  for (const e of p.entities) placed += Object.keys(p.claims[e.id] ?? {}).length
  return Math.round((placed / total) * 100)
}

export function stageOf(p: Project): 'setup' | 'capture' | 'captured' | 'resolved' {
  const pr = progressOf(p)
  if (pr === 0) return 'setup'
  if (pr < 100) return 'capture'
  return issues(p).every((a) => isResolved(p, a.id)) ? 'resolved' : 'captured'
}

/** Keeps the project consistent after any edit: drops dangling lines and claims, reassigns orphaned activities. */
export function prune(p: Project): Project {
  const nodes = new Set<string>()
  for (const e of p.entities) {
    nodes.add(e.id)
    for (const u of e.units) {
      nodes.add(u.id)
      for (const r of u.roles) nodes.add(r.id)
    }
  }
  const phaseIds = new Set(p.phases.map((x) => x.id))
  const fallback = p.phases[0]?.id ?? ''
  const activities = p.activities.map((a) => (phaseIds.has(a.phase) ? a : { ...a, phase: fallback }))
  const actIds = new Set(activities.map((a) => a.id))
  const entIds = new Set(p.entities.map((e) => e.id))
  const filterMap = <T,>(m: Record<string, Record<string, T>>, outer: Set<string>, inner: Set<string>) => {
    const out: Record<string, Record<string, T>> = {}
    for (const k of Object.keys(m)) {
      if (!outer.has(k)) continue
      out[k] = {}
      for (const j of Object.keys(m[k])) if (inner.has(j)) out[k][j] = m[k][j]
    }
    return out
  }
  return {
    ...p,
    activities,
    lines: p.lines.filter((l) => nodes.has(l.from) && nodes.has(l.to)),
    claims: filterMap(p.claims, entIds, actIds),
    claimMeta: filterMap(p.claimMeta, entIds, actIds),
    resolved: filterMap(p.resolved ?? {}, actIds, entIds),
    notes: Object.fromEntries(Object.entries(p.notes ?? {}).filter(([k]) => actIds.has(k))),
    done: Object.fromEntries(Object.entries(p.done ?? {}).filter(([k]) => actIds.has(k))),
    order: (p.order ?? []).filter((k) => actIds.has(k)),
  }
}

export function blankProject(): Project {
  const now = Date.now()
  return {
    id: uid(),
    name: bi(),
    client: bi(),
    createdAt: now,
    updatedAt: now,
    entities: [],
    lines: [],
    phases: [
      { id: uid(), name: bi('Plan', 'التخطيط') },
      { id: uid(), name: bi('Deliver', 'التنفيذ') },
      { id: uid(), name: bi('Operate', 'التشغيل') },
    ],
    activities: [],
    claims: {},
    claimMeta: {},
    resolved: {},
    notes: {},
    done: {},
    order: [],
  }
}
