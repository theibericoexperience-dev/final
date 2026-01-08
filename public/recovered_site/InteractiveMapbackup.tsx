"use client";
import React, { useEffect, useRef, useState } from 'react';
import InlineMap, { InlineMapHandle } from './InlineMap';
import { useMapMaybe } from '../app/providers/MapProvider';

type Props = { open?: boolean; onCloseAction?: () => void };

const IMAGE_SRC = '/MEDIAWEB/TOURS/MADRID TO LISBOA/MAIN TOUR/madrid_tourcard.jpg';

export default function InteractiveMap({ open = false, onCloseAction }: Props) {
  const mapCtx = useMapMaybe();
  const visible = mapCtx ? mapCtx.mapOpen : open;
  const logDiagnostic = mapCtx ? mapCtx.logDiagnostic : (p: any) => { try { fetch('/api/diagnostic', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ts: Date.now(), ...p }) }); } catch (e) { } };

  const inlineMapRef = useRef<InlineMapHandle | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const miniMapRef = useRef<InlineMapHandle | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const tours = [
    { id: 'madrid-lisbon', title: 'Madrid to Lisbon', cardTitle: 'MADRID TO LISBON - EXTREMADURA & ALENTEJO', img: IMAGE_SRC, stopsPath: '/MEDIAWEB/TOURS/MADRID TO LISBOA/MAIN TOUR/stops' },
    { id: 'porto', title: 'Porto & Douro', img: '/MEDIAWEB/TOURS/PORTO/porto_card.jpg', stopsPath: '/MEDIAWEB/TOURS/PORTO/stops' },
    { id: 'porto-galicia', title: 'Porto to Galicia', img: '/MEDIAWEB/TOURS/PORTO-GALICIA/porto_galicia_card.jpg', stopsPath: '/MEDIAWEB/TOURS/PORTO-GALICIA/stops', color: '#999999' },
    { id: 'laos', title: 'Laos Sampler', img: '/MEDIAWEB/TOURS/LAOS/laos_card.jpg', stopsPath: '/MEDIAWEB/TOURS/LAOS/stops' }
  ];

  const [selectedTour, setSelectedTour] = useState<typeof tours[0] | null>(tours[0]);
  const [previewMode, setPreviewMode] = useState(false);
  const [mediaList, setMediaList] = useState<string[]>([]);
  const [dayMediaList, setDayMediaList] = useState<string[]>([]);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [stopPoints, setStopPoints] = useState<number[][]>([]);

  function parseDayTitleFromPath(p: string) {
    try {
      const parts = p.split('/');
      const raw = decodeURIComponent(parts[parts.length - 1] || '');
      const m = raw.match(/^\s*dia\s*0*(\d+)[:_\-\s]?(.*)\.(jpg|jpeg|png|webp|gif|mp4|mov|webm)$/i);
      if (!m) return null;
      const num = parseInt(m[1], 10);
      let rest = (m[2] || '').replace(/[_\-]+/g, ' ').trim();
      if (!rest) rest = '';
      const restUp = rest ? rest.toUpperCase() : '';
      return restUp ? `DAY ${num} - ${restUp}` : `DAY ${num}`;
    } catch (e) { return null; }
  }

  function normalizePlaceKey(raw: string) {
    if (!raw) return '';
    let s = raw.replace(/\.[^.]+$/, '');
    s = s.replace(/[_\-]+/g, ' ').trim();
    s = s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    s = s.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return s;
  }

  const aliasMap: Record<string, string> = {
    Marmol: 'Marble',
    Jerez: 'Jerez de Los Caballeros',
    Setubal: 'Setubal tour',
    Merida: 'Mérida'
  };

  useEffect(() => { logDiagnostic({ level: 'debug', message: 'InteractiveMap mounted', meta: { open } }); }, []);
  useEffect(() => { try { logDiagnostic({ level: 'debug', message: 'InteractiveMap visibility changed', meta: { visible } }); } catch (e) { } }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => { try { inlineMapRef.current && inlineMapRef.current.drawRoutes && inlineMapRef.current.drawRoutes([{ title: 'Tour', points: [] }], { doFit: false }); setMapReady(true); } catch (e) { } }, 120);
    try {
      const src = encodeURI((selectedTour?.img || IMAGE_SRC) as string);
      const img = new Image();
      img.src = src;
      img.onload = () => { try { logDiagnostic({ level: 'info', message: 'interactive-image-preloaded', meta: { src } }); } catch (e) { } };
      img.onerror = () => { try { logDiagnostic({ level: 'warn', message: 'interactive-image-preload-failed', meta: { src } }); } catch (e) { } };
    } catch (e) { }
    return () => clearTimeout(t);
  }, [visible]);

  useEffect(() => { try { if (visible) window.dispatchEvent(new Event('pauseLandingVideo')); else window.dispatchEvent(new Event('resumeLandingVideo')); } catch (e) { try { logDiagnostic({ level: 'warn', message: 'landing-video-control-failed', meta: { err: String(e) } }); } catch (e) { } } }, [visible]);

  async function drawTour(tour: typeof tours[0], opts: { doFit?: boolean } = { doFit: false }) {
    try { await inlineMapRef.current?.drawRoutes?.([{ title: tour.title, points: [], color: (tour as any).color }], opts as any); } catch (e) { try { logDiagnostic({ level: 'error', message: 'drawTour failed', meta: { err: String(e), tour: tour?.id } }); } catch (e) { } }
  }

  useEffect(() => { if (typeof window === 'undefined') return; const ro = new ResizeObserver(() => { try { inlineMapRef.current && inlineMapRef.current.refresh && inlineMapRef.current.refresh(); } catch (e) { } }); if (panelRef.current) ro.observe(panelRef.current); window.addEventListener('orientationchange', () => { try { inlineMapRef.current && inlineMapRef.current.refresh && inlineMapRef.current.refresh(); } catch (e) { } }); return () => { try { ro.disconnect(); } catch (e) { } }; }, []);

  function onImageLoad() { try { inlineMapRef.current && inlineMapRef.current.refresh && inlineMapRef.current.refresh(); } catch (e) { } logDiagnostic({ level: 'info', message: 'interactive-image-loaded', meta: { src: IMAGE_SRC } }); }

  useEffect(() => { if (!visible || previewMode) return; if (selectedTour) drawTour(selectedTour, { doFit: false }); }, [visible, selectedTour, previewMode]);

  useEffect(() => {
    if (!previewMode) return; if (!selectedTour) return; (async () => { try { if (stopPoints && stopPoints.length > 0) { const idx = Math.min(Math.max(0, currentMediaIndex), stopPoints.length - 1); const point = stopPoints[idx]; // use a route title that includes 'tour' so InlineMap will load the tour geojson and also add the stop marker
      await miniMapRef.current?.drawRoutes?.([{ title: 'Tour', points: point ? [point] : [] }], { doFit: true } as any); } else { await miniMapRef.current?.drawRoutes?.([{ title: 'Tour', points: [] }], { doFit: true } as any); } } catch (e) { try { logDiagnostic({ level: 'error', message: 'miniMap draw failed', meta: { err: String(e) } }); } catch (e) { } } })();
  }, [previewMode, mediaList, selectedTour]);

  useEffect(() => { if (!previewMode) return; if (!selectedTour) return; if (!stopPoints || stopPoints.length === 0) return; (async () => { try { const idx = Math.min(Math.max(0, currentMediaIndex), stopPoints.length - 1); const point = stopPoints[idx]; if (point) await miniMapRef.current?.drawRoutes?.([{ title: 'Tour', points: [point] }], { doFit: true } as any); } catch (e) { try { logDiagnostic({ level: 'error', message: 'miniMap recenter failed', meta: { err: String(e) } }); } catch (e) { } } })(); }, [currentMediaIndex, previewMode, stopPoints, selectedTour]);

  const activeMedia = previewMode ? (dayMediaList.length > 0 ? dayMediaList : mediaList) : mediaList;

  useEffect(() => { if (!activeMedia) return; if (currentMediaIndex >= activeMedia.length) { setCurrentMediaIndex(Math.max(0, activeMedia.length - 1)); } }, [activeMedia, currentMediaIndex]);

  const shouldRender = Boolean(visible);
  if (!shouldRender) return null;

  return (
    <div id="interactiveMapModal" onClick={() => onCloseAction?.()} className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60">
      <div onClick={(e) => e.stopPropagation()} className="relative w-[98vw] max-w-[1600px] h-[72vh] bg-white rounded-2xl shadow-lg overflow-hidden flex" style={{ minHeight: 300 }}>

        {/* Close button (small X) in modal top-right (transparent bg) */}
        <button aria-label="Close modal" onClick={(e) => { e.stopPropagation(); onCloseAction?.(); }} className="absolute top-3 right-3 z-50 p-1.5 rounded-full bg-transparent text-gray-700 hover:bg-white/5">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>

  <div ref={panelRef} className="w-[360px] min-w-[260px] py-4 px-6 border-l bg-white flex flex-col items-center justify-center">
          <div className="w-full max-w-full h-[60vh] flex flex-col overflow-hidden">
            <div className="flex-none p-3">
              <div className="rounded-xl overflow-hidden relative h-36 sm:h-40 md:h-44 bg-gray-100">
                <img ref={imgRef} src={encodeURI(selectedTour?.img || IMAGE_SRC)} key={encodeURI(selectedTour?.img || IMAGE_SRC)} alt={selectedTour?.title || 'Tour'} onLoad={onImageLoad} onError={(e) => { try { logDiagnostic({ level: 'error', message: 'interactive-thumb-load-error', meta: { src: selectedTour?.img || IMAGE_SRC } }); } catch (_) { } }} loading="eager" className="w-full h-full object-cover block" />
                <div className="absolute top-0 left-0 right-0 p-0 pointer-events-none z-10">{/* title/actions moved below */}</div>

                {/* moved shopping cart inside image wrapper so it doesn't overlap the modal close X */}
                <div className="absolute left-3 bottom-3 z-20">
                  <button aria-label="Add to cart" className="p-2 rounded-full bg-white/80 shadow">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-shopping-cart"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
                  </button>
                </div>
              </div>

              <div className="mt-3 px-1 z-20">
                <h3 className="text-black text-lg font-semibold">{(selectedTour as any)?.cardTitle ? ((selectedTour as any).cardTitle.replace(/_/g, '-')) : (selectedTour?.title)}</h3>
                <div className="w-full mt-2 flex gap-2">
                <button onClick={async () => {
                  try {
                    const baseRaw = (selectedTour?.stopsPath || '').replace(/^\/+/, '');
                    const res = await fetch(`/api/media/list?path=${encodeURIComponent(baseRaw)}`);
                    if (res.ok) {
                      const j = await res.json();
                      if (j && j.ok && Array.isArray(j.files) && j.files.length > 0) {
                        const files = j.files.slice().sort((a: string, b: string) => { const ia = a.match(/\.(mp4|mov|webm)$/i) ? 1 : 0; const ib = b.match(/\.(mp4|mov|webm)$/i) ? 1 : 0; return ia - ib; });
                        let dayFiles = files.filter((fp: string) => { try { const seg = decodeURIComponent(fp.split('/').pop() || ''); return /^\s*dia\s*\d+/i.test(seg); } catch (e) { return false; } }).slice();
                        dayFiles.sort((a: string, b: string) => { try { const sa = decodeURIComponent(a.split('/').pop() || ''); const sb = decodeURIComponent(b.split('/').pop() || ''); const ma = sa.match(/^\s*dia\s*0*(\d+)/i); const mb = sb.match(/^\s*dia\s*0*(\d+)/i); const na = ma ? parseInt(ma[1], 10) : 0; const nb = mb ? parseInt(mb[1], 10) : 0; return na - nb; } catch (e) { return 0; } });
                        setMediaList(files);
                        setDayMediaList(dayFiles);
                        const pts: number[][] = [];
                        dayFiles.forEach((fp: string) => {
                          try {
                            const seg = decodeURIComponent(fp.split('/').pop() || '');
                            const after = seg.replace(/^\s*dia\s*0*\d+[_\-]?/i, '').replace(/\.[^.]+$/, '');
                            const key = normalizePlaceKey(after);
                            let mapped = (aliasMap as any)[key] || key;
                            const localCoords: Record<string, number[]> = { 'Marble': [38.7667, -7.3], 'Setubal tour': [38.5244, -8.8942] };
                            let c: number[] | undefined;
                            try { const Lmap = (window as any).__coordsByName as any; if (Lmap && Lmap[mapped]) c = Lmap[mapped]; } catch (e) { }
                            if (!c) c = localCoords[mapped] || undefined;
                            if (!c) {
                              try { const Lmap2 = (window as any).L && (window as any).L.__coordsByName; if (Lmap2 && Lmap2[mapped]) c = Lmap2[mapped]; } catch (e) { }
                            }
                            if (!c) {
                              try { const globalMap = (window as any).__globalCoordsByName as any; if (globalMap && globalMap[mapped]) c = globalMap[mapped]; } catch (e) { }
                            }
                            if (!c && typeof (window as any).coordsByName === 'object') c = (window as any).coordsByName[mapped];
                            if (!c && typeof (window as any).__coordsByName === 'object') c = (window as any).__coordsByName[mapped];
                            if (c) pts.push(c);
                          } catch (e) { }
                        });
                        setStopPoints(pts);
                        setCurrentMediaIndex(0);
                        if (dayFiles.length > 0) setPreviewMode(true);
                        try { logDiagnostic({ level: 'info', message: 'preview-list', meta: { count: files.length, sample: files.slice(0, 5) } }); } catch (e) { }
                        return;
                      } else { try { logDiagnostic({ level: 'warn', message: 'preview-list-empty', meta: { tour: selectedTour?.id } }); } catch (e) { } }
                    } else { try { logDiagnostic({ level: 'warn', message: 'preview-fetch-nonok', meta: { status: res.status, url: res.url } }); } catch (e) { } }
                  } catch (e) { try { logDiagnostic({ level: 'error', message: 'preview-list-failed', meta: { err: String(e), tour: selectedTour?.id } }); } catch (e) { } }
                  setMediaList([]); setCurrentMediaIndex(0); setPreviewMode(false);
                }} className="flex-1 px-3 py-2 bg-blue-600 text-white rounded">Preview</button>
                <button className="flex-1 px-3 py-2 bg-white text-black border rounded">Open</button>
              </div>
            </div>

            </div>
            {/* Bottom selector: limited height so content fits without creating large gaps */}
            <div className="p-3 overflow-auto max-h-[30vh]">
            <div className="space-y-3">
              {tours.map((t) => (
                <button key={t.id} onClick={() => { setSelectedTour(t); setPreviewMode(false); drawTour(t, { doFit: false }); }} className={`w-full p-3 text-left rounded ${selectedTour?.id === t.id ? 'ring-2 ring-blue-300 bg-blue-50' : 'bg-white border'}`}>
                  <div className="font-medium">{t.title}</div>
                </button>
              ))}
            </div>
            </div>
          </div>
        </div>

        {/* Main area (right) - either map or media when previewing (moved) */}
        <div className="flex-1 min-w-0 p-4 flex items-center justify-center bg-gray-50 relative">
          {!previewMode ? (
            <div className="w-full max-w-[1100px] h-[60vh] max-h-full rounded-2xl overflow-hidden relative mx-auto">
              <InlineMap ref={inlineMapRef} />
              {!mapReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/60 z-40">
                  <div className="text-sm text-gray-700">Cargando mapa…</div>
                </div>
              )}
            </div>
          ) : (
            <div className="w-full max-w-[1100px] h-[60vh] bg-black relative flex items-center justify-center mx-auto rounded-2xl overflow-hidden">
              {activeMedia && activeMedia.length > 0 ? (
                <div className="w-full h-full relative rounded-2xl overflow-hidden">
                  {/* Title white on top */}
                  <div className="absolute left-0 right-0 top-0 p-3 pointer-events-none z-30">
                    <div className="text-white text-lg font-semibold drop-shadow">{parseDayTitleFromPath(activeMedia[currentMediaIndex] || '') || ''}</div>
                  </div>

                  {/* Media */}
                  {(activeMedia[currentMediaIndex] || '').toLowerCase().endsWith('.mp4') ? (
                    <video className="w-full h-full object-cover" src={activeMedia[currentMediaIndex]} controls autoPlay onError={(e) => { try { logDiagnostic({ level: 'error', message: 'media-load-error', meta: { src: activeMedia[currentMediaIndex], tag: 'video' } }); } catch (_) { } }} />
                  ) : (
                    <img src={activeMedia[currentMediaIndex]} className="w-full h-full object-cover" onError={(e) => { try { logDiagnostic({ level: 'error', message: 'media-load-error', meta: { src: activeMedia[currentMediaIndex], tag: 'img' } }); } catch (_) { } }} />
                  )}

                  {/* Navigation arrows placed at mid-height of each lateral edge */}
                  <button aria-label="Previous day" onClick={() => { if (currentMediaIndex > 0) setCurrentMediaIndex(i => i - 1); }} className="absolute left-3 top-1/2 -translate-y-1/2 p-3 rounded-full z-40" style={{ background: 'transparent' }}>
                    <svg className={`w-10 h-10 text-white`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" stroke="white" /></svg>
                  </button>
                  <button aria-label="Next day" onClick={() => { if (currentMediaIndex < (activeMedia.length - 1)) setCurrentMediaIndex(i => i + 1); }} className="absolute right-3 top-1/2 -translate-y-1/2 p-3 rounded-full z-40" style={{ background: 'transparent' }}>
                    <svg className={`w-10 h-10 text-white`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 6l6 6-6 6" stroke="white" /></svg>
                  </button>

                  {/* mini-map in bottom-right */}
                  <div className="absolute right-4 bottom-4 w-64 h-44 rounded-lg overflow-hidden border shadow-lg bg-white z-50">
                    <InlineMap ref={miniMapRef} />
                  </div>
                </div>
              ) : (
                <div className="text-white">No media available</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

