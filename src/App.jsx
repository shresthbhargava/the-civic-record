import { lazy, Suspense, useState, useEffect, useRef } from 'react'
import Ticker from './components/Ticker'
import Hero from './components/Hero'
import AccountabilitySearch from './components/AccountabilitySearch'
import StateFinancialHealth from './components/StateFinancialHealth'
import ProjectTracker from './components/ProjectTracker'
import CivicFeed from './components/CivicFeed'
import HelpDesk from './help/HelpDesk'
import { useAuth } from './auth/useAuth'
import { API_BASE } from './config'
import { getTranslation, stateToLanguageMap } from './i18n'
import { regionalImages } from './regionMap'
import { readLink } from './help/link'

// Loaded only when someone opens it
const AuthModal = lazy(() => import('./components/AuthModal'))

const LANGUAGES = [['en', 'English'], ['hi', 'हिंदी'], ['mr', 'मराठी'], ['bn', 'বাংলা'], ['ta', 'தமிழ்']]
const LANGUAGE_KEY = 'civic-language'

// Storage can be switched off in the browser; the choice then lasts for the visit
const savedLanguage = () => {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY)
    return LANGUAGES.some(([code]) => code === saved) ? saved : null
  } catch {
    return null
  }
}
// The map data is already a separate download
const regionId = async (name) => {
  const { default: India } = await import('@svg-maps/india')
  return India.locations.find((l) => l.name === name)?.id ?? null
}

