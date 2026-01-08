"use client";
import Image from 'next/image';
import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import HistoryContent from '../../components/HistoryContent';
import EcosystemContent from '../../components/EcosystemContent';
import Button from '../../components/ui/Button';
import { useRouter } from 'next/navigation';
import { behindYears, yearsList } from '../../data/behindYears';
import { PortalChevrons } from './components/PortalChevrons';
import { BehindHeader } from './components/BehindHeader';
import { useBehindIntroTransition } from './hooks/useBehindIntroTransition';
import { useBehindInkPlayback } from './hooks/useBehindInkPlayback';
import { useBehindModalChevrons } from './hooks/useBehindModalChevrons';

export default function HistoriaPage() {
  const router = useRouter();
  const [isHeaderOpaque, setIsHeaderOpaque] = useState(false);
  const [phase, setPhase] = useState<'intro' | 'hero' | 'modal'>('intro');
  const inkRef = useRef<HTMLVideoElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  // single combined modal that switches between 'history' and 'ecosystem'
  const [showBehindModal, setShowBehindModal] = useState(false);
  const [behindView, setBehindView] = useState<'history' | 'ecosystem'>('history');
  const [bigYear, setBigYear] = useState<number | null>(null);
  const [modalConfig, setModalConfig] = useState<{ background: 'ink' | 'hero' | 'transparent'; mediaAutoplay?: boolean; view?: 'history' | 'ecosystem' }>({ background: 'ink', mediaAutoplay: false, view: 'history' });
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [disabledPrevGlobal, setDisabledPrevGlobal] = useState(false);
  const [disabledNextGlobal, setDisabledNextGlobal] = useState(false);
  const [historyPage, setHistoryPage] = useState<number>(0);
  const [showOver, setShowOver] = useState(false);

  // convenience booleans for view checks (used in tab rendering)
  const isHistory = behindView === 'history';
  const isEcosystem = behindView === 'ecosystem';

  // Modal-specific years sequence: treat 2021-2022 as a single combined view and omit 2022
  const modalYears = yearsList.filter((y) => Number(y) !== 2022);

  useBehindInkPlayback({ phase, inkRef });
  useBehindIntroTransition(phase, setPhase, inkRef);

  const { arrowStyles } = useBehindModalChevrons({
    showBehindModal,
    behindView,
    bigYear,
    modalRef,
    router,
  });

  useEffect(() => {
    const onState = (e: any) => {
      try { setDisabledPrevGlobal(Boolean(e.detail && e.detail.disabledPrev)); setDisabledNextGlobal(Boolean(e.detail && e.detail.disabledNext)); } catch (er) {}
    };
    window.addEventListener('historyState', onState as EventListener);
    return () => window.removeEventListener('historyState', onState as EventListener);
  }, []);

  // Listen to yearSelected events from HistoryContent to show the big year in the modal
  useEffect(() => {
    const onYear = (e: any) => {
      try { if (e && e.detail) setBigYear(Number(e.detail)); } catch (er) {}
    };
    window.addEventListener('yearSelected', onYear as EventListener);
    return () => window.removeEventListener('yearSelected', onYear as EventListener);
  }, []);

  // Chevrons disabled state + navigation are centralized in useBehindModalChevrons.

  useEffect(() => {
    // when phase flips to hero, ensure the hero element is fully scrolled into view
    if (phase === 'hero' && typeof window !== 'undefined') {
      try {
        setTimeout(() => {
          try {
            if (heroRef.current && typeof heroRef.current.scrollIntoView === 'function') {
              heroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            // small nudge to make sure we land exactly on a whole viewport boundary
            setTimeout(() => {
              try {
                const y = Math.round(window.scrollY / window.innerHeight) * window.innerHeight;
                window.scrollTo({ top: y, behavior: 'auto' });
              } catch (e) {}
            }, 300);
          } catch (e) {}
        }, 40);
      } catch (e) {}
    }
  }, [phase]);

  return (
    <main className="min-h-screen bg-black" style={{ scrollBehavior: 'smooth' }}>
      <BehindHeader isHeaderOpaque={isHeaderOpaque} />

      <section className="relative min-h-screen flex items-center justify-center pt-32">
        {/* Intro overlay (InkBleedIntro) - show first when visiting /behind */}
        {(phase === 'intro' || phase === 'modal') && (
          <div id="inkIntro" className={`absolute inset-0 ${showBehindModal ? 'z-30 bg-transparent' : 'z-40 bg-black'}`}>
            <video
              ref={inkRef}
              id="inkVideo"
              className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-200 opacity-100`}
              autoPlay muted playsInline loop
            >
              <source src="/MEDIAWEB/BEHIND/tinta-behind-background.webm" type="video/webm" />
              <source src="/MEDIAWEB/BEHIND/tinta-behind-background.mp4" type="video/mp4" />
            </video>

            <div className={`absolute inset-0 ${showBehindModal ? 'z-10' : 'z-50'} pointer-events-none`}>
              {/* Tag slightly closer to top */}
              <div style={{ position: 'absolute', top: '12%', left: '50%', transform: 'translateX(-50%)' }} className="pointer-events-none">
                <div className="tag mb-2 uppercase text-gray-200 text-4xl tracking-wider font-semibold">5 years in the making</div>
              </div>

              {/* Logo and button centered in the middle of the viewport */}
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} className="pointer-events-auto text-center">
                <div className="logo text-8xl font-extrabold tracking-tight mb-4 text-gray-200" style={{ transform: 'translateY(-120px)' }}>IBERO</div>
                {phase === 'intro' && (
                <div className="-mt-4">
                  <button
                    onClick={() => { setPhase('hero'); try { if (inkRef.current) { inkRef.current.pause(); } } catch (e) {} }}
                    className={`px-6 py-2 rounded-full border-[0.5px] font-semibold text-gray-200 border-gray-200 bg-transparent`}
                  >
                    START
                  </button>
                </div>
                )}
                {/* Stats block centered above IBERO (same centered container). */}
                    <div style={{ position: 'absolute', left: '50%', top: '6%', transform: 'translateX(-50%)' }} className="pointer-events-auto z-30 text-center">
                      <div style={{ width: '70vw', maxWidth: 960 }} className="mx-auto">
                        <div className="flex items-center justify-center gap-8 whitespace-nowrap">
                          <span className="text-xs md:text-sm text-gray-200 font-bold uppercase">+1000 CUSTOMERS SERVED</span>
                          <span className="text-xs md:text-sm text-gray-200 font-bold uppercase">GROUP TRAVEL REIMAGINED</span>
                          <span className="text-xs md:text-sm text-gray-200 font-bold uppercase">+25 COUNTRIES TRAVELED</span>
                        </div>
                      </div>
                    </div>
              </div>
            </div>
          </div>
        )}
  {/* Hero section (hidden during intro). When in 'hero' or 'modal' phase show hero image without dark overlay */}
  <div ref={heroRef} className={`absolute inset-0 transition-all duration-700 ease-[cubic-bezier(.2,.9,.22,1)] ${phase === 'intro' ? 'opacity-0 translate-y-8 pointer-events-none' : 'opacity-100 translate-y-0'}`} style={{ transitionProperty: 'opacity, transform' }}>
          <Image
            src="/MEDIAWEB/BEHIND/herobehidwrittten.jpeg"
            alt="IBERO Historia - Haruna"
            fill
            className="object-cover"
            priority
          />
          {/* no dark overlay in hero */}
        </div>

        <div className="absolute top-1/4 right-8 text-right z-10">
          <div className="text-white max-w-sm">
          </div>
        </div>

        

        {/* removed hero year label (was shown before opening modal) */}

  {/* two centered buttons in middle of viewport; hidden during intro */}
        <div style={{ position: 'absolute', top: '14vh', left: '50%', transform: 'translate(-50%, 0)' }} className={`z-50 transition-opacity ${phase === 'intro' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => {
                  // set tab and open modal
                  setBehindView('history');
                  setModalConfig({ background: 'hero', mediaAutoplay: true, view: 'history' });
                  requestAnimationFrame(() => { setShowBehindModal(true); });
                }}
                aria-pressed={behindView === 'history'}
                className={`px-6 py-3 rounded-full font-semibold border ${behindView === 'history' ? 'border-gray-900 bg-transparent text-white' : 'border-white/30 text-white bg-transparent hover:bg-white/5'}`}>
                History
              </button>
              <button
                onClick={() => {
                  setBehindView('ecosystem');
                  setModalConfig({ background: 'hero', mediaAutoplay: true, view: 'ecosystem' });
                  requestAnimationFrame(() => { setShowBehindModal(true); });
                }}
                aria-pressed={behindView === 'ecosystem'}
                className={`px-6 py-3 rounded-full font-semibold border ${behindView === 'ecosystem' ? 'border-gray-900 bg-transparent text-white' : 'border-white/30 text-white bg-transparent hover:bg-white/5'}`}>
                Ecosystem
              </button>
            </div>
        </div>

        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-center">
          <div className="w-6 h-6 border-l-transparent border-r-transparent border-t-2 border-white transform rotate--25 animate-bounce" />
        </div>
      </section>

      {/* Removed lower descriptive content as requested. Hero block will be shown after intro */}

      {showBehindModal && (
    <div onClick={(e) => { try { if ((e.target as Element) && (e.target as Element).closest && (e.target as Element).closest('[data-no-close]')) { return; } } catch (err) {} setShowBehindModal(false); }} className={`fixed inset-0 z-[9999] flex items-center justify-center bg-transparent p-6 pointer-events-auto`}>
  <div ref={modalRef} data-behind-modal onClick={(e) => e.stopPropagation()} className={`bg-white w-full max-w-5xl max-h-[90vh] overflow-auto rounded-lg shadow-lg relative`}>
            <button onClick={() => { setShowBehindModal(false); }} className="absolute right-4 top-4 text-black rounded-full w-10 h-10 flex items-center justify-center" aria-label="Cerrar" data-no-close>✕</button>
            {/* modal tabs centered at top (moved slightly higher and bold) */}
            
  <div className="p-6">
                {/* Tabs are controlled by the hero-level buttons; modal content will reflect `behindView` */}
                <div>
                  {behindView === 'history' ? (
                    <div>
                      <HistoryContent initialYear={bigYear ?? 2021} mediaAutoplay={Boolean(modalConfig.mediaAutoplay)} />
                    </div>
                  ) : (
                    <div>
                      <EcosystemContent mediaAutoplay={Boolean(modalConfig.mediaAutoplay)} />
                    </div>
                  )}
                </div>
              </div>
          </div>

          {/* Small floating tabs outside the modal, centered above it */}
          <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[10000] pointer-events-auto">
            <div className="flex gap-2 justify-center">
              <button
                data-no-close
                onClick={() => { setBehindView('history'); setModalConfig((m) => ({ ...m, view: 'history' })); }}
                aria-pressed={isHistory}
                className={`px-3 py-2 rounded-md text-sm font-semibold border ${isHistory ? 'border-gray-900 bg-gray-900 text-white' : 'border-white/30 text-white bg-transparent hover:bg-white/5'}`}>
                History
              </button>
              <button
                data-no-close
                onClick={() => { setBehindView('ecosystem'); setModalConfig((m) => ({ ...m, view: 'ecosystem' })); }}
                aria-pressed={isEcosystem}
                className={`px-3 py-2 rounded-md text-sm font-semibold border ${isEcosystem ? 'border-gray-900 bg-gray-900 text-white' : 'border-white/30 text-white bg-transparent hover:bg-white/5'}`}>
                Ecosystem
              </button>
            </div>
          </div>

          {/* PortalChevrons handles arrow controls */}
        </div>
      )}

      {showBehindModal && <PortalChevrons leftStyle={arrowStyles?.left} rightStyle={arrowStyles?.right} />}

      <footer className="bg-black text-white py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-4 md:mb-0">
              <p className="text-sm">
                © 2023 IBERO TOURS. Todos los derechos reservados.
              </p>
            </div>
            <div className="flex gap-4">
              <Link href="/privacy" className="text-sm">
                Política de privacidad
              </Link>
              <Link href="/terms" className="text-sm">
                Términos y condiciones
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
