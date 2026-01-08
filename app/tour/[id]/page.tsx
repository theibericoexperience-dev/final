import React from 'react';
import TourClient from '../TourClient';
import { MapProvider } from '../../providers/MapProvider';
import PersistentInteractiveMap from '../../components/PersistentInteractiveMap';

// use a permissive params typing to avoid conflicts with generated PageProps

function normalizeUrl(raw: string | null | undefined) {
  if (!raw) return raw;
  let s = String(raw || '');
  s = s.replace(/\r?\n/g, '').trim();
  try { s = decodeURIComponent(s); } catch (e) { }
  if (!s.startsWith('/')) s = '/' + s;
  try { return encodeURI(s); } catch (e) { return s; }
}

function extractDayNumberFromFilename(fp: string): number | null {
  try {
    const name = decodeURIComponent(fp.split('/').pop() || '');
    const m = name.match(/(?:dia|day)\s*0*(\d+)/i) || name.match(/^0*(\d+)[_\-\s]/i);
    if (m) return parseInt(m[1], 10);
    return null;
  } catch (e) { return null; }
}

export default async function TourPage({ params }: any) {
  // Next.js may provide params as a promise; await to be safe
  const { id } = await params as { id: string };
  return (
    <MapProvider>
      <TourClient id={id} />
      {/* persistently mount the interactive map only on tour pages */}
      <div id="persistent-interactive-map-root">
        <PersistentInteractiveMap />
      </div>
    </MapProvider>
  );
}