function App() {
  // A shared link can open the page on a region and in a language
  const [link] = useState(() => readLink(window.location.search));
  const [activeState, setActiveState] = useState(link.state || null);
  // The region suggests a language for the headings; one the reader picked always wins
  const [regionLang, setRegionLang] = useState('en');
  const [chosenLang, setChosenLang] = useState(() => link.lang || savedLanguage());
  const lang = chosenLang ?? regionLang;
  // A shared answer opens at once; otherwise the page turns in
  const [pageTurn, setPageTurn] = useState(link.problem ? null : false);
  const [searchEvent, setSearchEvent] = useState(null);
  const [backendSlow, setBackendSlow] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const { user, logout } = useAuth();
  const accountabilityRef = useRef(null);
  const regionChanged = useRef(false);

  // A sleeping server can take a while. The page shows at once and says so if it is slow.
  useEffect(() => {
    const timer = setTimeout(() => setBackendSlow(true), 3000);
    const done = () => {
      clearTimeout(timer);
      setBackendSlow(false);
    };
    fetch(`${API_BASE}/api/v1/status`).then(done).catch(done);
    return () => clearTimeout(timer);
  }, []);

  const chooseLanguage = (code) => {
    setChosenLang(code);
    try {
      localStorage.setItem(LANGUAGE_KEY, code);
    } catch {
      // kept for this visit only
    }
  };

  // Ink trail: at most one dot per frame, however fast the mouse reports
  useEffect(() => {
    let point = null;
    const draw = () => {
      const dot = document.createElement('div');
      dot.className = 'ink-dot';
      // Adjust offset to match pen nib tip (12, 22 roughly)
      dot.style.left = `${point.x - 2}px`;
      dot.style.top = `${point.y - 2}px`;
      point = null;
      document.body.appendChild(dot);

      // Fade out and remove
      setTimeout(() => {
        dot.style.opacity = '0';
        dot.style.transform = 'scale(0.5)';
      }, 50);
      setTimeout(() => dot.remove(), 350);
    };
    const handleMouseMove = (e) => {
      if (!point) requestAnimationFrame(draw);
      point = { x: e.clientX, y: e.clientY };
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // The region's background picture and heading language
  const dressPage = (stateId) => {
    const id = stateId?.replace('in-', '').toUpperCase();
    setRegionLang((id && (stateToLanguageMap[id] || stateToLanguageMap[stateId])) || 'en');
    document.body.style.backgroundImage = id ? `url(${regionalImages[id] || regionalImages['DL']})` : 'none';
    document.body.classList.toggle('state-view-active', Boolean(id));
    document.body.classList.toggle('parallax-bg', Boolean(id));
  };

  const handleStateSelect = (stateId, stateName) => {
    if (activeState === stateName) return; // Ignore if clicking same state

    // Trigger page turn out
    setPageTurn(true);

    setTimeout(() => {
      regionChanged.current = true;
      setActiveState(stateName);
      dressPage(stateId);
      // Turn page in
      setPageTurn(false);
    }, 800); // Wait for exit animation
  };

  useEffect(() => {
    if (!link.state) return;
    // On a slow connection the visitor may have moved on before the map data arrives
    regionId(link.state).then((id) => { if (!regionChanged.current) dressPage(id); });
  }, [link.state]);

  // Choosing from the list does what clicking the map does
  const handleRegionName = async (name) => handleStateSelect(await regionId(name), name);

  return (
    <div className="app-container">
      {/* Top Utility Strip */}
      <div className="utility-strip">
        <div className="lang-switcher" role="group" aria-label="Language">
          {LANGUAGES.map(([code, name]) => (
            <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => chooseLanguage(code)}
              className={`ink-bleed-hover${code === 'en' ? '' : ' hindi-text'}`}>{name}</button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontFamily: 'Playfair Display SC', fontWeight: 'bold' }}>
          <button 
            className="ink-bleed-hover"
            style={{ 
              background: 'transparent', 
              border: '1px solid var(--text-primary)', 
              color: 'var(--text-primary)',
              fontFamily: 'Playfair Display SC',
              textTransform: 'uppercase',
              fontSize: '0.75rem',
              padding: '4px 12px',
              cursor: 'var(--cursor-stamp)'
            }}
            onClick={user ? logout : () => setShowAuth(true)}
          >
            {user ? 'Sign out' : 'Sign in'}
          </button>
          <span>Vol. 1 &bull; 1947 Edition</span>
        </div>
      </div>

      {backendSlow && (
        <p role="status" style={{ textAlign: 'center', padding: '8px', fontStyle: 'italic' }}>
          The server is waking up. Records will appear in a moment.
        </p>
      )}

      <Ticker />

      {/* Page Turn Wrapper */}
      <div className={`page-container ${pageTurn === null ? '' : pageTurn ? 'page-turn-exit' : 'page-turn-enter'}`}>
        <div className="container" style={{ paddingTop: '24px' }}>
          <Hero
            activeState={activeState}
            onStateSelect={handleStateSelect}
            lang={lang}
            onSearch={(query) => {
              setSearchEvent({ query, timestamp: Date.now() });
              setTimeout(() => {
                accountabilityRef.current?.scrollIntoView({ behavior: 'smooth' });
              }, 100);
            }}
          >
            <HelpDesk key={activeState ?? 'none'} activeState={activeState} language={chosenLang ?? 'en'} onLanguage={chooseLanguage} onRegionChange={handleRegionName} />
          </Hero>

          <div ref={accountabilityRef} style={{ borderTop: '4px solid var(--border-color)', marginTop: '48px', paddingTop: '48px' }}>
            <AccountabilitySearch activeState={activeState} lang={lang} searchEvent={searchEvent} />
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '48px', paddingTop: '48px' }}>
            <StateFinancialHealth activeState={activeState} lang={lang} />
          </div>

          <div style={{ borderTop: '2px solid var(--border-color)', marginTop: '48px', paddingTop: '48px' }}>
            <ProjectTracker activeState={activeState} lang={lang} />
          </div>

          <div style={{ borderTop: '4px solid var(--border-color)', marginTop: '48px', paddingTop: '48px' }}>
            <CivicFeed activeState={activeState} lang={lang} />
          </div>
        </div>

        <footer style={{
          padding: '60px 0',
          textAlign: 'center',
          borderTop: '6px double var(--border-color)',
          marginTop: '80px',
          fontFamily: 'Playfair Display SC, serif',
          backgroundColor: 'transparent'
        }}>
          <h2 style={{ fontSize: '3rem' }}>THE CIVIC RECORD</h2>
          <p lang={lang} className="hindi-text" style={{ fontSize: '1.5rem', marginTop: '12px' }}>{getTranslation(lang, 'tagline')}</p>
          <p style={{ fontStyle: 'italic', fontSize: '1rem', color: 'var(--text-secondary)', marginTop: '24px', fontFamily: 'Lora' }}>
            A demonstration project. Not a government service.
          </p>
        </footer>
      </div>
      {showAuth && (
        <Suspense fallback={null}>
          <AuthModal onClose={() => setShowAuth(false)} />
        </Suspense>
      )}
    </div>
  )
}

export default App
