import { createContext, useContext, useEffect, useState } from 'react'
import { type Bi, type Claims, type Lang, initialClaims } from './data'
import { dict, type Key } from './i18n'
import Landing from './screens/Landing'
import Claim from './screens/Claim'
import Reveal from './screens/Reveal'
import Raci from './screens/Raci'

export type Screen = 'landing' | 'claim' | 'reveal' | 'raci'

type Ctx = { lang: Lang; t: (k: Key) => string; L: (b: Bi) => string; other: (b: Bi) => string }
const I18n = createContext<Ctx>(null!)
export const useI18n = () => useContext(I18n)

const steps: Screen[] = ['claim', 'reveal', 'raci']

export default function App() {
  const [lang, setLang] = useState<Lang>('en')
  const [screen, setScreen] = useState<Screen>('landing')
  const [claims, setClaims] = useState<Claims>(initialClaims)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.title = dict[lang].appName
  }, [lang])

  const ctx: Ctx = {
    lang,
    t: (k) => dict[lang][k],
    L: (b) => b[lang],
    other: (b) => b[lang === 'ar' ? 'en' : 'ar'],
  }

  return (
    <I18n.Provider value={ctx}>
      <header className="topbar">
        <button className="brand" onClick={() => setScreen('landing')}>
          <span className="brand-mark" aria-hidden="true">
            <i /><i /><i /><i />
          </span>
          {ctx.t('appName')}
        </button>
        {screen !== 'landing' && (
          <div className="crumb">
            <button className="link-light" onClick={() => setScreen('landing')}>{ctx.t('home')}</button>
            <span aria-hidden="true">/</span>
            <span>{ctx.t('project')}</span>
            <span className="pill-light">{ctx.t('session')}</span>
          </div>
        )}
        <div className="spacer" />
        <span className="pill-light">{ctx.t('sample')}</span>
        <div className="lang" role="group" aria-label="Language">
          <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
          <button className={lang === 'ar' ? 'on' : ''} onClick={() => setLang('ar')}>عربي</button>
        </div>
      </header>

      {screen !== 'landing' && (
        <nav className="stepper" aria-label="Session stages">
          {steps.map((s, i) => (
            <button key={s} className={`step ${screen === s ? 'on' : ''}`} onClick={() => setScreen(s)} aria-current={screen === s ? 'step' : undefined}>
              <span className="step-n">{i + 1}</span>
              {ctx.t(`step_${s}` as Key)}
            </button>
          ))}
        </nav>
      )}

      <main>
        {screen === 'landing' && <Landing open={() => setScreen('claim')} />}
        {screen === 'claim' && <Claim claims={claims} setClaims={setClaims} next={() => setScreen('reveal')} />}
        {screen === 'reveal' && <Reveal claims={claims} next={() => setScreen('raci')} />}
        {screen === 'raci' && <Raci claims={claims} />}
      </main>
    </I18n.Provider>
  )
}
