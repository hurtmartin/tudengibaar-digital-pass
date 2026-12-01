import { Outlet, useLocation } from 'react-router'
import { useLang } from '../hooks/useLang.js'
import { STRINGS } from '../i18n/index.js'
import DjPlayer from './DjPlayer.jsx'
import Footer from './Footer.jsx'
import Header from './Header.jsx'
import Starfield from './Starfield.jsx'

export default function Layout() {
  const [lang, setLang] = useLang()
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const t = STRINGS[lang]
  // Route title shown big in neon; home shows none (it has the event buttons instead)
  // Pages that scroll are at least as tall as the screen with the phone's address bar hidden (lvh, which never
  // changes). With dvh, a page a little taller than the screen grew when the bar hid on scroll, opening a gap at the
  // footer. Home and 404 fit one screen, so they keep dvh (lvh would give them a pointless short scroll).
  const scrolls = ['/bingo', '/contest', '/chase', '/admin'].includes(pathname)
  const title = { '/bingo': t.bingoTitle, '/contest': t.contestTitle, '/chase': t.chasePageTitle, '/admin': t.adminTitle }[pathname]

  return (
    <>
      {/* Soft hyphens (see contestTitle) only matter in the big heading, not in the tab */}
      <title>{title ? `${title.replaceAll('\u00AD', '')} · Tudengibaar` : 'Tudengibaar'}</title>
      <Starfield />
      {/* Bingo fills the screen (its card grows into the space, down to a minimum); the other pages scroll.
          Admin is mostly used on a laptop, so it's wider. */}
      <div className={`mx-auto flex ${scrolls ? 'min-h-lvh' : 'min-h-dvh'} w-full ${pathname === '/admin' ? 'max-w-5xl' : 'max-w-md'} flex-col gap-3 overflow-x-clip px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]`}>
        <Header t={t} lang={lang} onLangChange={setLang} title={title} isHome={isHome} />
        <main className={`flex min-h-0 flex-col ${isHome ? 'flex-auto' : 'flex-1'}`}>
          <Outlet context={{ t, lang }} />
        </main>
        <Footer t={t} />
      </div>
      <DjPlayer t={t} />
    </>
  )
}
