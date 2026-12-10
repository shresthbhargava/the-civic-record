import { lazy, Suspense, useState, useEffect } from 'react'
import Hero from './components/Hero'
import HelpDesk from './help/HelpDesk'
import { useAuth } from './auth/useAuth'
import { API_BASE } from './config'
import { getTranslation, stateToLanguageMap } from './i18n'
import { regionalImages } from './regionMap'

// Loaded only when someone opens it
const AuthModal = lazy(() => import('./components/AuthModal'))


function App() {
  const [activeState, setActiveState] = useState(null);
  const [lang, setLang] = useState('en');
  const [pageTurn, setPageTurn] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const { user, logout } = useAuth();

  // Only tracking needs the server. Waking the free server now means it is ready when someone signs in.
  useEffect(() => {
    fetch(`${API_BASE}/api/v1/status`).catch(() => {});
  }, []);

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

  const handleStateSelect = (stateId, stateName) => {
    if (activeState === stateName) return; // Ignore if clicking same state

    // Trigger page turn out
    setPageTurn(true);

    setTimeout(() => {
      setActiveState(stateName);
      if (stateId) {
        const idUpper = stateId.replace('in-', '').toUpperCase();
        const newLang = stateToLanguageMap[idUpper] || stateToLanguageMap[stateId];
        if (newLang) setLang(newLang);

        // Update Background
        const bgUrl = regionalImages[idUpper] || regionalImages['DL'];
        document.body.style.backgroundImage = `url(${bgUrl})`;
        document.body.classList.add('state-view-active', 'parallax-bg');
      } else {
        setLang('en');
        document.body.style.backgroundImage = 'none';
        document.body.classList.remove('state-view-active', 'parallax-bg');
      }
      // Turn page in
      setPageTurn(false);
    }, 800); // Wait for exit animation
  };

  // Choosing from the list does what clicking the map does. The map data is already a separate download.
  const handleRegionName = async (name) => {
    const { default: India } = await import('@svg-maps/india');
    handleStateSelect(India.locations.find((l) => l.name === name)?.id ?? null, name);
  };

  return (
    <div className="app-container">
      {/* Top utility strip */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '8px 24px', borderBottom: '2px solid var(--border-color)' }}>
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
      </div>

      {/* Page Turn Wrapper */}
      <div className={`page-container ${pageTurn ? 'page-turn-exit' : 'page-turn-enter'}`}>
        <div className="container" style={{ paddingTop: '24px' }}>
          <Hero activeState={activeState} onStateSelect={handleStateSelect} lang={lang}>
            <HelpDesk key={activeState ?? 'none'} activeState={activeState} onRegionChange={handleRegionName} />
          </Hero>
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
          <p className="hindi-text" style={{ fontSize: '1.5rem', marginTop: '12px' }}>{getTranslation(lang, 'tagline')}</p>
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
