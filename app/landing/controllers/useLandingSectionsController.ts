/**
 * useLandingSectionsController
 *
 * Central controller for landing sections navigation and state.
 *
 * API:
 * - activeSectionId: string | null
 * - goTo: (id: string) => void
 * - goNext: () => void
 * - goPrev: () => void
 * - scrollerRef: React.RefObject<HTMLElement>
 * - registerSection?: (id: string) => React.RefObject<HTMLElement> (optional, for future React-ish section registration)
 */
import { useRef, useState, useEffect, useCallback } from 'react';
import { subscribeLandingScrollTo } from '@/lib/navigation/intents';

export interface UseLandingSectionsController {
  activeSectionId: string | null;
  goTo: (id: string) => void;
  goNext: () => void;
  goPrev: () => void;
  scrollerRef: React.RefObject<HTMLElement>;
  // Landing UI state derived from section navigation
  showHeader: boolean;
  showHeroButtons: boolean;
  showSectionOverlay: boolean;
  showFloatingX: boolean;
  onWheel: (e: WheelEvent) => void;
  onSectionClick: (e: MouseEvent) => void;
  // Optional future API:
  // registerSection?: (id: string) => React.RefObject<HTMLElement>;
}

export function useLandingSectionsController(): UseLandingSectionsController {
  const scrollerRef = useRef<HTMLElement>(null);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  const [showHeader, setShowHeader] = useState(true);
  const [showHeroButtons, setShowHeroButtons] = useState(true);
  const [showSectionOverlay, setShowSectionOverlay] = useState(false);
  const [showFloatingX, setShowFloatingX] = useState(false);
  const floatingXTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Latch to keep header visible during section transitions (matches prior landing behavior).
  const heroSnapLatchUntil = useRef<number>(0);

  // IDs of sections in landing
  const sectionIds = ['hero-section', 'tour-2026', 'tour-2027'];

  const goTo = useCallback((id: string) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const target = scroller.querySelector(`#${id}`) as HTMLElement | null;
    if (target) target.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Keep landing UI state in sync with the active section.
  useEffect(() => {
    const heroIsActive = activeSectionId === 'hero-section';
    const is2026 = activeSectionId === 'tour-2026';
    const is2027 = activeSectionId === 'tour-2027';

    const latchActive = Date.now() < heroSnapLatchUntil.current;
    const show = heroIsActive || latchActive;
    setShowHeader(show);
    setShowHeroButtons(show);

    if (is2026 || is2027) {
      setShowSectionOverlay(true);
      if (floatingXTimeout.current) clearTimeout(floatingXTimeout.current);
      floatingXTimeout.current = setTimeout(() => setShowFloatingX(true), 1000);
    } else {
      setShowSectionOverlay(false);
      if (floatingXTimeout.current) clearTimeout(floatingXTimeout.current);
      setShowFloatingX(false);
    }

    return () => {
      if (floatingXTimeout.current) {
        clearTimeout(floatingXTimeout.current);
        floatingXTimeout.current = null;
      }
    };
  }, [activeSectionId]);

  // Find closest section to viewport center
  const findClosestSectionId = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return null;
    const sections = sectionIds
      .map(id => scroller.querySelector(`#${id}`) as HTMLElement | null)
      .filter(Boolean) as HTMLElement[];
    if (!sections.length) return null;
    let currentIndex = 0;
    let minDist = Math.abs(sections[0].getBoundingClientRect().top);
    for (let i = 1; i < sections.length; i++) {
      const dist = Math.abs(sections[i].getBoundingClientRect().top);
      if (dist < minDist) {
        minDist = dist;
        currentIndex = i;
      }
    }
    return sectionIds[currentIndex];
  };

  // Update activeSectionId on scroll
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const onScroll = () => {
      const closestId = findClosestSectionId();
      setActiveSectionId(closestId);
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    // Initial sync
    onScroll();
    return () => scroller.removeEventListener('scroll', onScroll);
  }, [scrollerRef.current]);

  // Centralized: external scroll intents + session restore.
  useEffect(() => {
    const unsubscribe = subscribeLandingScrollTo(({ id }) => {
      if (id) goTo(id);
    });

    // on mount, check sessionStorage
    try {
      const saved = sessionStorage.getItem('landing:lastSection');
      if (saved) goTo(saved);
    } catch (e) {}

    return () => unsubscribe();
  }, [goTo]);

  const goPrev = useCallback(() => {
    if (!activeSectionId) return;
    const idx = sectionIds.indexOf(activeSectionId);
    if (idx <= 0) return;
    goTo(sectionIds[idx - 1]);
  }, [activeSectionId, goTo]);

  const goNext = useCallback(() => {
    if (!activeSectionId) return;
    const idx = sectionIds.indexOf(activeSectionId);
    if (idx < 0 || idx === sectionIds.length - 1) return;
    goTo(sectionIds[idx + 1]);
  }, [activeSectionId, goTo]);

  const onWheel = useCallback((e: WheelEvent) => {
    const THRESHOLD = 8;
    if (Math.abs(e.deltaY) < THRESHOLD) return;
    // Prevent default to keep the scroll-snap behavior deterministic.
    e.preventDefault();
    if (e.deltaY > 0) {
      goNext();
    } else if (e.deltaY < 0) {
      // If we're returning from tours back to hero, keep header visible while snapping.
      if (activeSectionId === 'tour-2026' || activeSectionId === 'tour-2027') {
        heroSnapLatchUntil.current = Date.now() + 700;
      }
      goPrev();
    }
  }, [activeSectionId, goNext, goPrev]);

  const onSectionClick = useCallback((e: MouseEvent) => {
    // Only when in 2026/2027.
    if (!(activeSectionId === 'tour-2026' || activeSectionId === 'tour-2027')) return;
    // Click outside cards/year => back to hero.
    const target = e.target as any;
    const card = target?.closest?.('.tour-card');
    const year = target?.closest?.('.tour-year');
    if (!card && !year) {
      goTo('hero-section');
    }
  }, [activeSectionId, goTo]);

  return {
    activeSectionId,
    goTo,
    goNext,
    goPrev,
    scrollerRef,
    showHeader,
    showHeroButtons,
    showSectionOverlay,
    showFloatingX,
    onWheel,
    onSectionClick,
  };
}
