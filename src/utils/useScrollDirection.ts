import { useState, useEffect, useRef, useCallback } from 'react';

interface UseScrollDirectionOptions {
  /** ID of the bottom contact form section so floating buttons hide when form is in view */
  contactSectionId?: string;
  /** Minimum scrollY before header/floating widgets are allowed to auto-hide */
  topSafeZone?: number;
  /** Downward scroll distance (px) required to trigger hiding */
  hideThreshold?: number;
  /** Upward scroll distance (px) required to immediately reveal */
  revealThreshold?: number;
}

export function useScrollDirection({
  contactSectionId,
  topSafeZone = 84,
  hideThreshold = 16,
  revealThreshold = 10,
}: UseScrollDirectionOptions = {}) {
  const [scrolled, setScrolled] = useState(false);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [contactInView, setContactInView] = useState(false);

  const lastScrollYRef = useRef(0);
  const downAccumRef = useRef(0);
  const upAccumRef = useRef(0);
  const suppressUntilRef = useRef(0);
  const tickingRef = useRef(false);

  /** Call when clicking an in-header anchor pill so smooth anchor jump keeps nav visible briefly */
  const suppressAutoHide = useCallback((durationMs = 850) => {
    suppressUntilRef.current = Date.now() + durationMs;
    setHiddenOnScroll(false);
    downAccumRef.current = 0;
    upAccumRef.current = 0;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastScrollYRef.current = Math.max(0, window.scrollY);

    const update = () => {
      tickingRef.current = false;
      const rawY = window.scrollY;
      // Ignore negative iOS Safari top rubber-band bounce
      const currentY = Math.max(0, rawY);
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );

      setScrolled(currentY > 20);

      // Check if contact section is visible in viewport
      if (contactSectionId) {
        const contactEl = document.getElementById(contactSectionId);
        if (contactEl) {
          const rect = contactEl.getBoundingClientRect();
          const inView =
            rect.top < window.innerHeight - 90 && rect.bottom > 120;
          setContactInView(inView);
        }
      }

      // Always keep header visible inside top safe zone or during anchor-jump grace window
      if (currentY <= topSafeZone || Date.now() < suppressUntilRef.current) {
        setHiddenOnScroll(false);
        downAccumRef.current = 0;
        upAccumRef.current = 0;
        lastScrollYRef.current = currentY;
        return;
      }

      // Ignore iOS Safari bottom rubber-band bounce so footer doesn't flap header
      if (maxScroll > 0 && currentY >= maxScroll - 28) {
        lastScrollYRef.current = currentY;
        return;
      }

      const delta = currentY - lastScrollYRef.current;
      lastScrollYRef.current = currentY;

      if (Math.abs(delta) < 1) return;

      if (delta > 0) {
        downAccumRef.current += delta;
        upAccumRef.current = 0;
        if (downAccumRef.current >= hideThreshold) {
          setHiddenOnScroll(true);
        }
      } else {
        upAccumRef.current += Math.abs(delta);
        downAccumRef.current = 0;
        if (upAccumRef.current >= revealThreshold) {
          setHiddenOnScroll(false);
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
  }, [contactSectionId, topSafeZone, hideThreshold, revealThreshold]);

  return {
    scrolled,
    hiddenOnScroll,
    contactInView,
    suppressAutoHide,
  };
}
