// Force rebuild
"use client";
// useState and useEffect are used via React.* to avoid duplicate identifier errors
import Header from '../components/Header';
import { useLandingSectionsController } from './landing/controllers/useLandingSectionsController';
import VideoSequence from '../components/VideoSequence';
import { usePageEntryAnimation } from './providers/PageTransitionProvider';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Button from '../components/ui/Button';
import TourGrid from '../components/TourGrid';
import HeroScrollArrow from '../components/HeroScrollArrow';

function Page() {
  const router = useRouter();
  // Reemplazado por controller
  // const landingRef = React.useRef<HTMLDivElement | null>(null);
  const {
    activeSectionId,
    goTo,
    scrollerRef,
    showHeader,
    showHeroButtons,
    showSectionOverlay,
    showFloatingX,
    onWheel,
    onSectionClick,
  } = useLandingSectionsController();
  const [heroCovered, setHeroCovered] = useState(false);
  const touchStartY = React.useRef<number | null>(null);

  // NOTE: Header/buttons/overlay/X visibility + wheel/click snapping are centralized
  // in the landing sections controller to keep this page "clean".

  // NOTE: El observer anterior se eliminó porque introducía contradicciones
  // (podía forzar showHeader=true aunque 2026/2027 estuvieran visibles).
  usePageEntryAnimation(scrollerRef, 'landing');

  const handleOpenPanel = React.useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    try {
      // Keep this page decoupled from the global map provider.
    } catch (e) {}
    router.push('/panel');
  }, [router]);

  // Scroll intents + restore are now centralized in the landing sections controller.

  React.useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const tour2026 = scroller.querySelector('#tour-2026') as HTMLElement | null;
    const tour2027 = scroller.querySelector('#tour-2027') as HTMLElement | null;

    scroller.addEventListener('wheel', onWheel, { passive: false });
    tour2026?.addEventListener('click', onSectionClick);
    tour2027?.addEventListener('click', onSectionClick);

    return () => {
      scroller.removeEventListener('wheel', onWheel);
      tour2026?.removeEventListener('click', onSectionClick);
      tour2027?.removeEventListener('click', onSectionClick);
    };
  }, [scrollerRef, onWheel, onSectionClick]);

  return (
    <>
      {/* Fixed background video always present under the landing content */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }} aria-hidden>
        <VideoSequence className="w-full h-full object-cover" />
      </div>
      <div
        className={`landing-header-transition${showHeader ? ' landing-header-visible' : ''}`}
        style={{
          zIndex: 100,
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          pointerEvents: showHeader ? 'auto' : 'none',
        }}
      >
        <Header transparent />
      </div>
      {/* Botón flotante X */}
      <button
        className={`floating-x-btn${showFloatingX ? ' floating-x-visible' : ''}`}
        aria-label="Volver al inicio"
        style={{
          position: 'fixed',
          top: 'calc(100vh * 0.12)', // más cerca de la sección
          right: '6vw', // más pegado al contenido
          zIndex: 1200,
          background: 'none',
          border: 'none',
          borderRadius: '50%',
          width: 62,
          height: 62,
          display: showFloatingX ? 'flex' : 'none',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          opacity: showFloatingX ? 1 : 0,
          transition: 'opacity 0.4s',
          pointerEvents: showFloatingX ? 'auto' : 'none',
        }}
        onClick={() => {
          goTo('hero-section');
        }}
      >
        <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="27" y1="9" x2="9" y2="27" />
          <line x1="9" y1="9" x2="27" y2="27" />
        </svg>
      </button>
      <main
  ref={scrollerRef}
        className="relative min-h-screen landing-main"
        style={{
          position: 'relative',
          zIndex: 20,
          height: '100vh',
          overflowY: 'auto',
          scrollSnapType: 'y mandatory',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {/* Overlay oscuro global para secciones 2026 y 2027 */}
        {showSectionOverlay && (
          <div
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              width: '100vw',
              height: '100vh',
              background: 'rgba(0,0,0,0.25)',
              pointerEvents: 'none',
              zIndex: 1000,
              transition: 'background 300ms ease',
            }}
            aria-hidden
          ></div>
        )}
        {/* HERO SECTION */}
        <section
          id="hero-section"
          style={{
            minHeight: '100vh',
            scrollSnapAlign: 'start',
            position: 'relative',
            scrollSnapStop: 'always',
          }}
        >
          {/* hero section left intentionally empty because the video is fixed as background */}
          {/* overlay that will progressively hide or darken the hero when heroCovered is true */}
          <div
            id="hero-overlay"
            style={{
              position: 'absolute',
              inset: 0,
              background: heroCovered ? 'rgba(0,0,0,0.25)' : 'transparent',
              pointerEvents: 'none',
              transition: 'background 300ms ease',
            }}
            data-covered={heroCovered}
          ></div>
          {/* overlay central con botones visibles sobre el video */}
          <div
            className={`hero-overlay fixed inset-0 z-[99] flex items-start justify-center pointer-events-none hero-buttons-anim${showHeroButtons ? ' hero-buttons-visible' : ''}`}
          >
            <div className="flex flex-row gap-48 mt-40 pointer-events-auto">
              <Button
                id="landing-open-map-btn"
                aria-label="Scroll to 2026 section"
                onClick={() => {
                  goTo('tour-2026');
                }}
                size="lg"
                className="gap-2 border border-white/20 bg-transparent shadow-none hover:bg-white/5"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="feather feather-globe"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                <span className="sr-only">Open map</span>
              </Button>
              <Button
                id="landing-open-user-btn"
                aria-label="Open user panel"
                onClick={handleOpenPanel}
                size="lg"
                className="gap-2 border border-white/20 bg-transparent shadow-none hover:bg-white/5"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="feather feather-user"
                >
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <span className="sr-only">Open user panel</span>
              </Button>
            </div>
          </div>
          {/* mini user icon solo visible cuando tour section está activa (body.tour-visible) */}
          <button
            onClick={handleOpenPanel}
            aria-label="Open user panel"
            className="mini-user-icon fixed top-4 right-4 z-[100] border border-white/20 bg-black/70 rounded-full p-2 shadow-lg transition-all duration-300"
            style={{ display: 'none' }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="feather feather-user text-white"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </button>
          <style>{`
            body.tour-visible .mini-user-icon { display: block !important; }
          `}</style>
        </section>
        {/* TOUR 2026 SECTION */}
        <section
          id="tour-2026"
          style={{
            minHeight: '100vh',
            scrollSnapAlign: 'start',
            scrollSnapStop: 'always',
            background: 'transparent',
          }}
        >
          <div>
            <HeroScrollArrow targetId="tour-grid" />
            <TourGrid />
          </div>
        </section>
        {/* TOUR 2027 SECTION */}
        <section
          id="tour-2027"
          style={{
            minHeight: '100vh',
            scrollSnapAlign: 'start',
            scrollSnapStop: 'always',
            background: 'transparent',
          }}
        >
          <div>
            <TourGrid />
          </div>
        </section>
        {/* InteractiveMap is mounted persistently in layout via MapProvider; control via context */}
      </main>
      <style>{`
        .floating-x-btn {
          opacity: 0;
          pointer-events: none;
          transform: scale(0.85) translateY(60px);
          transition: opacity 0.4s cubic-bezier(.4,0,.2,1), transform 0.5s cubic-bezier(.4,0,.2,1);
        }
        .floating-x-visible {
          opacity: 1 !important;
          pointer-events: auto !important;
          transform: scale(1) translateY(0) !important;
        }
        .landing-header-transition {
          opacity: 0;
          pointer-events: none;
          transform: translateY(-40px);
          transition: opacity 0.5s cubic-bezier(.4,0,.2,1), transform 0.5s cubic-bezier(.4,0,.2,1);
          z-index: 100;
        }
        .landing-header-visible {
          opacity: 1;
          pointer-events: auto;
          transform: translateY(0);
        }
        .hero-buttons-anim {
          opacity: 0;
          pointer-events: none;
          transform: translateY(-40px);
          transition: opacity 0.5s cubic-bezier(.4,0,.2,1), transform 0.5s cubic-bezier(.4,0,.2,1);
        }
        .hero-buttons-visible {
          opacity: 1;
          pointer-events: auto;
          transform: translateY(0);
        }
        #hero-overlay { z-index: 9999; transition: background 500ms ease, opacity 500ms ease; }
        #hero-overlay[data-covered="true"] {
          background: #000;
          opacity: 1;
          pointer-events: none;
        }
        #hero-overlay[data-covered="false"] { background: transparent; opacity: 0; pointer-events: none; }
        .landing-header-transition:not(.landing-header-visible) + main .hero-overlay { opacity: 0; pointer-events: none; transition: opacity 300ms ease; }
      `}</style>
    </>
  );
}

export default Page;
