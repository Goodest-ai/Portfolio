import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import CasinoPage from './casino/CasinoPage';
import FloorPlan from './casino/FloorPlan';
import ProjectDialog from './casino/ProjectDialog';
import { projects } from './casino/content';
import { useDialog } from './casino/useDialog';
import './casino/overlays.css';

const RoomNine = lazy(() => import('./casino/RoomNine'));
const DISCOVERIES_KEY = 'house-of-piyush:discoveries:v1';

function RoomStatus({ failed = false, onClose }: { failed?: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, onClose);
  return <div className="room-loading" ref={ref} role="dialog" aria-modal="true" aria-labelledby="room-status-title"><span className="room-loading-number" aria-hidden="true">IX</span><h2 id="room-status-title">{failed ? 'The study is taking a moment.' : 'One moment. The house is keeping a secret.'}</h2><p>{failed ? 'Room 9 couldn’t open this time. Your seat at the main table is still waiting.' : 'Opening the door to Room 9…'}</p><button onClick={onClose}>Return to the portfolio</button></div>;
}

class RoomBoundary extends Component<{ children: ReactNode; onClose: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <RoomStatus failed onClose={this.props.onClose} /> : this.props.children; }
}

function readDiscoveries(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(DISCOVERIES_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeProject, setActiveProject] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [showRoom, setShowRoom] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [discoveries, setDiscoveries] = useState<string[]>(readDiscoveries);
  const mapTrigger = useRef<HTMLElement | null>(null);
  const hasOverlay = Boolean(activeProject || showMap || showRoom);
  const project = projects.find((entry) => entry.id === activeProject);

  useEffect(() => {
    if (!hasOverlay) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = original; };
  }, [hasOverlay]);

  const discover = useCallback((id: string) => {
    setDiscoveries((previous) => {
      if (previous.includes(id)) return previous;
      const next = [...previous, id];
      try { localStorage.setItem(DISCOVERIES_KEY, JSON.stringify(next)); } catch { /* Private browsing still supports this visit. */ }
      return next;
    });
  }, []);
  const closeProject = useCallback(() => setActiveProject(null), []);
  const closeMap = useCallback(() => setShowMap(false), []);
  const closeRoom = useCallback(() => {
    setShowRoom(false);
    requestAnimationFrame(() => {
      const trigger = mapTrigger.current?.isConnected ? mapTrigger.current : document.getElementById('cp-study-map-trigger') || document.querySelector<HTMLElement>('.cp-floorplan-clue');
      trigger?.focus({ preventScroll: true });
    });
  }, []);
  const openMap = useCallback(() => {
    mapTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    discover('floor-plan');
    setShowMap(true);
  }, [discover]);

  const enterRoom = () => {
    discover('room-nine');
    setShowMap(false);
    setShowRoom(true);
  };

  return (
    <>
      <div className="casino-app" {...(hasOverlay ? { inert: '' } : {})} aria-hidden={hasOverlay || undefined}>
        <a className="skip-link" href="#research">Skip to research</a>
        <CasinoPage
          onOpenMap={openMap}
          onOpenProject={setActiveProject}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((enabled) => !enabled)}
        />
      </div>
      {project && <ProjectDialog project={project} onClose={closeProject} />}
      {showMap && <FloorPlan onClose={closeMap} onEnterRoom={enterRoom} discovered={discoveries.includes('room-nine')} />}
      {showRoom && (
        <RoomBoundary onClose={closeRoom}>
          <Suspense fallback={<RoomStatus onClose={closeRoom} />}>
            <RoomNine onClose={closeRoom} soundEnabled={soundEnabled} onDiscover={discover} />
          </Suspense>
        </RoomBoundary>
      )}
    </>
  );
}
