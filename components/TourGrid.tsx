"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import tours, { TourOverview } from '../data/toursOverview';
import { publishLandingScrollTo } from '../lib/navigation/intents';

function getMediacardForTour(tour: TourOverview) {
  const lc = (tour.id || '').toLowerCase();
  const title = (tour.title || '').toLowerCase();
  const mapping: Record<string, string> = {
    'madrid': '/MEDIAWEB/TOURS/mediacards/madrid.webp',
    'porto': '/MEDIAWEB/TOURS/mediacards/porto.jpg',
    'porto & galicia': '/MEDIAWEB/TOURS/mediacards/porto.jpg',
    'laos': '/MEDIAWEB/TOURS/mediacards/laos.jpg',
    'australia': '/MEDIAWEB/TOURS/mediacards/australia.jpg',
    'new zealand': '/MEDIAWEB/TOURS/mediacards/australia.jpg',
    'lofo': '/MEDIAWEB/TOURS/mediacards/lofotensummer.webp',
    'lofoten': '/MEDIAWEB/TOURS/mediacards/lofotensummer.webp',
    'lofotensummer': '/MEDIAWEB/TOURS/mediacards/lofotensummer.webp'
  };

  for (const key of Object.keys(mapping)) {
    if (lc.includes(key) || title.includes(key)) return mapping[key];
  }

  // Fallbacks: prefer a compact mediacard if present, else use tour.cardImage, else placeholder
  return tour.cardImage || '/MEDIAWEB/placeholder.jpg';
}

function formatStartDate(s?: string) {
  if (!s) return '';
  const parts = s.split('-');
  if (parts.length < 2) return s;
  const month = parseInt(parts[1], 10);
  const year = parts[0];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mname = months[Math.max(0, Math.min(11, month - 1))] || '';
  return `${mname} ${year}`;
}

