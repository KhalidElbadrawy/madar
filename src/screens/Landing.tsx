import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../App'
import { makeSample } from '../sample'
import { deleteProject, isPersistent, listProjects, parseProjectFile, saveProject } from '../store'
import { bi, blankProject, progressOf, stageOf, type Project } from '../types'
import type { Key } from '../i18n'

const floaters = [
  { role: 'A', title: bi('Approve programme charter', 'اعتماد ميثاق البرنامج'), who: bi('Ministry', 'الوزارة') },
  { role: 'R', title: bi('Procure technology vendors', 'التعاقد مع موردي التقنية'), who: bi('Shared Services', 'الخدمات المشتركة') },
  { role: 'C', title: bi('Classify and protect data', 'تصنيف البيانات وحمايتها'), who: bi('Data Authority', 'هيئة البيانات') },
]

export default function Landing({ open }: { open: (p: Project) => void }) {
  const { t, L, date } = useI18n()
  const words = t('heroTitle').split(' ')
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
          <span className="eyebrow"><i />Madar · مدار</span>
          <h1>
            {words.map((w, i) => (
              <span key={i} className={`w ${i === words.length - 1 ? 'hl' : ''}`} style={{ ['--i' as string]: i }}>{w}{i < words.length - 1 ? '\u00A0' : ''}</span>
            ))}
          </h1>
          <p>{t('heroBody')}</p>
          <div className="hero-actions">
            <button className="btn btn-white" onClick={() => create(blankProject())}>{t('newProject')}</button>
            <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>{t('openFile')}</button>
            <button className="btn btn-ghost" onClick={openSample}>{t('trySample')}</button>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
          {error && <p className="hero-error" role="alert">{error}</p>}
          <ol className="flow" aria-hidden="true">
            {(['claim', 'reveal', 'resolve', 'raci', 'model'] as const).map((k, i) => (
              <li key={k} style={{ ['--i' as string]: i }}><b>{i + 1}</b>{t(`step_${k}` as Key)}</li>
            ))}
          </ol>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit-sys">
            <span className="ring" style={{ ['--d' as string]: '190px', ['--t' as string]: '16s' }}><b style={{ ['--a' as string]: '40deg', ['--c' as string]: '#00B8F5' }} /></span>
            <span className="ring rev" style={{ ['--d' as string]: '300px', ['--t' as string]: '26s' }}>
              <b style={{ ['--a' as string]: '110deg', ['--c' as string]: '#FD349C' }} />
              <b style={{ ['--a' as string]: '290deg', ['--c' as string]: '#ACEAFF' }} />
            </span>
            <span className="ring" style={{ ['--d' as string]: '410px', ['--t' as string]: '40s' }}>
              <b style={{ ['--a' as string]: '200deg', ['--c' as string]: '#B497FF' }} />
              <b style={{ ['--a' as string]: '330deg', ['--c' as string]: '#00B8F5' }} />
            </span>
            <span className="core">RACI</span>
          </div>
          {floaters.map((f, i) => (
            <div key={f.title.en} className={`float-card f${i}`}>
              <i className={`rc rc-${f.role}`}>{f.role}</i>
              <span><b>{L(f.title)}</b><small>{L(f.who)}</small></span>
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
