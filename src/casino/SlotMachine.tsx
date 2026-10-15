import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { projects } from './content';
import { createShuffleBag } from './slots/shuffleBag';
import './slot-machine.css';

type Combination = {
  id: string;
  title: string;
  category: string;
  skills: readonly [string, string, string];
  description: string;
};

const curatedCombinations: readonly Combination[] = [
  { id: 'execution-engine', title: 'Execution Engine', category: 'QUANTITATIVE SYSTEMS', skills: ['Python', 'Execution', 'Statistics'], description: 'Python powers the execution logic. Statistics turns trading assumptions into measurable decisions.' },
  { id: 'portfolio-blend', title: 'Portfolio Blend', category: 'PORTFOLIO RESEARCH', skills: ['Portfolio', 'Risk', 'Research'], description: 'Portfolio construction meets risk analysis: research how strategies work together, and where their exposures overlap.' },
  { id: 'trading-bot', title: 'Trading Bot', category: 'SYSTEMATIC TRADING', skills: ['Python', 'Signals', 'Backtesting'], description: 'From a Python trading signal to a testable strategy, with backtesting to examine how the idea behaves over time.' },
  { id: 'ipl-predictor', title: 'IPL Predictor', category: 'MACHINE LEARNING', skills: ['Python', 'LightGBM', 'Calibration'], description: 'Python and LightGBM turn match data into predictions. Calibration examines how closely confidence matches outcomes.' },
  { id: 'poker-extractor', title: 'Poker Extractor', category: 'COMPUTER VISION', skills: ['Python', 'OpenCV', 'OCR'], description: 'OpenCV locates the visual details; OCR reads them. Python brings the pieces together into structured poker data.' },
  { id: 'dsa-tracker', title: 'DSA Tracker', category: 'FULL STACK DEVELOPMENT', skills: ['TypeScript', 'Workers', 'SQL'], description: 'A TypeScript application with Workers and SQL to keep practice sessions and problem-solving progress organised.' },
  { id: 'chess-engine', title: 'Chess Engine', category: 'ALGORITHMS', skills: ['Search', 'Minimax', 'Algorithms'], description: 'Search and minimax evaluate possible moves, turning a branching tree of choices into a chess-playing engine.' },
  { id: 'ai-diagnose', title: 'AI Diagnose', category: 'AI APPLICATIONS', skills: ['Next.js', 'Claude API', 'TypeScript'], description: 'Next.js and TypeScript shape the application, with the Claude API connecting the interface to AI-assisted analysis.' },
];

const combinations = curatedCombinations.map((combination) => {
  const project = projects.find((entry) => entry.id === combination.id);
  return { ...combination, title: project?.title ?? combination.title, category: project?.category.toUpperCase() ?? combination.category };
});

const reelValues = [0, 1, 2].map((column) => [...new Set(combinations.map((entry) => entry.skills[column]))]);
const allSkills = [...new Set(combinations.flatMap((entry) => [...entry.skills]))];
const reelGlyphs = ['♠', '♦', '♣'];
const reelCopies = 8;

export type SlotMachineProps = {
  onOpenProject: (id: string) => void;
  soundEnabled: boolean;
};

