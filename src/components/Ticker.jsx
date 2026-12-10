import { useState, useEffect } from 'react';
import { apiFetch } from '../api';
import { tickerItems } from './headlines';

export default function Ticker() {
    const [headlines, setHeadlines] = useState([]);

    useEffect(() => {
        apiFetch('/api/v1/news/latest')
            .then(articles => {
                setHeadlines(tickerItems(articles));
            })
            .catch(err => console.warn('Ticker fetch failed:', err));
    }, []);

    // With nothing recent to show (or while loading, or if the fetch fails), show
    // nothing - an empty ticker is honest, fake or stale news isn't.
    if (headlines.length === 0) {
        return null;
    }

    return (
        <div style={{
            backgroundColor: 'transparent',
            color: 'var(--text-primary)',
            padding: '8px 0',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            position: 'relative',
            fontFamily: 'Lora, serif',
            fontSize: '0.9rem',
            fontWeight: '600',
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            borderBottom: '4px double var(--border-color)',
            borderTop: '4px double var(--border-color)'
        }}>
            <div style={{
                display: 'inline-block',
                animation: 'marquee 30s linear infinite'
            }}>
                {/* The list is repeated for seamless scrolling */}
                {[...headlines, ...headlines].map((item, idx) => (
                    <span key={idx}>
                        {item.title} — {item.source}, {item.date}
                        <span style={{ color: 'var(--text-primary)', margin: '0 16px', fontWeight: 'bold' }}>&diams;</span>
                    </span>
                ))}
            </div>
            <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
        </div>
    );
}