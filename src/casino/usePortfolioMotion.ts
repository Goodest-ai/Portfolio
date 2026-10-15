import { useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const heroLineSelector = '[data-hero-line], .cp-hero-name > span';
const motionSelector = `[data-reveal], [data-reveal-group], [data-parallax], [data-work-story], [data-scroll-progress], ${heroLineSelector}`;
type MotionAnimation = gsap.core.Tween | gsap.core.Timeline;

/**
 * Opt-in motion for the ordinary document scroll.
 * Mark separate wrappers when an item needs both a reveal and parallax.
 * data-parallax specifies restrained travel in pixels, capped at 32px.
 * Conversational hero lines drift gently; no artwork is required.
 * A dedicated [data-scroll-progress] element follows document reading progress.
 * Fine-pointer input sets normalized -1..1 variables on the hero composition.
 * data-motion-isolated keeps independently rendered artwork out of this hook.
 */
export default function usePortfolioMotion(rootRef: RefObject<HTMLDivElement>) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const media = gsap.matchMedia();
    const revealed = new WeakSet<HTMLElement>();
    let disposed = false;

    media.add({
      motion: '(prefers-reduced-motion: no-preference)',
      desktop: '(min-width: 900px)',
      finePointer: '(hover: hover) and (pointer: fine)',
    }, context => {
      if (!context.conditions?.motion) return;

      const desktop = Boolean(context.conditions.desktop);
      const animations = new Map<HTMLElement, MotionAnimation>();
      let refreshTimer: ReturnType<typeof setTimeout> | undefined;
      let active = true;

      const registerElements = () => {
        // Disclosure content can remain mounted while it is out of the layout.
        for (const [element, animation] of animations) {
          if (!root.contains(element) || element.getClientRects().length === 0 || element.closest('[data-motion-isolated]')) {
            animation.scrollTrigger?.kill();
            animation.revert();
            animations.delete(element);
          }
        }

        root.querySelectorAll<HTMLElement>(motionSelector).forEach(element => {
          if (element.closest('[data-motion-isolated]')) return;
          if (animations.has(element) || element.getClientRects().length === 0) return;

          if (element.hasAttribute('data-scroll-progress')) {
            const animation = gsap.fromTo(element, { scaleX: 0 }, {
              scaleX: 1,
              ease: 'none',
              scrollTrigger: {
                start: 0,
                end: () => Math.max(ScrollTrigger.maxScroll(window), 1),
                scrub: true,
                invalidateOnRefresh: true,
              },
            });
            animations.set(element, animation);
            return;
          }

          if (element.matches(heroLineSelector)) {
            const hero = element.closest<HTMLElement>('[data-motion-hero], .cp-hero');
            if (!hero) return;
            const lineIndex = Array.from(hero.querySelectorAll(heroLineSelector)).indexOf(element);
            const direction = lineIndex % 2 === 0 ? -1 : 1;
            const animation = gsap.to(element, {
              x: direction * (desktop ? 14 : 6),
              y: direction * (desktop ? 6 : 3),
              ease: 'none',
              scrollTrigger: {
                trigger: hero,
                start: 'top top',
                end: 'bottom 12%',
                scrub: .55,
                invalidateOnRefresh: true,
              },
            });
            animations.set(element, animation);
            return;
          }

          // Hero lines own their motion, without a competing heading tween.
          if (element.matches('.cp-hero-name') && element.querySelector(heroLineSelector)) return;

          if (element.hasAttribute('data-parallax')) {
            if (!desktop) return;
            const configuredTravel = Number.parseFloat(element.dataset.parallax || '');
            const hero = element.closest<HTMLElement>('[data-motion-hero], .cp-hero');
            const travel = gsap.utils.clamp(-32, 32, Number.isFinite(configuredTravel) ? configuredTravel : 16);
            const trigger = element.closest<HTMLElement>('[data-parallax-trigger]') || hero || element;
            const rotation = Number(gsap.getProperty(element, 'rotation')) || 0;
            const scale = Number(gsap.getProperty(element, 'scaleX')) || 1;
            const animation = gsap.fromTo(element, { y: 0, rotation, scale }, {
              y: travel,
              rotation,
              scale,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger,
                start: hero ? 'top top' : 'top bottom',
                end: 'bottom top',
                scrub: .7,
                invalidateOnRefresh: true,
              },
            });
            animations.set(element, animation);
            return;
          }

          if (revealed.has(element)) return;

          const isWorkStory = element.hasAttribute('data-work-story');
          if (isWorkStory) {
            const index = Array.from(root.querySelectorAll('[data-work-story]')).indexOf(element);
            const markedParts = element.querySelectorAll<HTMLElement>('[data-story-part]');
            const legacyParts = element.querySelectorAll<HTMLElement>('.cp-story-meta, .cp-story-heading > *, .cp-story-body > *, .cp-story-foot');
            const parts = markedParts.length ? Array.from(markedParts) : legacyParts.length ? Array.from(legacyParts) : Array.from(element.children);
            const animation = gsap.timeline({
              onComplete: () => { revealed.add(element); },
              scrollTrigger: {
                trigger: element,
                start: 'top 96%',
                end: desktop ? 'top 37%' : 'top 48%',
                scrub: desktop ? .6 : .35,
                once: true,
                invalidateOnRefresh: true,
              },
            });
            animation.fromTo(element, {
              y: desktop ? 48 : 24,
              scale: desktop ? .985 : 1,
              rotation: desktop ? (index % 2 === 0 ? .3 : -.3) : 0,
            }, {
              y: 0,
              scale: 1,
              rotation: 0,
              duration: 1,
              ease: 'power1.out',
              immediateRender: false,
            }, 0);
            if (parts.length) animation.fromTo(parts, { y: desktop ? 24 : 14 }, {
              y: 0,
              duration: .64,
              stagger: { amount: .2 },
              ease: 'power2.out',
              immediateRender: false,
            }, .13);
            animations.set(element, animation);
            return;
          }

          let targets: HTMLElement[] = [element];
          if (element.hasAttribute('data-reveal-group')) {
            targets = (Array.from(element.children) as HTMLElement[]).filter(child => !child.closest('[data-motion-isolated]'));
          } else if (element.matches('.cp-section-heading')) {
            const parts = element.querySelectorAll<HTMLElement>(':scope > div > .cp-eyebrow, :scope > div > h2, :scope > p, :scope > .cp-about-star');
            if (parts.length) targets = Array.from(parts);
          } else if (element.matches('.cp-personality-notes')) {
            targets = Array.from(element.children) as HTMLElement[];
          } else if (element.matches('.cp-hero-bottom, .cp-contact-top, .cp-contact-bottom')) {
            targets = Array.from(element.children) as HTMLElement[];
          }
          if (!targets.length) return;
          const animation = gsap.fromTo(targets, { y: desktop ? 30 : 18 }, {
              y: 0,
              duration: .95,
              stagger: targets.length > 1 ? .1 : 0,
              ease: 'power3.out',
              immediateRender: false,
              clearProps: 'transform',
              onComplete: () => { revealed.add(element); },
              scrollTrigger: {
                trigger: element,
                start: 'top 92%',
                once: true,
              },
            });
          animations.set(element, animation);
        });
      };

      // Context.add also owns tweens registered after a React content update.
      const register = () => context.add(registerElements);
      const scheduleRefresh = () => {
        if (!active || disposed) return;
        if (refreshTimer !== undefined) clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => {
          refreshTimer = undefined;
          if (!active || disposed || !root.isConnected) return;
          register();
          ScrollTrigger.refresh();
        }, 140);
      };

      register();

      const hero = root.querySelector<HTMLElement>('[data-motion-hero], .cp-hero');
      const composition = Array.from(root.querySelectorAll<HTMLElement>('[data-pointer-composition]')).find(element => !element.closest('[data-motion-isolated]'));
      const previousPointerX = composition?.style.getPropertyValue('--pointer-x') || '';
      const previousPointerY = composition?.style.getPropertyValue('--pointer-y') || '';
      let pointerFrame = 0;
      let pointerX = 0;
      let pointerY = 0;
      const writePointer = () => {
        pointerFrame = 0;
        composition?.style.setProperty('--pointer-x', pointerX.toFixed(3));
        composition?.style.setProperty('--pointer-y', pointerY.toFixed(3));
      };
      const queuePointer = () => {
        if (!pointerFrame) pointerFrame = requestAnimationFrame(writePointer);
      };
      const movePointer = (event: PointerEvent) => {
        if (event.pointerType === 'touch' || !hero) return;
        const bounds = hero.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        pointerX = gsap.utils.clamp(-1, 1, (event.clientX - bounds.left) / bounds.width * 2 - 1);
        pointerY = gsap.utils.clamp(-1, 1, (event.clientY - bounds.top) / bounds.height * 2 - 1);
        queuePointer();
      };
      const resetPointer = () => { pointerX = 0; pointerY = 0; queuePointer(); };
      const finePointer = Boolean(context.conditions.finePointer) && Boolean(hero && composition);
      if (finePointer) {
        hero?.addEventListener('pointermove', movePointer, { passive: true });
        hero?.addEventListener('pointerleave', resetPointer);
        window.addEventListener('blur', resetPointer);
      }

      const resizeObserver = typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleRefresh)
        : null;
      resizeObserver?.observe(root);

      // Watch node changes rather than animated style attributes.
      const mutationObserver = new MutationObserver(scheduleRefresh);
      mutationObserver.observe(root, { childList: true, subtree: true });
      root.addEventListener('toggle', scheduleRefresh, true);
      root.addEventListener('load', scheduleRefresh, true);
      document.fonts?.ready.then(() => { if (active && !disposed) scheduleRefresh(); });

      return () => {
        active = false;
        if (refreshTimer !== undefined) clearTimeout(refreshTimer);
        resizeObserver?.disconnect();
        mutationObserver.disconnect();
        root.removeEventListener('toggle', scheduleRefresh, true);
        root.removeEventListener('load', scheduleRefresh, true);
        if (pointerFrame) cancelAnimationFrame(pointerFrame);
        if (finePointer) {
          hero?.removeEventListener('pointermove', movePointer);
          hero?.removeEventListener('pointerleave', resetPointer);
          window.removeEventListener('blur', resetPointer);
          if (previousPointerX) composition?.style.setProperty('--pointer-x', previousPointerX);
          else composition?.style.removeProperty('--pointer-x');
          if (previousPointerY) composition?.style.setProperty('--pointer-y', previousPointerY);
          else composition?.style.removeProperty('--pointer-y');
        }
        // MatchMedia reverts the context's animations and their own triggers.
        animations.clear();
      };
    }, root);

    return () => {
      disposed = true;
      media.revert();
    };
  }, [rootRef]);
}
