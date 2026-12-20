import { useState } from 'react';
import India from '@svg-maps/india';

export default function IndiaMap({ onStateSelect }) {
  const [hoveredState, setHoveredState] = useState(null);

  // Apply a 3D fold perspective wrapper
  return (
    <div style={{ 
      position: 'relative', 
      width: '100%', 
      maxWidth: '650px', 
      margin: '40px auto',
      perspective: '1200px' // For the 3D map fold
    }}>
      <div style={{
        transform: 'rotateX(20deg)',
        transformOrigin: 'bottom center',
        boxShadow: '0 40px 30px -20px rgba(0,0,0,0.5)',
        backgroundColor: 'var(--bg-primary)',
        backgroundImage: 'var(--noise-pattern)',
        border: '2px solid var(--border-color)',
        padding: '24px'
      }}>
        
        {/* Physical map fold lines */}
        <div style={{
          position: 'absolute', top: 0, left: '33%', bottom: 0, width: '1px',
          background: 'linear-gradient(to right, rgba(0,0,0,0.1), transparent)'
        }} />
        <div style={{
          position: 'absolute', top: 0, left: '66%', bottom: 0, width: '1px',
          background: 'linear-gradient(to right, rgba(0,0,0,0.1), transparent)'
        }} />
        <div style={{
          position: 'absolute', top: '50%', left: 0, right: 0, height: '1px',
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.1), transparent)'
        }} />

        {/* Keyboard and screen reader users choose from the state list in the help desk */}
        <svg
          role="img"
          aria-label="Map of India. Choose a state from the list above, or click it here."
          viewBox={India.viewBox} 
          width="100%" 
          height="100%" 
          style={{ position: 'relative', zIndex: 10 }}
        >
          {India.locations.map(location => {
            const isHovered = hoveredState === location.name;

            return (
              <path
                key={location.id}
                id={location.id}
                name={location.name}
                d={location.path}
                onClick={() => onStateSelect(location.id, location.name)}
                onMouseEnter={() => setHoveredState(location.name)}
                onMouseLeave={() => setHoveredState(null)}
                fill={isHovered ? 'var(--text-primary)' : 'var(--bg-primary)'}
                stroke="var(--border-color)"
                strokeWidth={isHovered ? '2' : '0.5'}
                style={{ 
                  cursor: 'var(--cursor-stamp)', 
                  transition: 'fill 0.1s, stroke-width 0.1s',
                  opacity: 1
                }}
              />
            );
          })}
        </svg>
      </div>
      
      {/* Dynamic Label positioned absolutely below */}
      <div style={{ textAlign: 'center', minHeight: '40px', marginTop: '32px' }}>
        {hoveredState ? (
          <h3 style={{ fontFamily: 'Playfair Display SC', fontSize: '2.5rem', color: 'var(--text-primary)' }}>
            {hoveredState}
          </h3>
        ) : (
          <p style={{ fontFamily: 'Lora', fontStyle: 'italic', color: 'var(--text-secondary)' }}>
            Map of the Dominion of India. Click a region to view dispatches.
          </p>
        )}
      </div>
    </div>
  );
}
