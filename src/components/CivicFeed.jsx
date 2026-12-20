import { useState, useEffect } from 'react';
import './CivicFeed.css';
import { getTranslation } from '../i18n';
import { apiFetch } from '../api';

export default function CivicFeed({ lang }) {
  const [newsItems, setNewsItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/v1/news/latest')
        .then(articles => {
          if (articles) {
            setNewsItems(articles);
          }
        })
        .catch(err => console.warn('News fetch failed:', err))
        .finally(() => setLoading(false));
  }, []);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000 / 60 / 60);
    if (diff < 1) return 'Just now';
    if (diff < 24) return `${diff} Hours Ago`;
    return `${Math.floor(diff / 24)} Days Ago`;
  };

  const primaryNews = newsItems.slice(0, 3);
  const wireNews = newsItems.slice(3, 7);

  return (
      <section className="feed-section" style={{ breakInside: 'avoid' }}>
        <div lang={lang} className="section-flag">{getTranslation(lang, 'latestDispatches')}</div>

        <div className="dispatch-layout" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
          <div className="primary-dispatches border-right-thin">
            {loading && (
                <div style={{ padding: '48px 0', textAlign: 'center' }}>
                  <div className="vintage-stamp stamp-red" style={{ display: 'inline-block', opacity: 0.7 }}>
                    PRINTING DISPATCHES...
                  </div>
                  <p className="typewriter-text" style={{ fontFamily: 'Lora', fontStyle: 'italic', marginTop: '16px', color: 'var(--text-secondary)' }}>
                    Fetching the latest news articles...
                  </p>
                </div>
            )}

            {!loading && primaryNews.length === 0 && (
                <p style={{ fontStyle: 'italic', fontFamily: 'Lora' }}>No recent dispatches.</p>
            )}

            {primaryNews.map((item, idx) => {
              return (
                  <div
                      className={`dispatch-article ${idx !== primaryNews.length - 1 ? 'border-bottom-thin' : ''}`}
                      style={{ marginBottom: idx !== primaryNews.length - 1 ? '32px' : '0', position: 'relative' }}
                      key={item.id}
                  >
                    <div className="vintage-stamp stamp-blue" style={{ position: 'absolute', top: 0, right: 0, fontSize: '0.8rem' }}>
                      WIRE
                    </div>

                    <span className="dispatch-category" style={{ fontFamily: 'Playfair Display SC', fontWeight: 'bold' }}>
                  {item.category?.toUpperCase() || 'CIVIC NEWS'}
                </span>

                    <h3 className="dispatch-title" style={{ fontFamily: 'Playfair Display SC', fontSize: '2rem', lineHeight: '1', margin: '8px 0 16px 0' }}>
                      {item.title?.toUpperCase()}
                    </h3>

                    <p className="dispatch-content" style={{ fontFamily: 'Lora' }}>
                      {item.description || 'Read the full story at the source.'}
                    </p>

                    <div className="dispatch-meta" style={{ marginTop: '16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <span className="dispatch-source">Source: {item.sourceName}</span>
                      {' '}&bull;{' '}
                      <span className="dispatch-date">{formatDate(item.publishedAt)}</span>
                      {item.sourceUrl && (
                          <>
                            {' '}&bull;{' '}
                            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-gold)' }}>
                              Read Full Document →
                            </a>
                          </>
                      )}
                    </div>
                  </div>
              );
            })}
          </div>

          <div className="dispatch-sidebar">
            <div className="sidebar-wire">
              <h4 style={{ fontFamily: 'Playfair Display SC', fontSize: '1.5rem', marginBottom: '16px', borderBottom: '2px solid var(--border-color)' }}>
                THE TELEGRAPH WIRE
              </h4>
              <ul className="wire-list" style={{ listStyle: 'none', padding: 0 }}>
                {wireNews.length > 0 ? wireNews.map((item) => (
                    <li key={item.id} style={{ marginBottom: '16px' }}>
                  <span className="time" style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                    {item.publishedAt ? new Date(item.publishedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                      <p style={{ fontFamily: 'Lora', fontSize: '0.9rem', marginTop: '4px' }}>
                        {item.title?.length > 80 ? item.title.substring(0, 80) + '...' : item.title}
                      </p>
                    </li>
                )) : !loading && (
                    <li style={{ fontFamily: 'Lora', fontStyle: 'italic' }}>No further dispatches.</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>
  );
}