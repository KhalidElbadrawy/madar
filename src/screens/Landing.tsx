import { useI18n } from '../App'
import { activities, sampleProjects } from '../data'
import type { Key } from '../i18n'

const floaters = [activities[0], activities[5], activities[8], activities[11], activities[3]]

export default function Landing({ open }: { open: () => void }) {
  const { t, L, other } = useI18n()
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>{t('heroTitle')}</h1>
          <p>{t('heroBody')}</p>
          <div className="hero-actions">
            <button className="btn btn-white" onClick={open}>{t('trySample')}</button>
            <button className="btn btn-ghost" disabled title={t('comingPhase1')}>{t('newProject')}</button>
            <button className="btn btn-ghost" disabled title={t('comingPhase1')}>{t('openFile')}</button>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          {floaters.map((a, i) => (
            <div key={a.id} className={`float-card f${i}`}>
              <b>{L(a.title)}</b>
              <small>{other(a.title)}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="page">
        <h2>{t('yourProjects')}</h2>
        <div className="projects">
          {sampleProjects.map((p) => (
            <button key={p.name.en} className="project" onClick={open}>
              <span className={`stage stage-${p.stage}`}>{t(`stage_${p.stage}` as Key)}</span>
              <b>{L(p.name)}</b>
              <span className="muted">{L(p.client)}</span>
              <span className="bar"><i style={{ inlineSize: `${p.progress}%` }} /></span>
              <span className="muted small">{t('lastSession')}: {L(p.date)}</span>
            </button>
          ))}
        </div>
        <p className="privacy">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1 2 3.5V8c0 3.4 2.5 6 6 7 3.5-1 6-3.6 6-7V3.5L8 1Z" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
          {t('privacy')}
        </p>
      </section>
    </>
  )
}
