import { useEffect, useId, useRef } from 'react';
import './portfolio-background.css';

// Static contour geometry: light topographic distortion around the hero artwork.
const contours = Array.from({ length: 13 }, (_, ring) => {
  const points = Array.from({ length: 97 }, (_, step) => {
    const angle = step / 96 * Math.PI * 2;
    const variation = 1 + Math.sin(angle * 3 + ring * 0.13) * 0.045 + Math.cos(angle * 5) * 0.018;
    const radiusX = (115 + ring * 37) * variation;
    const radiusY = (93 + ring * 26) * variation;
    const x = Math.cos(angle) * radiusX;
    const y = Math.sin(angle) * radiusY;
    const rotation = -0.25;
    return `${step === 0 ? 'M' : 'L'}${(1120 + x * Math.cos(rotation) - y * Math.sin(rotation)).toFixed(1)},${(460 + x * Math.sin(rotation) + y * Math.cos(rotation)).toFixed(1)}`;
  });
  return `${points.join(' ')}Z`;
});

export default function PortfolioBackground() {
  const root = useRef<HTMLDivElement>(null);
  const gradientId = `portfolio-contour-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    const surface = root.current;
    const hero = surface?.closest<HTMLElement>('.cp-hero');
    if (!surface || !hero) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let detach: (() => void) | undefined;

    const configure = () => {
      detach?.();
      surface.style.removeProperty('--pb-pointer-x');
      surface.style.removeProperty('--pb-pointer-y');
      surface.style.removeProperty('--pb-scroll');
      surface.style.removeProperty('--pb-light-x');
      surface.style.removeProperty('--pb-light-y');
      if (!finePointer.matches || reducedMotion.matches) { detach = undefined; return; }

      let frame: number | null = null;
      let visible = true;
      let pointer: { x: number; y: number } | null = null;
      const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
      const render = () => {
        frame = null;
        const bounds = hero.getBoundingClientRect();
        const x = pointer ? clamp((pointer.x - bounds.left) / Math.max(bounds.width, 1) * 2 - 1, -1, 1) : 0;
        const y = pointer ? clamp((pointer.y - bounds.top) / Math.max(bounds.height, 1) * 2 - 1, -1, 1) : 0;
        const depth = clamp(-bounds.top / Math.max(bounds.height, 1), 0, 1);
        surface.style.setProperty('--pb-pointer-x', x.toFixed(3));
        surface.style.setProperty('--pb-pointer-y', y.toFixed(3));
        surface.style.setProperty('--pb-scroll', depth.toFixed(3));
        // Keep the light on the artwork side so body copy retains its contrast.
        surface.style.setProperty('--pb-light-x', `${74 + x * 10}%`);
        surface.style.setProperty('--pb-light-y', `${39 + y * 12}%`);
      };
      const schedule = () => { if (visible && frame === null) frame = window.requestAnimationFrame(render); };
      const move = (event: PointerEvent) => { pointer = { x: event.clientX, y: event.clientY }; schedule(); };
      const leave = () => { pointer = null; schedule(); };
      const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) schedule();
      }, { rootMargin: '150px' });
      observer?.observe(hero);
      hero.addEventListener('pointermove', move, { passive: true });
      hero.addEventListener('pointerleave', leave, { passive: true });
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule, { passive: true });
      schedule();
      detach = () => {
        if (frame !== null) window.cancelAnimationFrame(frame);
        observer?.disconnect();
        hero.removeEventListener('pointermove', move);
        hero.removeEventListener('pointerleave', leave);
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
      };
    };

    configure();
    finePointer.addEventListener('change', configure);
    reducedMotion.addEventListener('change', configure);
    return () => {
      detach?.();
      finePointer.removeEventListener('change', configure);
      reducedMotion.removeEventListener('change', configure);
    };
  }, []);

  return (
    <div className="portfolio-background" ref={root} aria-hidden="true">
      <div className="portfolio-background-atmosphere" />
      <div className="portfolio-background-light" />
      <svg className="portfolio-background-contours" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" focusable="false">
        <defs><linearGradient id={gradientId} x1="350" y1="600" x2="1530" y2="340" gradientUnits="userSpaceOnUse"><stop stopColor="#b6c585" stopOpacity="0" /><stop offset=".3" stopColor="#b6c585" stopOpacity=".18" /><stop offset=".63" stopColor="#d7ff5f" stopOpacity=".62" /><stop offset="1" stopColor="#b6c585" stopOpacity=".12" /></linearGradient></defs>
        <g fill="none" stroke={`url(#${gradientId})`} strokeWidth=".75">{contours.map((path, index) => <path d={path} key={index} opacity={index % 3 === 0 ? 0.75 : 0.4} />)}</g>
        <g fill="none" stroke="#b8c591" strokeWidth=".6" opacity=".14"><path d="M515 906C756 726 795 292 1496 117" /><path d="M668 1030C875 731 993 653 1668 557" /></g>
      </svg>
      <div className="portfolio-background-grain" />
      <div className="portfolio-background-shade" />
    </div>
  );
}