export default function SlotMachine({ onOpenProject, soundEnabled }: SlotMachineProps) {
  const [result, setResult] = useState(combinations[0]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const tracksRef = useRef<(HTMLDivElement | null)[]>([]);
  const leverRef = useRef<HTMLSpanElement>(null);
  const ticketRef = useRef<HTMLElement>(null);
  const busyRef = useRef(false);
  const resultRef = useRef(result);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const drawRef = useRef<(() => Combination) | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const soundsRef = useRef(new Map<OscillatorNode, GainNode>());
  const mountedRef = useRef(true);

  if (!drawRef.current) drawRef.current = createShuffleBag(combinations, combinations[0]);

  const positionReel = (column: number, skill: string) => {
    const track = tracksRef.current[column];
    if (!track || !track.firstElementChild || !track.parentElement) return;
    const height = (track.firstElementChild as HTMLElement).offsetHeight;
    const offset = (track.parentElement.clientHeight - height) / 2;
    gsap.set(track, { y: offset - (reelValues[column].length + reelValues[column].indexOf(skill)) * height });
  };

  useLayoutEffect(() => {
    mountedRef.current = true;
    const resetPositions = () => {
      if (!busyRef.current) resultRef.current.skills.forEach((skill, column) => positionReel(column, skill));
    };
    resetPositions();
    const observer = new ResizeObserver(resetPositions);
    if (rootRef.current) observer.observe(rootRef.current);
    const soundNodes = soundsRef.current;
    return () => {
      mountedRef.current = false;
      observer.disconnect();
      timelineRef.current?.kill();
      soundNodes.forEach((gain, node) => { try { node.stop(); } catch { /* Already stopped. */ } node.disconnect(); gain.disconnect(); });
      soundNodes.clear();
      const audio = audioRef.current;
      audioRef.current = null;
      if (audio && audio.state !== 'closed') void audio.close().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    if (!soundEnabled) {
      soundsRef.current.forEach((gain, node) => { try { node.stop(); } catch { /* Already stopped. */ } node.disconnect(); gain.disconnect(); });
      soundsRef.current.clear();
    }
  }, [soundEnabled]);

  const playReelSounds = () => {
    if (!soundEnabled) return;
    try {
      const AudioConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioConstructor) return;
      const context = audioRef.current ?? new AudioConstructor();
      audioRef.current = context;
      void context.resume().catch(() => undefined);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const count = reduced ? 1 : 13;
      for (let index = 0; index < count; index += 1) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = context.currentTime + index * 0.095;
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(500 - index * 18, start);
        oscillator.frequency.exponentialRampToValueAtTime(140, start + 0.025);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.025, start + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.035);
        oscillator.connect(gain);
        gain.connect(context.destination);
        soundsRef.current.set(oscillator, gain);
        oscillator.onended = () => { soundsRef.current.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
        oscillator.start(start);
        oscillator.stop(start + 0.04);
      }
    } catch { /* Sound is optional; the machine continues if audio is unavailable. */ }
  };

  const spin = () => {
    if (busyRef.current || !drawRef.current) return;
    busyRef.current = true;
    setIsSpinning(true);
    const next = drawRef.current();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    playReelSounds();
    timelineRef.current?.kill();

    const finish = () => {
      if (!mountedRef.current) return;
      resultRef.current = next;
      next.skills.forEach((skill, column) => positionReel(column, skill));
      setResult(next);
      setIsSpinning(false);
      busyRef.current = false;
      setAnnouncement(`${next.skills.join(', ')}. Project: ${next.title}.`);
    };

    const timeline = gsap.timeline({ onComplete: finish });
    timelineRef.current = timeline;
    if (reduced) {
      timeline.to({}, { duration: 0.08 });
      return;
    }

    if (leverRef.current) timeline.to(leverRef.current, { rotate: 30, y: 20, duration: 0.18, ease: 'power2.in' }, 0).to(leverRef.current, { rotate: 0, y: 0, duration: 0.4, ease: 'back.out(1.4)' }, 0.18);
    tracksRef.current.forEach((track, column) => {
      if (!track || !track.firstElementChild || !track.parentElement) return;
      positionReel(column, resultRef.current.skills[column]);
      const height = (track.firstElementChild as HTMLElement).offsetHeight;
      const offset = (track.parentElement.clientHeight - height) / 2;
      const targetIndex = (4 + column) * reelValues[column].length + reelValues[column].indexOf(next.skills[column]);
      timeline.to(track, { y: offset - targetIndex * height, duration: 1.05 + column * 0.18, ease: 'power3.inOut' }, 0.03);
    });
  };

  useLayoutEffect(() => {
    if (!ticketRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tween = gsap.fromTo(ticketRef.current, { y: -12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' });
    return () => { tween.kill(); };
  }, [result]);

  return (
    <div className={`skill-slots${isSpinning ? ' is-spinning' : ''}`} ref={rootRef}>
      <div className="slot-ensemble">
        <div className="slot-machine-stage">
          <div className="slot-cabinet" aria-label="Interactive skill slot machine">
            <span className="slot-screw slot-screw-tl" aria-hidden="true" /><span className="slot-screw slot-screw-tr" aria-hidden="true" />
            <div className="slot-marquee">
              <div className="slot-marquee-lights" aria-hidden="true">{Array.from({ length: 11 }, (_, index) => <i key={index} style={{ '--bulb-index': index } as React.CSSProperties} />)}</div>
              <div className="slot-marquee-inner"><span className="slot-marquee-kicker">A LITTLE CHANCE. A LOT OF CRAFT.</span><span className="slot-marquee-title">The Skill Exchange</span><span className="slot-marquee-rule" aria-hidden="true"><i />♠<i /></span></div>
            </div>
            <div className="slot-reel-surround">
              <span className="slot-reel-rail slot-reel-rail-top" aria-hidden="true" />
              <div className="slot-reels" aria-hidden="true">
                {reelValues.map((values, column) => (
                  <div className="slot-reel-window" key={column}>
                    <div className="slot-reel-track" ref={(element) => { tracksRef.current[column] = element; }}>
                      {Array.from({ length: reelCopies }, (_, copy) => values.map((value, index) => <div className={`slot-symbol slot-symbol-${column}`} key={`${copy}-${value}`}><span className="slot-symbol-glyph">{reelGlyphs[column]}</span><span className="slot-symbol-label">{value}</span><span className="slot-symbol-number">{String(index + 1).padStart(2, '0')}</span></div>))}
                    </div>
                  </div>
                ))}
              </div>
              <span className="slot-reel-rail slot-reel-rail-bottom" aria-hidden="true" />
              <span className="slot-payline-arrow slot-payline-left" aria-hidden="true">▸</span><span className="slot-payline-arrow slot-payline-right" aria-hidden="true">◂</span>
            </div>
            <div className="slot-machine-controls">
              <div className="slot-status"><span className="slot-status-light" aria-hidden="true" /><span>{isSpinning ? 'FINDING YOUR COMBINATION' : 'EVERY COMBINATION HAS A STORY'}</span></div>
              <button className="slot-spin-button" type="button" onClick={spin} disabled={isSpinning}><span aria-hidden="true">↻</span>{isSpinning ? 'Reels in motion…' : 'Spin the reels'}<span aria-hidden="true">↻</span></button>
              <span className="slot-machine-footnote">Three skills. One real project.</span>
            </div>
            <div className="slot-coin-slot" aria-hidden="true"><span />CRAFT & CURIOSITY</div>
            <span className="slot-screw slot-screw-bl" aria-hidden="true" /><span className="slot-screw slot-screw-br" aria-hidden="true" />
          </div>
          <button className="slot-lever" type="button" onClick={spin} disabled={isSpinning} aria-label="Pull the lever"><span className="slot-lever-mount" aria-hidden="true" /><span className="slot-lever-arm" ref={leverRef} aria-hidden="true"><span className="slot-lever-shaft" /><span className="slot-lever-knob" /></span><span className="slot-lever-label" aria-hidden="true">PULL</span></button>
          <span className="slot-machine-shadow" aria-hidden="true" />
        </div>
        <div className="slot-ticket-area">
          <div className="slot-ticket-intro"><span className="slot-ticket-intro-line" /><span>YOUR COMBINATION, IN PRACTICE</span></div>
          <div className="slot-ticket-dispenser" aria-hidden="true" />
          <article className={`slot-project-ticket${isSpinning ? ' is-waiting' : ''}`} ref={ticketRef} aria-label={`Selected project: ${result.title}`}>
            <div className="slot-ticket-heading"><span>PROJECT RECEIPT</span><span>NO. {projects.find((entry) => entry.id === result.id)?.number ?? '—'}</span></div>
            <div className="slot-ticket-perforation" aria-hidden="true" />
            <span className="slot-ticket-category">{result.category}</span>
            <h3>{result.title}</h3>
            <div className="slot-ticket-skills" aria-label="Selected skills">{result.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
            <p>{result.description}</p>
            <button type="button" className="slot-project-link" onClick={() => onOpenProject(result.id)} disabled={isSpinning}>Explore this project <span aria-hidden="true">↗</span></button>
            <div className="slot-ticket-footer" aria-hidden="true"><span className="slot-ticket-barcode" /><span>BUILT WITH CURIOSITY<br />BACKED BY THE WORK</span><span className="slot-ticket-seal">PK</span></div>
          </article>
          <p className="slot-ticket-caption">Pull again. See what connects.</p>
        </div>
      </div>
      <details className="slot-all-skills"><summary>View all skills <span aria-hidden="true">+</span></summary><div className="slot-skills-content"><p>The full collection behind the reels.</p><ul>{allSkills.map((skill) => <li key={skill}>{skill}</li>)}</ul></div></details>
      <p className="slot-announcement" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
    </div>
  );
}
