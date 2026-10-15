import { useRef, useState } from 'react';
import { useDialog } from './useDialog';

interface FloorPlanProps { onClose: () => void; onEnterRoom: () => void; discovered: boolean }

export default function FloorPlan({ onClose, onEnterRoom, discovered }: FloorPlanProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(discovered);
  useDialog(ref, onClose);
  return (
    <div className="house-overlay map-overlay" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="floor-plan" ref={ref} role="dialog" aria-modal="true" aria-labelledby="floor-plan-title">
        <button className="house-close" onClick={onClose} aria-label="Fold away the floor plan">×</button>
        <div className="map-topline"><span>Private circulation only</span><span>Est. on curiosity</span></div>
        <h2 id="floor-plan-title">A plan of the house</h2>
        <p className="map-intro">The best rooms rarely make it onto the guest list.</p>
        <div className={`map-drawing ${revealed ? 'map-revealed' : ''}`}>
          <svg className="map-architecture" viewBox="0 0 680 410" aria-hidden="true">
            <defs><pattern id="map-hatch" patternUnits="userSpaceOnUse" width="6" height="6"><path d="M0 6L6 0" stroke="currentColor" strokeWidth=".35" /></pattern></defs>
            <path d="M45 40H635V370H390M290 370H45V40" fill="none" stroke="currentColor" strokeWidth="5" />
            <path d="M45 40H635V370H390V355H620V55H60V355H290V370H45Z" fill="url(#map-hatch)" />
            <path d="M235 40V170M235 235V370M445 40V165M445 235V370M445 150H635M445 270H635" fill="none" stroke="currentColor" strokeWidth="3" />
            <path d="M235 170Q300 170 300 235H235M445 165Q375 165 375 235H445M290 370Q290 320 340 320Q390 320 390 370" fill="none" stroke="currentColor" strokeWidth=".8" />
            <rect x="88" y="90" width="105" height="55" rx="20" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <rect x="88" y="215" width="105" height="90" rx="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M97 226H184V276H97ZM108 240V263M130 240V263M153 240V263M175 240V263" fill="none" stroke="currentColor" />
            <circle cx="340" cy="140" r="36" fill="none" stroke="currentColor" /><circle cx="340" cy="140" r="30" fill="none" stroke="currentColor" strokeDasharray="2 4" />
            <path d="M492 186H585V230H492ZM509 186V230M568 186V230" fill="none" stroke="currentColor" />
            <path className="map-trail" d="M340 325C340 290 313 276 330 240S395 210 405 175S465 114 532 102" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeDasharray="1 20" />
            <path d="M608 315V343M598 329H618M608 308L604 318H612Z" stroke="currentColor" fill="none" />
          </svg>
          <span className="map-label map-label-table">Research table</span>
          <span className="map-label map-label-slots">Skill slots</span>
          <span className="map-label map-label-lobby">The grand lobby</span>
          <span className="map-label map-label-lounge">The lounge</span>
          <span className="map-label map-label-office">Contact desk</span>
          <button className={`map-secret ${revealed ? 'map-secret-open' : ''}`} onClick={() => { if (revealed) onEnterRoom(); else setRevealed(true); }} aria-label={revealed ? 'Enter the hidden Room 9' : 'Inspect the unmarked room at the end of the footprints'}>
            <span>{revealed ? 'ROOM' : 'ROOM?'}</span><strong>9<span className="map-fraction">¾</span></strong><small>{revealed ? 'Enter the study ↗' : 'Something is off…'}</small>
          </button>
          <span className="map-entrance">↑ You are here</span>
        </div>
        <div className="map-bottom" aria-live="polite">
          <p>{revealed ? 'A room that wasn’t there a moment ago. Curious.' : 'Those footprints seem to know something you don’t.'}</p>
          {revealed ? <button className="map-enter" onClick={onEnterRoom}>Open Room 9 <span aria-hidden="true">↗</span></button> : <button className="map-hint" onClick={() => setRevealed(true)}>Follow the footprints <span aria-hidden="true">↗</span></button>}
        </div>
        <span className="map-motto">Mischief statistically managed.</span>
      </div>
    </div>
  );
}
