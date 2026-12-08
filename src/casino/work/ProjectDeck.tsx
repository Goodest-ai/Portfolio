import { useRef, useState } from 'react';
import { projects } from '../content';

/** All nine projects as a fanned hand. Hover or focus a card to read it; select it to open the project. */
export default function ProjectDeck({ onOpenProject }: { onOpenProject: (id: string) => void }) {
  const [active, setActive] = useState(0);
  const hand = useRef<HTMLDivElement>(null);
  // On phones the hand scrolls sideways; the card nearest the middle is the one being read.
  const follow = () => {
    const node = hand.current;
    if (!node || node.scrollWidth <= node.clientWidth) return;
    const middle = node.getBoundingClientRect().left + node.clientWidth / 2;
    const cards = [...node.querySelectorAll<HTMLElement>('.wl-card')];
    const distances = cards.map(card => { const box = card.getBoundingClientRect(); return Math.abs(box.left + box.width / 2 - middle); });
    setActive(distances.indexOf(Math.min(...distances)));
  };
  // Arrow keys walk the hand, so nine cards are not nine separate tab stops to wade through.
  const move = (event: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const jump = event.key === 'Home' ? 0 : event.key === 'End' ? projects.length - 1 : null;
    if (step === undefined && jump === null) return;
    event.preventDefault();
    const cards = [...(hand.current?.querySelectorAll<HTMLButtonElement>('.wl-card') ?? [])];
    const from = Math.max(0, cards.indexOf(event.target as HTMLButtonElement));
    cards[jump ?? (from + (step ?? 0) + cards.length) % cards.length]?.focus();
  };
  const project = projects[active];
  const middle = (projects.length - 1) / 2;

  return <div className="wl-deck" data-reveal>
    <div className="wl-deck-heading">
      <p>The whole deck.<br /><em>Nine projects, one hand.</em></p>
      <span>Hover, swipe or use the arrow keys. Select a card to open it.</span>
    </div>
    <div className="wl-hand" role="list" aria-label="All projects. Use the arrow keys to move between cards." ref={hand} onScroll={follow} onKeyDown={move}>
      {projects.map((card, index) => {
        const offset = index - middle;
        return <div role="listitem" key={card.id} className="wl-card-slot" style={{ '--wl-offset': offset, '--wl-abs': Math.abs(offset) } as React.CSSProperties}>
          <button type="button" className={`wl-card${index === active ? ' is-active' : ''}${card.suit === '♦' || card.suit === '♥' ? ' is-red' : ''}`}
            tabIndex={index === active ? 0 : -1} onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)} onClick={() => onOpenProject(card.id)}
>
            <span className="wl-corner"><b>{card.number}</b><span aria-hidden="true">{card.suit}</span></span>
            <span className="wl-card-suit" aria-hidden="true">{card.suit}</span>
            <strong>{card.title}</strong>
            <small>{card.category}</small><span className="wl-sr">. Open project.</span>
            <span className="wl-corner wl-corner-end" aria-hidden="true"><b>{card.number}</b>{card.suit}</span>
          </button>
        </div>;
      })}
    </div>
    <div className="wl-deck-readout" aria-live="polite">
      <span>{project.number} / {project.category}</span>
      <p><strong>{project.title}.</strong> {project.summary}</p>
      <div className="wl-deck-facts">{project.facts.map(fact => <span key={fact.label}><b>{fact.value}</b>{fact.label}</span>)}</div>
    </div>
  </div>;
}
