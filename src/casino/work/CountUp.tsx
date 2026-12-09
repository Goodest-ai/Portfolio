import { useEffect, useRef, useState } from 'react';

/** Counts a figure such as "~1,800", "2.02" or "−2.2%" up from zero once it is well into view. */
export default function CountUp({ value }: { value: string }) {
  const match = value.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
  const node = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const element = node.current;
    if (!match || !element || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const [, prefix, digits, suffix] = match;
    const target = Number(digits.replace(/,/g, ''));
    const decimals = digits.includes('.') ? digits.split('.')[1].length : 0;
    const grouped = digits.includes(',');
    const format = (n: number) => prefix + (grouped ? n.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : n.toFixed(decimals)) + suffix;
    let frame = 0, wait = 0;
    /* Sit at zero until the figure is well inside the screen (above its lower third), then count after a
       short beat, so the reader is looking at it when it moves rather than catching only the end. */
    setShown(format(0));
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      wait = window.setTimeout(() => {
        const start = performance.now(), duration = 1700;
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration), eased = 1 - (1 - t) ** 3;
          setShown(t < 1 ? format(target * eased) : value);
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      }, 300);
    }, { threshold: 1, rootMargin: '0px 0px -33% 0px' });
    observer.observe(element);
    return () => { observer.disconnect(); clearTimeout(wait); cancelAnimationFrame(frame); setShown(value); };
  // The figure is fixed for the life of the component.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <span ref={node}><span aria-hidden="true">{shown}</span><span className="wl-sr">{value}</span></span>;
}
