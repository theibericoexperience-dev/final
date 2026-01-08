
import React, { useState, useEffect } from 'react';

export type DaySidebarProps = {
  mode?: 'vertical' | 'horizontal';
  className?: string;
  totalDays?: number;
  selectedDayNumber?: number | null;
  panelInnerHeight?: number;
  dayStops?: Record<number, any>;
  onSelectDay?: (day: number | null) => void;
  onPrev?: () => void;
  onNext?: () => void;
  onGeneralPrev?: () => void;
  onGeneralNext?: () => void;
  showHeader?: boolean;
  showOnlyHeader?: boolean;
  gridCols?: number;
  gridRows?: number;
  collapsedRows?: number; // number of rows to show when collapsed (default 2)
};

export function DaySidebar(props: DaySidebarProps) {
  const {
    className = '',
    totalDays = 14,
    selectedDayNumber = null,
    dayStops = {},
    onSelectDay,
    showHeader = true,
    showOnlyHeader = false,
  gridCols = 5,
    gridRows,
    panelInnerHeight,
    collapsedRows = 2
  } = props;

  // show all days by default
  const [expanded, setExpanded] = useState(true);
  // Track which day (if any) is flipped to show activities. Only that card will flip.
  const [flippedDay, setFlippedDay] = useState<number | null>(null);
  // If true, all day cards are flipped to show activities
  const [flippedAll, setFlippedAll] = useState(false);
  const [extensionsVisible, setExtensionsVisible] = useState(false);
  const [activitiesByDay, setActivitiesByDay] = useState<Record<number, string[]>>({});

  const ACTIVITY_POOL = [
    'HISTORIC WALKING TOUR',
    'CULTURAL DISCOVERIES',
    'GASTRONOMIC ACTIVITIES',
    'OWN LEISURE & RELAX',
    'EASY HIKE',
    'BOAT TOUR'
  ];

  const EXTENSIONS = [
    { title: 'BARCELONA & TARRAGONA', days: 5, when: 'PREVIOUS TO TOUR' },
    { title: 'LISBON & AZORES', days: 8, when: 'AFTER THE TOUR' },
    { title: 'SPAIN EASTER CELEBRATIONS', days: 7, when: 'AFTER THE TOUR' },
    { title: 'EASTER + AZORES', days: 11, when: 'AFTER THE TOUR' }
  ];

  // persistent deterministic assignment of 2 activities per day
  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      const key = `ibero_activities_by_day_v1:${window.location.pathname || 'default'}`;
      const existing = window.localStorage.getItem(key);
      if (existing) {
        try { setActivitiesByDay(JSON.parse(existing)); return; } catch (e) { /* fallthrough */ }
      }
      const generated: Record<number, string[]> = {};
      const seedBase = (window.location.pathname || '') + '::activities';
      function hash(s: string) {
        let h = 2166136261 >>> 0;
        for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
        return h;
      }
      for (let d = 1; d <= totalDays; d++) {
        const h = hash(seedBase + '::' + d);
        const idx1 = h % ACTIVITY_POOL.length;
        let idx2 = ((h >>> 8) % ACTIVITY_POOL.length);
        if (idx2 === idx1) idx2 = (idx2 + 1) % ACTIVITY_POOL.length;
        let picks = [ACTIVITY_POOL[idx1], ACTIVITY_POOL[idx2]];
        // ensure OWN LEISURE & RELAX appears for days 5-7
        if (d >= 5 && d <= 7) {
          if (!picks.includes('OWN LEISURE & RELAX')) picks[1] = 'OWN LEISURE & RELAX';
        }
        generated[d] = picks;
      }
      try { window.localStorage.setItem(key, JSON.stringify(generated)); } catch (e) {}
      setActivitiesByDay(generated);
    } catch (e) {}
  }, [totalDays]);

  const days = Array.from({ length: totalDays }, (_, i) => i + 1);
  // Fixed grid: 5 columns x 4 rows = 20 slots maximum
  const cols = gridCols || 5; // default to 5 columns
  const rows = gridRows || 4; // default to 4 rows
  const TARGET_VISIBLE = cols * rows; // 20 by default

  // Count reserved toggle slots: ACTIVITIES and EXTENSIONS toggles occupy slots too
  const RESERVED_TOGGLES = 2; // activities + extensions toggles
  const extensionCardsCount = extensionsVisible ? EXTENSIONS.length : 0;

  // Available slots for day cards after reserving space for toggles and extension cards
  const availableForDays = Math.max(0, TARGET_VISIBLE - RESERVED_TOGGLES - extensionCardsCount);
  const visibleDaysCount = Math.min(totalDays, availableForDays);

  // Compute per-card height in px when panelInnerHeight is provided so cards can be taller
  const GAP_PX = 8; // gap-2 -> 8px
  const headerPx = showHeader ? 40 : 8; // space for header area
  const outerPaddingPx = 8; // breathing room
  let cardHeightPx: number | undefined = undefined;
  if (panelInnerHeight && typeof panelInnerHeight === 'number') {
    // Reserve a small safety margin (-2px) to avoid rounding/box-model clipping
    const available = Math.max(0, panelInnerHeight - headerPx - outerPaddingPx - 2);
    const totalGaps = Math.max(0, (rows - 1) * GAP_PX);
    const per = Math.floor((available - totalGaps) / rows);
    // Prefer a larger, more comfortable minimum card height so rows occupy
    // more of the available vertical space. Do not aggressively shave pixels
    // here — rely on clamping instead so we don't accidentally underflow.
    cardHeightPx = Math.max(120, Math.min(360, per));
  }

  // Common card style: ensure all cards have identical height.
  // Use a slightly larger fallback so cards look roomier when measurement
  // is not yet available.
  const COMMON_CARD_HEIGHT_PX = cardHeightPx ?? 140;
  const commonCardStyle = { height: `${COMMON_CARD_HEIGHT_PX}px`, minHeight: COMMON_CARD_HEIGHT_PX, maxHeight: COMMON_CARD_HEIGHT_PX, overflow: 'hidden' } as React.CSSProperties;

  // Determine whether to center the grid content vertically within the provided panelInnerHeight.
  const totalGapsGrid = Math.max(0, (rows - 1) * GAP_PX);
  const totalGridHeight = rows * COMMON_CARD_HEIGHT_PX + totalGapsGrid;
  const containerInnerHeight = panelInnerHeight && typeof panelInnerHeight === 'number' ? Math.max(0, (panelInnerHeight as number) - 8) : null;
  const alignContentValue = containerInnerHeight && containerInnerHeight > totalGridHeight ? 'center' : 'stretch';

  if (showOnlyHeader) {
    return (
      <div className={className}>
        <div className="text-lg font-bold text-center mb-2">Itinerary Days</div>
      </div>
    );
  }
  return (
    <div
      className={className}
      style={panelInnerHeight ? { height: panelInnerHeight, minHeight: 120, overflow: 'visible', display: 'flex', flexDirection: 'column' } : { height: '100%', minHeight: 0, overflow: 'visible', display: 'flex', flexDirection: 'column' }}
    >
      {showHeader && (
        <div className="flex items-center justify-between mb-2">
          <div className="text-lg font-bold text-center w-full">Itinerary Days</div>
          {/* Botón 'Show less' eliminado */}
        </div>
      )}
      {/* The grid should always fill the available height, never scroll, and always show all rows. */}
      <div
        className="flex-1 min-h-0"
        style={{
          height: '100%',
          minHeight: 0,
          overflow: 'visible',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'stretch',
        }}
      >
        <div
          className={`grid gap-2 h-full day-grid`}
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, ${COMMON_CARD_HEIGHT_PX}px)`,
            alignContent: alignContentValue as any,
            height: '100%',
            minHeight: 0,
            overflow: 'visible',
            ['--common-card-height' as any]: `${COMMON_CARD_HEIGHT_PX}px`
          }}
        >
              {days.slice(0, visibleDaysCount).map((day, mapIdx) => {
              const idx = mapIdx;
        const frontStops = (dayStops[day] && Array.isArray(dayStops[day]) ? dayStops[day] : dayStops[day]?.paradas || []);
        const activities = activitiesByDay[day] || [];
        const isFlippedLocal = flippedDay === day;
        // stagger delay per card for flip animation (forward and reverse)
        const maxDelay = Math.min(120, (visibleDaysCount - 1) * 40);
        const delayMs = Math.min(120, idx * 40);
        let appliedDelay = 0;
        if (flippedAll) appliedDelay = delayMs;
        else if (isFlippedLocal) appliedDelay = 0;
        else appliedDelay = maxDelay - delayMs;
          return (
            <div
              key={day}
              role="button"
              tabIndex={0}
              className={`relative rounded-lg text-[11px] transition-all duration-150 cursor-pointer focus:outline-none flex`}
                style={Object.assign({ padding: 0, boxSizing: 'border-box', perspective: '800px' }, commonCardStyle, selectedDayNumber === day ? { zIndex: 10 } : {}) as React.CSSProperties}
              onClick={() => {
                // If clicking the already-selected day, toggle its flipped state.
                if (selectedDayNumber === day) {
                  // clicking an individual day should disable the global flip
                  setFlippedAll(false);
                  setFlippedDay((prev) => (prev === day ? null : day));
                } else {
                  onSelectDay && onSelectDay(day);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (selectedDayNumber === day) setFlippedDay((prev) => (prev === day ? null : day));
                  else onSelectDay && onSelectDay(day);
                }
              }}
            >
              <div className={`card-inner ${(flippedAll || isFlippedLocal) ? 'is-flipped' : ''}`} style={{ position: 'relative', width: '100%', height: '100%', transformStyle: 'preserve-3d', WebkitTransformStyle: 'preserve-3d', WebkitTransformOrigin: 'center center', transformOrigin: 'center center', transition: 'transform 520ms cubic-bezier(.2,.8,.2,1)', willChange: 'transform', transform: (flippedAll || isFlippedLocal) ? 'rotateY(180deg) translateZ(0)' : 'none', transitionDelay: `${appliedDelay}ms` }}>
                {/* front */}
                <div className={`card-front absolute inset-0 rounded-lg interactive-card ${selectedDayNumber === day ? 'selected border-[#007CFF] border-4' : 'border border-black'}`} style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', zIndex: 5, background: 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '8px', boxSizing: 'border-box', overflow: 'hidden' }}>
                  <div className="font-bold text-[11px] text-gray-900 mb-1" style={{ textTransform: 'uppercase' }}>DAY {day}</div>
                  <div className="flex flex-col items-center text-[12px] text-gray-900 leading-tight flex-grow w-full justify-center">
                    {frontStops.map((stop: string, idx2: number) => (
                      <span key={idx2} className="w-full text-center break-words whitespace-normal max-w-full px-1 py-0.5 font-semibold text-gray-900" style={{ marginTop: idx2 > 0 ? 4 : 0, marginBottom: 2, textTransform: 'uppercase', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{String(stop).toUpperCase()}</span>
                    ))}
                  </div>
                </div>
                {/* back */}
                <div className={`card-back absolute inset-0 rounded-lg interactive-card ${selectedDayNumber === day ? 'selected border-[#007CFF] border-4' : 'border border-gray-200'}`} style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', zIndex: 4, transform: 'rotateY(180deg)', background: 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '8px', boxSizing: 'border-box', overflow: 'hidden' }}>
                  <div className="font-bold text-[11px] text-gray-900 mb-1" style={{ textTransform: 'uppercase' }}>DAY {day}</div>
                  <div className="flex flex-col items-center text-[11px] text-gray-900 leading-tight flex-grow w-full justify-center">
                    {activities.slice(0,2).map((act: string, aidx: number) => (
                      <span key={aidx} className="w-full text-center break-words whitespace-normal max-w-full px-1 py-0.5 font-semibold text-gray-900" style={{ marginTop: aidx > 0 ? 6 : 0, marginBottom: 2, textTransform: 'uppercase', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{String(act).toUpperCase()}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {/* ACTIVITIES button card */}
  <div key="activities-card" className={`flex items-center justify-center rounded-lg interactive-card border-2 border-purple-600 text-xs px-1 py-1 bg-black text-white transition-all duration-150 cursor-pointer`} style={Object.assign({ }, commonCardStyle)}>
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <button type="button" onClick={() => { setFlippedDay(null); setFlippedAll(prev => !prev); }} aria-pressed={flippedAll} className="w-full h-full flex flex-col items-center justify-center rounded-lg focus:outline-none font-bold" style={{ textTransform: 'uppercase' }}>
              <div className="text-base md:text-lg">{flippedAll ? 'HIDE ACTIVITIES' : 'ACTIVITIES'}</div>
            </button>
            {/* subtle always-on beam overlay (pointer-events: none) */}
            <div aria-hidden className="card-shine" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', overflow: 'hidden', pointerEvents: 'none' }}>
              <div className="card-beam" />
            </div>
          </div>
        </div>
        {/* EXTENSIONS toggle card */}
  <div key="extensions-toggle" className={`flex items-center justify-center rounded-lg interactive-card border-2 border-red-600 text-xs px-1 py-1 bg-black text-white transition-all duration-150 cursor-pointer`} style={Object.assign({ }, commonCardStyle)}>
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <button type="button" onClick={() => setExtensionsVisible(s => !s)} aria-pressed={extensionsVisible} className="w-full h-full flex flex-col items-center justify-center rounded-lg focus:outline-none font-bold" style={{ textTransform: 'uppercase' }}>
              <div className="text-base md:text-lg">{extensionsVisible ? 'HIDE EXTENSIONS' : 'EXTENSIONS'}</div>
            </button>
            <div aria-hidden className="card-shine" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', overflow: 'hidden', pointerEvents: 'none' }}>
              <div className="card-beam" />
            </div>
          </div>
        </div>
        {/* Render extension cards if visible (they occupy slots) */}
        {extensionsVisible && EXTENSIONS.map((ext, ei) => (
          <div key={`ext-${ei}`} className={`flex items-center justify-center rounded-lg border-2 border-red-600 text-xs px-1 py-1 bg-black text-white transition-all duration-150`} style={Object.assign({ }, commonCardStyle)}>
            <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                <div className="w-full h-full flex flex-col items-center justify-center text-center gap-1 p-2" style={{ textTransform: 'uppercase' }}>
                  <div className="font-semibold text-sm text-white leading-tight">{ext.title}</div>
                  <div className="text-[11px] text-white">{String(ext.days).toUpperCase()} DAYS</div>
                  <div className="text-[10px] text-white/80">{ext.when}</div>
                </div>
                <div aria-hidden className="card-shine" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', overflow: 'hidden', pointerEvents: 'none' }}>
                  <div className="card-beam" />
                </div>
              </div>
          </div>
        ))}
        {/* Close card removed — all days are shown by default */}
        </div>
      </div>

      {/* Footer removed: See more is rendered inside the last visible day card when collapsed */}
    </div>
  );
}

export default DaySidebar;

// Styles for the subtle beam/shine overlay and interactive hover behavior.
// Uses a hybrid approach: a subtle box-shadow + an animated beam overlay
// that extends slightly outside the card so the effect lights the border.
// Respects prefers-reduced-motion.
const _styles = `
/* interactive card baseline */
.interactive-card {
  position: relative; /* needed for overlay */
  transition: box-shadow 180ms ease, transform 180ms ease;
}

