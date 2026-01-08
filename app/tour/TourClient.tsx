"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import tours from "../../data/toursOverview";
import itineraryStopsByDay from "../../data/itineraries/madrid-2026";
import coordsByName from "../../data/coords/coordsByName.json";
import InlineMap, { type MapPoint } from "../../components/InlineMap";
import DaySidebar from "../../components/DaySidebar";
import ReservationTab from "../../components/reservation/ReservationTab";
import { publishLandingScrollTo } from "../../lib/navigation/intents";
import { safeWebPath, normalizeUrl, tryImageFallback } from "./utils/media";
import { getTourMedia, MediaItem } from "../../lib/domain/media/api";

type ActiveTab = "itinerary" | "reservation";

type MediaFile = { path: string; filename?: string; caption?: string | null };

function extractDayNumberFromFilename(fp: string): number | null {
  try {
    const name = decodeURIComponent(fp.split("/").pop() || "");
    const m = name.match(/(?:dia|day)\s*0*(\d+)/i) || name.match(/^0*(\d+)[_\-\s]/i);
    if (m) return parseInt(m[1], 10);
    return null;
  } catch {
    return null;
  }
}
function resolveNameLocal(nm?: string): [number, number] | null {
  if (!nm) return null;
  try {
    const direct = (coordsByName as any)[nm];
    if (Array.isArray(direct) && direct.length >= 2) return [direct[0], direct[1]];
  } catch {
    // ignore
  }
  return null;
}
function buildStopsForDay(day: number): string[] {
  const entry = (itineraryStopsByDay as any)[day];
  const stops = entry?.paradas;
  return Array.isArray(stops) ? stops : [];
}

function buildMapPointsForDay(day: number): MapPoint[] {
  const stops = buildStopsForDay(day);
  const pts: MapPoint[] = [];
  for (const s of stops) {
    const coords = resolveNameLocal(String(s));
    if (!coords) continue;
    pts.push({ name: String(s), day, coords });
  }
  return pts;
}

function goBackToLanding(router: ReturnType<typeof useRouter>, tourYear?: number) {
  try {
    const target = tourYear === 2027 ? "tour-2027" : "tour-2026";
    try {
      sessionStorage.setItem("landing:lastSection", target);
    } catch {
      // ignore
    }
    try {
      publishLandingScrollTo(target);
    } catch {
      // ignore
    }
    router.replace("/");
  } catch {
    // ignore
  }
}

