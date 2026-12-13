import { useEffect, useRef, useState } from 'react';
import { resolvePageBackground } from '../data/pageBackgrounds';

/**
 * Full-viewport interactive backdrop layer combining:
 * - Page-specific background photography with smooth load transition & subtle breathing zoom
 * - GPU-accelerated scroll & desktop pointer micro-parallax (without React re-renders)
 * - Animated purple-indigo readability overlay & floating ambient light orbs
 * - Respects prefers-reduced-motion automatically
 */
export default function InteractiveBackground({ bodyClass = '' }) {
  const { key, image, position, variant } = resolvePageBackground(bodyClass);
  const containerRef = useRef(null);
  const [loadedSrc, setLoadedSrc] = useState('');

  // Preload current background image so route changes fade smoothly
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.src = image;
    if (img.complete) {
      setLoadedSrc(image);
    } else {
      img.onload = () => {
        if (!cancelled) setLoadedSrc(image);
      };
      img.onerror = () => {
        if (!cancelled) setLoadedSrc(image);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [image]);

  // Lightweight rAF scroll & pointer parallax (skipped when reduced motion is preferred)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (motionQuery.matches) return undefined;

    let rafId = 0;
    let scrollY = window.scrollY || 0;
    let targetPx = 0;
    let targetPy = 0;
    let spotX = 50;
    let spotY = 30;

    const commit = () => {
      rafId = 0;
      const scrollShift = -Math.min(48, scrollY * 0.08);
      el.style.setProperty('--skl-scroll-y', `${scrollShift.toFixed(1)}px`);
      el.style.setProperty('--skl-px', `${targetPx.toFixed(1)}px`);
      el.style.setProperty('--skl-py', `${targetPy.toFixed(1)}px`);
      el.style.setProperty('--skl-spot-x', `${spotX.toFixed(1)}%`);
      el.style.setProperty('--skl-spot-y', `${spotY.toFixed(1)}%`);
    };

    const scheduleCommit = () => {
      if (!rafId) rafId = window.requestAnimationFrame(commit);
    };

    const onScroll = () => {
      scrollY = window.scrollY || 0;
      scheduleCommit();
    };

    const onPointerMove = (e) => {
      if (!pointerQuery.matches) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = e.clientX / w - 0.5;
      const ny = e.clientY / h - 0.5;
      targetPx = -nx * 22;
      targetPy = -ny * 16;
      spotX = (e.clientX / w) * 100;
      spotY = (e.clientY / h) * 100;
      scheduleCommit();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    scheduleCommit();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [key]);

  const isReady = loadedSrc === image;

  return (
    <div
      ref={containerRef}
      className={`skl-interactive-bg skl-bg-variant-${variant}`}
      data-bg-page={key}
      aria-hidden="true"
    >
      <div className="skl-bg-parallax">
        <div
          className={`skl-bg-photo${isReady ? ' is-loaded' : ''}`}
          style={{
            backgroundImage: `url("${image}")`,
            backgroundPosition: position,
          }}
        />
      </div>
      <div className="skl-bg-gradient" />
      <div className="skl-bg-spotlight" />
      <div className="skl-bg-particles">
        <span className="skl-bg-orb skl-orb-1" />
        <span className="skl-bg-orb skl-orb-2" />
        <span className="skl-bg-orb skl-orb-3" />
        <span className="skl-bg-orb skl-orb-4" />
        <span className="skl-bg-orb skl-orb-5" />
      </div>
    </div>
  );
}