export default function TourGrid({ isModal = false, onCardClickAction }: { isModal?: boolean, onCardClickAction?: () => void } = {}) {
  const onCardClickHandler = onCardClickAction;
  // Tours por año para el modal
  const tours2026 = tours.filter((t) => t.year === 2026);
  const tours2027 = tours.filter((t) => t.year === 2027);
  // Nota: 2027 usa el mismo render por filas que 2026 para mantener el centrado visual.

  // Renderizado del modal
  function renderModal() {
    return (
      <>
        {/* 2026 */}
        <div id="tour-2026" className="flex flex-col items-center justify-center w-full" style={{height:'100vh', minHeight:'100vh', width:'100vw', maxWidth:'none', marginBottom: 0, paddingTop: 0}}>
          <div className="relative flex flex-col items-center justify-center w-full h-full" style={{overflow: 'visible', padding: 0, minHeight: '400px', height: '100vh', maxWidth:'1200px', margin:'0 auto'}}>
            <span
              aria-hidden
              className="pointer-events-none select-none absolute left-1/2 font-extrabold z-0"
              style={{
                top: '60%',
                transform: 'translate(-50%, -50%)',
                position: 'absolute',
                display: 'block',
                width: 'auto',
                textAlign: 'center',
                fontSize: 'clamp(12rem, 30vw, 36rem)',
                lineHeight: 1,
                letterSpacing: '-0.04em',
                color: '#000',
                WebkitTextFillColor: '#000',
                WebkitTextStroke: '1px #9CA3AF',
                userSelect: 'none',
                willChange: 'transform, opacity',
                backfaceVisibility: 'hidden',
                WebkitFontSmoothing: 'antialiased',
                overflow: 'visible',
                minWidth: 0,
                left: '50%',
                pointerEvents: 'none',
                zIndex: 0
              }}
            >
              2026
            </span>
            <div className="relative w-full z-10 flex flex-col gap-8 items-center justify-center" style={{minHeight:'400px', justifyContent:'center', position:'relative'}}>
              {Array.from({length: Math.ceil(tours2026.length / 3)}).map((_, rowIdx) => (
                <div key={rowIdx} className="flex flex-row justify-center gap-10 w-full">
                  {tours2026.slice(rowIdx * 3, rowIdx * 3 + 3).map((t) => renderCard(t, { forceSingleLine: true }))}
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* 2027 */}
        <div id="tour-2027" className="flex flex-col items-center justify-center w-full" style={{height:'100vh', minHeight:'100vh', width:'100vw', maxWidth:'none', marginBottom: 0, paddingTop: 0}}>
          <div className="relative flex flex-col items-center justify-center w-full h-full" style={{overflow: 'visible', padding: 0, minHeight: '400px', height: '100vh', maxWidth:'1200px', margin:'0 auto'}}>
            <span
              aria-hidden
              className="pointer-events-none select-none absolute left-1/2 font-extrabold z-0"
              style={{
                top: '60%',
                transform: 'translate(-50%, -50%)',
                position: 'absolute',
                display: 'block',
                width: 'auto',
                textAlign: 'center',
                fontSize: 'clamp(12rem, 30vw, 36rem)',
                lineHeight: 1,
                letterSpacing: '-0.04em',
                color: '#000',
                WebkitTextFillColor: '#000',
                WebkitTextStroke: '1px #9CA3AF',
                userSelect: 'none',
                willChange: 'transform, opacity',
                backfaceVisibility: 'hidden',
                WebkitFontSmoothing: 'antialiased',
                overflow: 'visible',
                minWidth: 0,
                left: '50%',
                pointerEvents: 'none',
                zIndex: 0
              }}
            >
              2027
            </span>
            <div className="relative w-full z-10 flex flex-col gap-8 items-center justify-center" style={{minHeight:'400px', justifyContent:'center', position:'relative'}}>
              {Array.from({length: Math.ceil(tours2027.length / 3)}).map((_, rowIdx) => (
                <div key={rowIdx} className="flex flex-row justify-center gap-10 w-full">
                  {tours2027.slice(rowIdx * 3, rowIdx * 3 + 3).map((t) => renderCard(t, { forceSingleLine: true }))}
                </div>
              ))}
              {/* visually-hidden small label retained for accessibility */}
              <span className="sr-only">2027</span>
            </div>
          </div>
        </div>
        {/* Custom Tours button */}
        <div className="flex justify-center mt-10">
          <a
            href="/panel?tourCreatorOpen=1"
            className="px-8 py-4 rounded-full bg-gradient-to-r from-black via-gray-800 to-black text-white text-xl font-semibold shadow-lg border-2 border-white/80 hover:scale-105 hover:bg-white/10 transition-all duration-300"
            style={{letterSpacing: '0.04em'}}>
            Custom Tours
          </a>
        </div>
      </>
    );
  }
  // Helper para mostrar título corto
  function getShortTitle(title: string) {
    if (title.toLowerCase().includes('new zealand') && title.toLowerCase().includes('australia')) {
      return 'AUSTRALIA & NEW ZEALAND';
    }
    return title;
  }

  function renderCard(t: TourOverview, opts?: { forceSingleLine?: boolean }) {
    const forceSingle = !!opts?.forceSingleLine;
    return (
      <Link key={t.id} href={`/tour/${t.id}`} prefetch={false} legacyBehavior>
        <a
          className="group relative z-0 inline-block"
          onClick={(e) => {
            try {
              // Recordar la sección de origen (tour-2026 / tour-2027)
              const sectionId = `tour-${t.year}`;
              try { sessionStorage.setItem('landing:lastSection', sectionId); } catch (err) { /* ignore */ }
              // Emitir evento para que el landing pueda reaccionar si está escuchando
              try { publishLandingScrollTo(sectionId); } catch (err) { /* ignore */ }
            } catch (err) {}
            if (onCardClickHandler) onCardClickHandler();
          }}
        >
          <div className="relative rounded-2xl bg-white/5 border border-white/10 transition-transform duration-300 transform-gpu group-hover:-translate-y-2"
            style={{
              overflow: 'visible',
              aspectRatio: '1/1',
              width: 260,
              height: 260,
              minWidth: 220,
              minHeight: 220
            }}>
            <Image
              src={getMediacardForTour(t)}
              alt={t.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 45vw, 23vw"
              className="object-cover rounded-2xl"
              unoptimized
            />
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-black/20 via-black/10 to-black/60" />
            <div className="absolute left-4 bottom-4 right-4 text-white">
              <h4
                className={
                  forceSingle
                    ? 'font-semibold leading-tight w-full'
                    : 'font-semibold leading-tight w-full'
                }
                style={forceSingle
                  ? {
                      whiteSpace: 'nowrap',
                      overflow: 'visible',
                      textOverflow: 'clip',
                      lineHeight: 1.1,
                      wordBreak: 'normal',
                      letterSpacing: getShortTitle(t.title) === 'AUSTRALIA & NEW ZEALAND' ? '-0.01em' : undefined,
                      width: '100%',
                      minWidth: 0,
                      maxWidth: '100%',
                      display: 'block',
                      marginBottom: '0.1em',
                      fontSize: '0.65rem',
                    }
                  : {
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      lineHeight: 1.1,
                      wordBreak: 'normal',
                      letterSpacing: getShortTitle(t.title) === 'AUSTRALIA & NEW ZEALAND' ? '-0.01em' : undefined,
                      width: '100%',
                      minWidth: 0,
                      maxWidth: '100%',
                      display: 'block',
                      marginBottom: '0.1em',
                    }
                }
              >
                {getShortTitle(t.title)}
              </h4>
              {t.startDate && (
                <p
                  className="text-xs font-bold text-white/90 w-auto"
                  style={forceSingle
                    ? {
                        whiteSpace: 'nowrap',
                        overflow: 'visible',
                        textOverflow: 'clip',
                        width: 'auto',
                        minWidth: 0,
                        maxWidth: 'none',
                        display: 'block',
                        margin: 0,
                      }
                    : {
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        width: '100%',
                        minWidth: 0,
                        maxWidth: '100%',
                        display: 'block',
                        margin: 0,
                      }
                  }
                >
                  {formatStartDate((t as any).startDate)}
                </p>
              )}
            </div>
          </div>
        </a>
      </Link>
    );
  }
  function renderLanding() {
    const years = [2026, 2027];
    return (
      <>
        {years.map((year) => {
          const yearTours = tours.filter((t) => t.year === year);
          return (
            <div
              key={year}
              id={`tour-${year}`}
              className="mb-16 relative landing-section flex items-center justify-center"
              style={{
                minHeight: '100vh',
                scrollSnapAlign: 'start',
                scrollSnapStop: 'always',
                position: 'relative',
                overflow: 'visible',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {/* Giant year behind cards (for both 2026 and 2027) */}
              <span
                aria-hidden
                className="pointer-events-none select-none absolute left-1/2 font-extrabold z-0"
                style={{
                  display: 'block',
                  width: 'auto',
                  textAlign: 'center',
                  fontSize: 'clamp(12rem, 30vw, 36rem)',
                  lineHeight: 1,
                  letterSpacing: '-0.04em',
                  color: '#000',
                  WebkitTextFillColor: '#000',
                  WebkitTextStroke: '1px #9CA3AF',
                  top: year === 2026 ? '50%' : '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {year}
              </span>
              {/* visually-hidden year label for accessibility */}
              <h3 className="sr-only">{year}</h3>
              <div className="flex flex-row flex-wrap justify-center gap-12 relative z-10" style={{overflow: 'visible'}}>
                {yearTours.length ? (
                  yearTours.map((t) => (
                    <Link
                      key={t.id}
                      href={`/tour/${t.id}`}
                      className="group relative z-0 inline-block"
                      onClick={(e) => {
                        try {
                          const sectionId = `tour-${t.year}`;
                          try { sessionStorage.setItem('landing:lastSection', sectionId); } catch (err) { /* ignore */ }
                          try { publishLandingScrollTo(sectionId); } catch (err) { /* ignore */ }
                        } catch (err) { }
                        if (onCardClickHandler) onCardClickHandler();
                      }}
                    >
                      <div className="relative rounded-2xl bg-white/5 border border-white/10 transition-transform duration-300 transform-gpu group-hover:-translate-y-2"
                        style={{
                          overflow: 'visible',
                          aspectRatio: '1/1',
                          width: 260,
                          height: 260,
                          minWidth: 220,
                          minHeight: 220
                        }}>
                        <Image
                          src={getMediacardForTour(t)}
                          alt={t.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 45vw, 23vw"
                          className="object-cover rounded-2xl"
                          unoptimized
                        />
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-black/20 via-black/10 to-black/60" />
                        <div className="absolute left-4 bottom-4 right-4 text-white">
                          <h4 className="text-xl font-bold leading-tight" style={{ whiteSpace: 'normal', overflow: 'visible', textOverflow: 'initial', lineHeight: 1.1, wordBreak: 'break-word' }}>{getShortTitle(t.title)}</h4>
                          {t.startDate && <p className="mt-2 text-base font-bold text-white/90">{formatStartDate((t as any).startDate)}</p>}
                        </div>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="text-white/60">No tours listed for {year}</div>
                )}
              </div>
            </div>
          );
        })}
      </>
    );
  }

  // Main render
  return (
    <section id="tour-grid" className={`relative ${isModal ? 'pt-0 pb-0' : ''} z-30 flex flex-col items-center justify-center`}>
      <div className="mx-auto max-w-6xl px-4 w-full flex flex-col items-center justify-center">
        {isModal ? renderModal() : renderLanding()}
      </div>
    </section>
  );
}
