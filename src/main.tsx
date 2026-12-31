import { StrictMode, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUp } from 'lucide-react'
import gsap from 'gsap'
import { MotionProvider, useMotion } from './motion/Motion'
import { Hero } from './motion/Hero'
import { Cursor } from './motion/Cursor'
import { Header } from './components/Header'
import { Intro } from './components/Intro'
import { Projects, ProjectProvider } from './sections/Projects'
import { About, Background } from './sections/Background'
import { Skills } from './sections/Skills'
import GithubSection from './components/GithubSection'
import { Contact } from './contact/Contact'
import { profile } from './data/profile'
import './styles/tokens.css'
import './styles/hero.css'
import './styles/sections.css'
import './styles/buttons.css'
function App() {
  const [introReady, setIntroReady] = useState(false)
  const { reduced } = useMotion()
  useLayoutEffect(() => {
    if (reduced) return
    const ctx = gsap.context(() => {
      document.querySelectorAll<HTMLElement>('.chapter').forEach((section) => {
        const title = section.querySelector('h2')!
        gsap.from(title, {
          y: 20,
          clipPath: 'inset(0 0 100% 0)',
          opacity: 0,
          duration: 0.68,
          clearProps: 'clipPath,opacity,transform',
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 94%',
            once: true,
            onEnter: () => section.classList.add('in'),
          },
        })
      })
    })
    return () => ctx.revert()
  }, [reduced])
  return (
    <>
      <Intro onReady={setIntroReady} />
      <div id="site">
        <a className="skip" href="#projects">
          Skip to projects
        </a>
        <Header introReady={introReady} />
        <main>
          <ProjectProvider>
            <div className="showcase">
              <Hero />
              <Projects />
            </div>
            <About />
            <Skills />
            <Background />
            <GithubSection />
            {/* Keep the résumé's thread canvas inside the viewport on mobile Safari. */}
            <div className="overflow-x-clip">
              <Contact />
            </div>
          </ProjectProvider>
        </main>
        <footer className="wrap flex items-center justify-between">
          <span>
            {profile.name} © {new Date().getFullYear()}
          </span>
          <a href="#home" aria-label="Back to top">
            <span data-magnetic="">
              Back to top <ArrowUp size={18} />
            </span>
          </a>
        </footer>
        <Cursor />
      </div>
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionProvider>
      <App />
    </MotionProvider>
  </StrictMode>,
)
