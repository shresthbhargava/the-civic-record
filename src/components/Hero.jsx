import { lazy, Suspense } from 'react';
import './Hero.css';
import { getTranslation } from '../i18n';

// The map outlines are large, so the text beside them is not made to wait
const IndiaMap = lazy(() => import('./IndiaMap'));

/** The masthead, then the front page: the help desk as the lead story and the map as a side column. */
export default function Hero({ activeState, onStateSelect, lang, children }) {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const sakaDate = new Intl.DateTimeFormat('hi-IN-u-ca-indian', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  return (
    <header className="newspaper-hero">
      <div className="masthead-section border-bottom-thick">
        <div className="masthead-top-strip">
          <span className="dateline">{today}</span>
          <span className="hindi-text" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{sakaDate}</span>
          <span className="edition">{activeState ? `${activeState} Edition` : 'National Edition'} &bull; Vol. 1</span>
        </div>

        <h1 className="masthead-title typewriter-text" onClick={() => onStateSelect(null)} style={{ cursor: 'var(--cursor-stamp)' }}>THE CIVIC RECORD</h1>
        <h2 className="masthead-tagline hindi-text typewriter-text" style={{ animationDelay: '1s' }}>{getTranslation(lang, 'tagline')}</h2>

        <div className="masthead-bottom-strip border-top-thick">
          <span className="motto" style={{ fontFamily: 'Playfair Display', fontStyle: 'italic' }}>A demonstration project.</span>
          <span className="price">Established 2026</span>
        </div>
      </div>

      <div className="front-page">
        <div className="lead-story">{children}</div>
        <aside className="map-column" aria-label="Map of India">
          <p className="column-kicker">Choose your region</p>
          {/* The height is held open so the page does not jump when the map arrives */}
          <Suspense fallback={<div style={{ minHeight: '420px' }} aria-busy="true" />}>
            <IndiaMap onStateSelect={onStateSelect} activeState={activeState} />
          </Suspense>
        </aside>
      </div>
    </header>
  );
}
