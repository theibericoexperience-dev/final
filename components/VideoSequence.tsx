"use client";
import { useEffect, useRef, useState } from 'react';

interface VideoSequenceProps {
  className?: string;
  isPaused?: boolean;
}

export default function VideoSequence({ className = "", isPaused = false }: VideoSequenceProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [needsUserGesture, setNeedsUserGesture] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const landingVideoSrc = "/MEDIAWEB/LANDING/IBERO-LANDING_hero_optimized.mp4";
  // Pausar/reanudar video según prop isPaused
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (isPaused) {
      el.pause();
    } else {
      try { el.play(); } catch (e) {}
    }
  }, [isPaused]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    // Best-effort autoplay attempt; if blocked, show the button.
    const tryPlay = () => {
      try {
        const p = el.play();
        if (p && typeof (p as any).then === 'function') {
          (p as Promise<void>).then(() => setNeedsUserGesture(false)).catch(() => setNeedsUserGesture(true));
        }
      } catch (e) {
        setNeedsUserGesture(true);
      }
    };

    // Try immediately and again on first user interaction.
    tryPlay();
    const onFirstInteraction = () => tryPlay();
    window.addEventListener('pointerdown', onFirstInteraction, { once: true } as any);

    return () => {
      try { window.removeEventListener('pointerdown', onFirstInteraction as any); } catch (e) {}
    };
  }, []);

  return (
    <div className={"relative w-full h-screen overflow-hidden " + className}>
      {/* Fondo negro solo visible si el video no está cargado */}
      {!isLoaded && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100vh',
            background: '#000',
            zIndex: 1,
            transition: 'opacity 0.4s',
            opacity: 1,
            pointerEvents: 'none',
          }}
        />
      )}
      <video
        ref={videoRef}
        src={landingVideoSrc}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100vh',
          objectFit: 'cover',
          zIndex: 20,
        }}
        muted
        autoPlay
        playsInline
        preload="auto"
        loop
        onCanPlay={() => setIsLoaded(true)}
        onLoadedData={() => setIsLoaded(true)}
        onError={() => setIsLoaded(false)}
      />

      {needsUserGesture && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <button
            onClick={() => {
              try {
                const el = videoRef.current;
                if (!el) return;
                el.play().then(() => setNeedsUserGesture(false)).catch(() => setNeedsUserGesture(true));
              } catch (e) {
                setNeedsUserGesture(true);
              }
            }}
            className="bg-white/20 backdrop-blur-md text-white border border-white/30 px-8 py-4 rounded-full font-medium tracking-wide hover:bg-white/30 transition-all duration-300 hover:scale-105 shadow-lg flex items-center space-x-2"
          >
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z"/>
            </svg>
            <span>Reproducir Video</span>
          </button>
        </div>
      )}
    </div>
  );
}