/* visual hover without changing box model to avoid layout shift */
.interactive-card:hover {
  box-shadow: 0 8px 22px rgba(0,0,0,0.08), 0 0 0 6px rgba(255,255,255,0.02) inset;
}

/* selected cards visual treatment uses box-shadow instead of border-width change */
.interactive-card.selected {
  box-shadow: 0 10px 26px rgba(0,124,255,0.08), 0 0 0 6px rgba(255,255,255,0.02) inset;
}

/* card-shine overlay: positioned to overflow slightly so it lights the border */
.card-shine { position: absolute; inset: -4px; border-radius: inherit; overflow: visible; pointer-events: none; z-index: 50; }
.card-shine .card-beam {
  position: absolute;
  top: -40%;
  left: -20%;
  width: 140%;
  height: 180%;
  background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.14) 45%, rgba(255,255,255,0) 60%);
  transform: rotate(-12deg);
  opacity: 1;
  mix-blend-mode: screen;
  pointer-events: none;
  animation: card-beam-anim 3500ms linear infinite;
}

@keyframes card-beam-anim {
  0% { transform: translateX(-100%) rotate(-12deg); }
  50% { transform: translateX(0%) rotate(-12deg); }
  100% { transform: translateX(100%) rotate(-12deg); }
}

@media (prefers-reduced-motion: reduce) {
  .card-shine .card-beam { animation: none; opacity: 0.06; }
  .interactive-card:hover { box-shadow: none; }
}
/* When a card is flipped, ensure the front is fully hidden and only the back is visible */
.card-inner.is-flipped .card-front { visibility: hidden; opacity: 0; transform: rotateY(0deg); }
.card-inner.is-flipped .card-back { visibility: visible; opacity: 1; transform: rotateY(180deg); }
.card-front, .card-back { -webkit-backface-visibility: hidden; backface-visibility: hidden; }
.card-front { z-index: 2; }
.card-back { z-index: 1; }
`;

// Enhance: enforce fixed heights on grid children and ensure flip happens in-place
const _postFix = `
.day-grid > * { height: var(--common-card-height) !important; min-height: var(--common-card-height) !important; max-height: var(--common-card-height) !important; }
.day-grid > * .card-inner { height: 100% !important; width: 100% !important; display: flex !important; align-items: center !important; justify-content: center !important; }
.day-grid > * .card-front, .day-grid > * .card-back { position: absolute !important; inset: 0 !important; height: 100% !important; width: 100% !important; display:flex !important; align-items:center !important; justify-content:center !important; }
.day-grid > * .card-inner { transform-origin: center center !important; -webkit-transform-origin: center center !important; }
.card-inner.is-flipped .card-front { pointer-events: none; opacity: 0; }
.card-inner.is-flipped .card-back { pointer-events: auto; opacity: 1; }
`;

if (typeof document !== 'undefined') {
  try {
    const id2 = 'day-sidebar-card-shine-styles-postfix';
    if (!document.getElementById(id2)) {
      const s2 = document.createElement('style');
      s2.id = id2;
      s2.innerHTML = _postFix;
      document.head.appendChild(s2);
    }
  } catch (e) {}
}

// Inject styles when module is imported (simple client-side injection)
if (typeof document !== 'undefined') {
  try {
    const id = 'day-sidebar-card-shine-styles';
    if (!document.getElementById(id)) {
      const s = document.createElement('style');
      s.id = id;
      s.innerHTML = _styles;
      document.head.appendChild(s);
    }
  } catch (e) {}
}













































































































































































































































































































































































































































