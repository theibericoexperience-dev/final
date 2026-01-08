"use client";


import React, { useEffect, useRef, useState } from 'react';
import { years as YEARS_DATA, Year } from '../data/behindTimeline';
import { behindYears as BEHIND_YEARS } from '../data/behindYears';

type MediaItem = { type: 'video' | 'image'; src: string; alt?: string };

export default function HistoryContent({ initialYear = 2021, mediaAutoplay = false }: { initialYear?: number; mediaAutoplay?: boolean }) {
  const years = YEARS_DATA;
  const modalYears = years.map((y) => y.year).filter((y) => y !== 2022);
  const modalCount = modalYears.length;
  const mappedInitial = initialYear === 2022 ? 2021 : initialYear;
  const initialIndex = Math.max(0, modalYears.indexOf(mappedInitial));
  const [modalIndex, setModalIndex] = useState<number>(initialIndex);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const year = modalYears[modalIndex];
    try { window.dispatchEvent(new CustomEvent('yearSelected', { detail: year })); } catch (e) {}
  }, [modalIndex, modalYears]);

  const yearMediaMap: Record<number, { type: 'video' | 'image'; src: string }> = {
    2021: { type: 'video', src: '/MEDIAWEB/BEHIND/YEARS MEDIA/2021.mp4' },
    2022: { type: 'video', src: '/MEDIAWEB/BEHIND/YEARS MEDIA/2022.mp4' },
    2023: { type: 'video', src: '/MEDIAWEB/BEHIND/YEARS MEDIA/2023.mov' },
    2024: { type: 'image', src: '/MEDIAWEB/BEHIND/YEARS MEDIA/2024.jpg' },
    2025: { type: 'image', src: '/MEDIAWEB/BEHIND/YEARS MEDIA/2025.JPG' },
  };

  useEffect(() => {
    if (!mediaAutoplay) return;
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    v.autoplay = true;
    v.playsInline = true;
    v.load();
    v.play().catch(() => {});
  }, [mediaAutoplay, modalIndex]);

  // Navegación con flechas personalizadas (eventos historyNav)
  useEffect(() => {
    const onNav = (e: any) => {
      const dir = e.detail === 'next' ? 1 : e.detail === 'prev' ? -1 : 0;
      if (!dir) return;
      setModalIndex((idx) => {
        let next = idx + dir;
        if (next < 0) next = 0;
        if (next > modalCount - 1) next = modalCount - 1;
        return next;
      });
    };
    window.addEventListener('historyNav', onNav as EventListener);
    return () => window.removeEventListener('historyNav', onNav as EventListener);
  }, [modalCount]);

  // Contenido de la página izquierda (texto)
  const year = modalYears[modalIndex];
  const data = years.find((y) => y.year === year);
  const media = data && data.media && data.media.length ? data.media[0] : yearMediaMap[year];
  const hitos = BEHIND_YEARS.find((b) => b.year === year)?.hitos || [];

  return (
    <div className="w-full h-full flex flex-row">
      {/* Página izquierda: texto */}
      <div className="flex-1 flex flex-col justify-center p-8 bg-white">
        <div className="text-black font-extrabold text-6xl mb-4">{year === 2021 ? '2021-22' : year}</div>
        {data && data.bullets && data.bullets.map((b, i) => (
          <div key={i} className="p-3"><p className="text-black leading-relaxed">{b}</p></div>
        ))}
        {year === 2021 && (
          <div className="p-3">
            <p className="text-black leading-relaxed">For his final degree project, Ramiro launched what is now Ibero, una agencia dedicada a mostrar los tesoros ocultos de Extremadura y Alentejo.</p>
            <p className="text-black leading-relaxed mt-4">Desde 2022, Ramiro creció como guía y organizador de tours. En 2022 lideró dos rutas de coches clásicos con los clubes Rolls Royce y Jaguar, y empezó a colaborar con Education First (EF) <a href="https://www.eftours.com" target="_blank" rel="noreferrer" className="underline">www.eftours.com</a>, guiando a más de 300 estudiantes y profesores por España, Portugal e Italia.</p>
          </div>
        )}
      </div>
      {/* Página derecha: media/hitos */}
      <div className="flex-1 flex flex-col justify-start pt-2 pb-8 px-8 bg-gray-50">
        {media && media.type === 'image' ? (
          <img src={media.src} alt={`Year {year}`} className="w-full rounded-lg object-cover max-h-[40vh]" />
        ) : media ? (
          <div className="relative w-full">
            <video ref={videoRef} src={media.src} className="w-full rounded-lg object-cover max-h-[40vh]" muted playsInline autoPlay loop />
          </div>
        ) : null}
        {hitos.length > 0 && (
          <div className="bg-white p-3 rounded-md max-w-md mx-auto mt-0">
            <ul className="grid grid-cols-2 gap-3 text-sm list-none">
              {hitos.map((h, i) => (<li key={i}>{h}</li>))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
