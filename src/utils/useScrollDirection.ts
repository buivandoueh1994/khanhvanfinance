import { useState, useEffect, useRef, useCallback } from 'react';

interface UseScrollDirectionOptions {
  /** ID of the bottom contact form section so floating buttons hide when form is in view */
  contactSectionId?: string;
  /** Minimum scrollY before header/floating widgets are allowed to auto-hide */
  topSafeZone?: number;
  /** Downward scroll distance (px) required to trigger hiding */
  hideThreshold?: number;
  /** Upward scroll distance (px) required to reveal (higher prevents thumb-lift micro-rebound) */
  revealThreshold?: number;
}

export function useScrollDirection({
  contactSectionId,
  topSafeZone = 96,
  hideThreshold = 28,
  revealThreshold = 36,
}: UseScrollDirectionOptions = {}) {
  const [scrolled, setScrolled] = useState(false);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [contactInView, setContactInView] = useState(false);

  const scrolledRef = useRef(false);
  const hiddenRef = useRef(false);
  const lastScrollYRef = useRef(0);
  const downAccumRef = useRef(0);
  const upAccumRef = useRef(0);
  const suppressUntilRef = useRef(0);
  const tickingRef = useRef(false);

  const setScrolledSafe = (next: boolean) => {
    if (scrolledRef.current !== next) {
      scrolledRef.current = next;
      setScrolled(next);
    }
  };

  const setHiddenSafe = (next: boolean) => {
    if (hiddenRef.current !== next) {
      hiddenRef.current = next;
      setHiddenOnScroll(next);
    }
  };

  /** Call when clicking an in-header anchor pill so smooth anchor jump keeps nav visible briefly */
  const suppressAutoHide = useCallback((durationMs = 950) => {
    suppressUntilRef.current = Date.now() + durationMs;
    downAccumRef.current = 0;
    upAccumRef.current = 0;
    if (hiddenRef.current) {
      hiddenRef.current = false;
      setHiddenOnScroll(false);
    }
  }, []);

  // Zero-reflow IntersectionObserver for contact section visibility (never calls getBoundingClientRect on scroll)
  useEffect(() => {
    if (typeof window === 'undefined' || !contactSectionId) return;
    const contactEl = document.getElementById(contactSectionId);
    if (!contactEl || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setContactInView(visible);
      },
      { rootMargin: '0px 0px -90px 0px', threshold: 0.05 }
    );

    observer.observe(contactEl);
    return () => observer.disconnect();
  }, [contactSectionId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastScrollYRef.current = Math.max(0, window.scrollY);

    const update = () => {
      tickingRef.current = false;
      const rawY = window.scrollY;
      // Ignore negative iOS Safari top rubber-band bounce
      const currentY = Math.max(0, rawY);

      setScrolledSafe(currentY > 20);

      // Always keep header visible inside top safe zone or during anchor-jump grace window
      if (currentY <= topSafeZone || Date.now() < suppressUntilRef.current) {
        setHiddenSafe(false);
        downAccumRef.current = 0;
        upAccumRef.current = 0;
        lastScrollYRef.current = currentY;
        return;
      }

      const delta = currentY - lastScrollYRef.current;
      lastScrollYRef.current = currentY;

      // Ignore tiny sub-pixel / iOS momentum tail jitter
      if (Math.abs(delta) < 1.5) return;

      if (delta > 0) {
        downAccumRef.current += delta;
        upAccumRef.current = 0;
        if (downAccumRef.current >= hideThreshold) {
          setHiddenSafe(true);
        }
      } else {
        upAccumRef.current += Math.abs(delta);
        downAccumRef.current = 0;
        if (upAccumRef.current >= revealThreshold) {
          setHiddenSafe(false);
        }
      }
    };

    const onScroll = () => {
      if (!tickingRef.current) {
        tickingRef.current = true;
        window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [topSafeZone, hideThreshold, revealThreshold]);

  return {
    scrolled,
    hiddenOnScroll,
    contactInView,
    suppressAutoHide,
  };
}
