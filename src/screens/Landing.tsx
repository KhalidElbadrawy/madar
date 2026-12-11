import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../App'
import { makeSample } from '../sample'
import { deleteProject, isPersistent, listProjects, parseProjectFile, saveProject } from '../store'
import { bi, blankProject, progressOf, stageOf, type Project } from '../types'
import type { Key } from '../i18n'

const floaters = [
  bi('Approve programme charter', 'اعتماد ميثاق البرنامج'),
  bi('Procure technology vendors', 'التعاقد مع موردي التقنية'),
  bi('Classify and protect data', 'تصنيف البيانات وحمايتها'),
  bi('Monitor service performance', 'مراقبة أداء الخدمات'),
  bi('Set data sharing standards', 'وضع معايير مشاركة البيانات'),
]

export default function Landing({ open }: { open: (p: Project) => void }) {
  const { t, L, other, date } = useI18n()
  const [projects, setProjects] = useState<Project[] | null>(null)
  const [persistent, setPersistent] = useState(true)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const refresh = () => listProjects().then(setProjects)
  useEffect(() => {
    refresh()
    isPersistent().then(setPersistent)
  }, [])

  const create = async (p: Project) => {
    await saveProject(p)
    open(p)
  }
  const openSample = () => {
    const existing = projects?.find((p) => p.sample)
    return existing ? open(existing) : create(makeSample())
  }
  const onFile = async (f: File | undefined) => {
    if (!f) return
    setError('')
    try {
      await create(parseProjectFile(await f.text()))
    } catch {
      setError(t('badFile'))
    }
    if (fileRef.current) fileRef.current.value = ''
  }
  const remove = async (p: Project) => {
    if (!confirm(t('confirmDelete'))) return
    await deleteProject(p.id)
    refresh()
  }

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>{t('heroTitle')}</h1>
          <p>{t('heroBody')}</p>
          <div className="hero-actions">
            <button className="btn btn-white" onClick={() => create(blankProject())}>{t('newProject')}</button>
            <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>{t('openFile')}</button>
            <button className="btn btn-ghost" onClick={openSample}>{t('trySample')}</button>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
          {error && <p className="hero-error" role="alert">{error}</p>}
        </div>
        <div className="hero-art" aria-hidden="true">
          {floaters.map((f, i) => (
            <div key={f.en} className={`float-card f${i}`}>
              <b>{L(f)}</b>
              <small>{other(f)}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="page">
        <h2>{t('yourProjects')}</h2>
        {projects && projects.length === 0 && <div className="blank"><p>{t('noProjects')}</p></div>}
        <div className="projects">
          {projects?.map((p) => {
            const stage = stageOf(p)
            return (
              <article key={p.id} className="project">
                <button className="project-main" onClick={() => open(p)}>
                  <span className={`stage stage-${stage}`}>{t(`stage_${stage}` as Key)}</span>
                  <b>{L(p.name) || t('untitled')}</b>
                  <span className="muted">{L(p.client) || ' '}</span>
                  <span className="bar"><i style={{ inlineSize: `${progressOf(p)}%` }} /></span>
                  <span className="muted small">{t('lastEdited')}: {date(p.updatedAt)}</span>
                </button>
                <button className="project-del" onClick={() => remove(p)} aria-label={`${t('delete')}: ${L(p.name) || t('untitled')}`} title={t('delete')}>×</button>
              </article>
            )
          })}
        </div>
        <p className="privacy">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1 2 3.5V8c0 3.4 2.5 6 6 7 3.5-1 6-3.6 6-7V3.5L8 1Z" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
          {t('privacy')}
        </p>
        {!persistent && <p className="warn">{t('notPersistent')}</p>}
      </section>
    </>
  )
}