export default function TourClient({ id }: { id?: string }): JSX.Element {
  const router = useRouter();

  const tour = useMemo(() => tours.find((t) => t.id === id) || null, [id]);
  const stopsPath = tour?.stopsPath || "/MEDIAWEB/TOURS/2026/MADRID TO LISBOA/MAIN TOUR/stops";
  const heroSrc = tour?.cardImage?.replace(/mad26\.jpg$/i, "MAIN TOUR/hero.jpg") || "/MEDIAWEB/TOURS/2026/MADRID TO LISBOA/MAIN TOUR/hero.jpg";
  const tourTitle = tour?.title || "MADRID TO LISBOA";

  const [activeTab, setActiveTab] = useState<ActiveTab>("itinerary");
  const [sectionOpen, setSectionOpen] = useState(true);
  const [selectedDayNumber, setSelectedDayNumber] = useState<number>(1);

  const dayStops = useMemo(() => {
    const out: Record<number, string[]> = {};
    for (let d = 1; d <= 14; d++) out[d] = buildStopsForDay(d);
    return out;
  }, []);

  const [dayFiles, setDayFiles] = useState<Record<number, MediaFile[]>>({});
  const [mediaIndex, setMediaIndex] = useState(0);

  useEffect(() => {
    setMediaIndex(0);
  }, [selectedDayNumber]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // DEPRECATED: fetch directo legacy reemplazado por domain wrapper
        // const res = await fetch("/api/media/list?path=" + encodeURIComponent(stopsPath));
        // ...
        const files: MediaItem[] = await getTourMedia(stopsPath);
        const groups: Record<number, MediaFile[]> = {};
        for (const f of files) {
          const path = f.src || (typeof f === "string" ? f : "");
          if (!path) continue;
          const dn = extractDayNumberFromFilename(path);
          if (!dn || dn < 1 || dn > 99) continue;
          groups[dn] = groups[dn] || [];
          groups[dn].push({
            path,
            caption: typeof f === "object" && f && "caption" in f ? ((f as any).caption ?? null) : null,
          });
        }
        if (!cancelled) setDayFiles(groups);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [stopsPath]);

  const mediaListForDay = useMemo(() => {
    const items = dayFiles[selectedDayNumber] || [];
    const files = items
      .map((x) => safeWebPath(x.path))
      .filter((p) => /\.(jpg|jpeg|png|webp|avif|gif|mp4|mov|webm|heic|heif)$/i.test(p));
    return files;
  }, [dayFiles, selectedDayNumber]);

  const currentMediaSrc = mediaListForDay.length
    ? mediaListForDay[Math.min(mediaIndex, mediaListForDay.length - 1)]
    : null;

  const isImage = (src: string) => /\.(jpg|jpeg|png|webp|avif|gif|heic|heif)$/i.test(src);
  const isVideo = (src: string) => /\.(mp4|mov|webm)$/i.test(src);

  const mapPoints = useMemo(() => buildMapPointsForDay(selectedDayNumber), [selectedDayNumber]);

  // minimal modal sizing refs (kept simple; CSS already has responsive modal rules)
  const headerRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [contentHeightPx, setContentHeightPx] = useState<number | null>(null);
  useEffect(() => {
    function measure() {
      try {
        const modalH = modalRef.current
          ? Math.round(modalRef.current.getBoundingClientRect().height)
          : Math.round(window.innerHeight * 0.92);
        const headerH = headerRef.current ? Math.round(headerRef.current.getBoundingClientRect().height) : 0;
        const contentH = Math.max(240, modalH - headerH);
        setContentHeightPx(contentH);
      } catch {
        setContentHeightPx(null);
      }
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "transparent" }}>
      {/* HERO */}
      <header className="w-full relative">
        <section className="fixed top-0 left-0 right-0 w-full h-screen overflow-hidden" style={{ zIndex: 10 }}>
          <div className="absolute inset-0">
            <img
              src={normalizeUrl(heroSrc)}
              alt="hero"
              className="w-full h-full object-cover"
              onError={(e) => {
                tryImageFallback(e.currentTarget as HTMLImageElement);
              }}
            />
          </div>
          {!sectionOpen && (
            <button
              aria-label="Open tour"
              onClick={() => setSectionOpen(true)}
              className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 p-3 bg-white/10 hover:bg-white/20 rounded-full"
              style={{ animation: "bounceY 2s infinite" }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: "rotate(180deg)" }}>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          )}
        </section>
      </header>

      {/* spacer so modal starts low like before */}
      <div aria-hidden style={{ height: "75vh" }} />

      {/* subtle blur overlay when modal open */}
      {sectionOpen && (
        <div
          className="fixed inset-0"
          style={{
            zIndex: 30,
            pointerEvents: "none",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            backgroundColor: "rgba(255,255,255,0.02)",
          }}
        />
      )}

      {/* MODAL */}
      <main
        className="w-full"
        style={{
          display: sectionOpen ? "block" : "none",
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "100%",
          maxWidth: "100vw",
          height: "99vh",
          zIndex: 80,
        }}
      >
        <div className="mx-auto ui-container responsive-modal" style={{ maxWidth: "1400px", padding: "0 1rem" }}>
          <div
            ref={modalRef}
            className="bg-white/10 rounded-lg shadow-lg overflow-hidden ui-pad-sm ui-edge-offset modal-panel"
            style={{
              display: "flex",
              flexDirection: "column",
              maxHeight: "calc(100vh - 48px)",
              borderRadius: 16,
              margin: "24px auto",
              backgroundColor: "rgba(255,255,255,0.35)",
              backdropFilter: "blur(12px) saturate(120%)",
              WebkitBackdropFilter: "blur(12px) saturate(120%)",
              border: "1px solid rgba(0,0,0,0.06)",
            }}
          >
            {/* header */}
            <div
              ref={headerRef}
              className="w-full bg-white/10 text-black border-b border-gray-200"
              style={{ backgroundColor: "rgba(255,255,255,0.25)", margin: "-12px -12px 0 -12px" }}
            >
              <div className="flex items-stretch">
                <div className="w-1/2 flex items-center justify-center py-2 px-3" style={{ position: "relative" }}>
                  <button
                    aria-label="Back to landing"
                    onClick={() => goBackToLanding(router, tour?.year)}
                    className="absolute left-6 top-1/2 -translate-y-1/2 p-2 text-black bg-transparent"
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 12H6" />
                      <path d="M12 5l-7 7 7 7" />
                    </svg>
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="2" y1="12" x2="22" y2="12" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </svg>
                  </button>

                  <div className="flex gap-2 w-full justify-center">
                    <button
                      onClick={() => setActiveTab("itinerary")}
                      aria-pressed={activeTab === "itinerary"}
                      className={`px-3 py-1 rounded font-semibold ${activeTab === "itinerary" ? "bg-black text-white" : "bg-transparent text-black"}`}
                    >
                      Itinerary
                    </button>
                    <button
                      onClick={() => setActiveTab("reservation")}
                      aria-pressed={activeTab === "reservation"}
                      className={`px-3 py-1 rounded font-semibold ${activeTab === "reservation" ? "bg-black text-white" : "bg-transparent text-black"}`}
                    >
                      Reservation
                    </button>
                  </div>
                </div>

                <div className="w-1/2 py-2 pl-6 pr-3 flex items-center justify-center relative">
                  <div className="absolute left-0 top-0 bottom-0 flex items-stretch justify-center" style={{ width: "1px" }}>
                    <div className="w-px bg-gray-200 h-full" />
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.35)", padding: "4px 14px", borderRadius: 6 }}>
                    <div className="font-normal uppercase tracking-wider text-sm md:text-base truncate" style={{ whiteSpace: "nowrap", maxWidth: "52ch" }}>
                      {tourTitle}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-0 bg-white/10" style={{ flex: "1 1 auto", display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 0, backgroundColor: "transparent" }}>
              <div
                className="h-full w-full modal-scroll"
                style={{
                  minHeight: 0,
                  flex: 1,
                  overflowY: "auto",
                  WebkitOverflowScrolling: "touch",
                  height: typeof contentHeightPx === "number" ? `${contentHeightPx}px` : "100%",
                }}
              >
                {activeTab === "itinerary" ? (
                  <section className="snap-start snap-always h-full min-h-0 flex flex-col" style={{ height: "100%", minHeight: 0, overflow: "hidden" }}>
                    <div className="grid grid-cols-2 h-full min-h-0 w-full gap-3" style={{ height: "100%", minHeight: 0 }}>
                      {/* LEFT: days */}
                      <div className="flex flex-col justify-center items-center min-h-0 h-full overflow-visible">
                        <DaySidebar
                          dayStops={dayStops}
                          selectedDayNumber={selectedDayNumber}
                          onSelectDay={(d) => {
                            if (typeof d === "number") setSelectedDayNumber(d);
                          }}
                          totalDays={14}
                        />
                      </div>

                      {/* RIGHT: media + map */}
                      <div className="grid grid-rows-2 min-h-0 h-full">
                        {/* media */}
                        <div className="row-span-1 h-full min-h-0 w-full bg-white/10 rounded-lg flex items-stretch overflow-hidden">
                          {!currentMediaSrc ? (
                            <div className="flex items-center justify-center h-full text-gray-700 p-6">No media available for this day.</div>
                          ) : (
                            <div className="relative w-full h-full bg-black/5 rounded overflow-hidden flex items-center justify-center">
                              {isImage(currentMediaSrc) ? (
                                <img
                                  src={currentMediaSrc}
                                  alt={`Preview ${mediaIndex + 1}`}
                                  className="block object-cover w-full h-full"
                                  style={{ borderRadius: 8 }}
                                  onError={(e) => tryImageFallback(e.currentTarget as HTMLImageElement)}
                                />
                              ) : isVideo(currentMediaSrc) ? (
                                <video src={currentMediaSrc} controls className="block object-cover w-full h-full" style={{ borderRadius: 8 }} />
                              ) : null}

                              <div className="absolute left-1/2 -translate-x-1/2 bottom-2 flex items-center gap-1 bg-black/70 px-2 py-1 rounded text-xs text-white shadow font-bold">
                                <button
                                  aria-label="Previous media"
                                  onClick={() => setMediaIndex((i) => Math.max(0, i - 1))}
                                  disabled={mediaIndex === 0}
                                  className="px-1 py-0.5 rounded disabled:opacity-40 font-bold"
                                >
                                  
                                </button>
                                <span className="mx-1 select-none font-bold">
                                  {mediaListForDay.length ? mediaIndex + 1 : 0} / {mediaListForDay.length}
                                </span>
                                <button
                                  aria-label="Next media"
                                  onClick={() => setMediaIndex((i) => Math.min(Math.max(0, mediaListForDay.length - 1), i + 1))}
                                  disabled={mediaIndex >= Math.max(0, mediaListForDay.length - 1)}
                                  className="px-1 py-0.5 rounded disabled:opacity-40 font-bold"
                                >
                                  ›
                                </button>
                              </div>
                            </div>
                          )
                        }
                        </div>
                        {/* map */}
                        <div className="row-span-1 h-full min-h-0 w-full bg-white/10 rounded-lg overflow-hidden">
                          <InlineMap
                            hideExploreAround={true}
                            className="w-full h-full"
                            points={mapPoints}
                            activeDay={selectedDayNumber}
                            fit="auto"
                          />
                        </div>
                      </div>
                    </div>
                  </section>
                ) : (
                  <section className="h-full" style={{ minHeight: 320 }}>
                    <ReservationTab tourId={id || ""} tourTitle={tourTitle} />
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

