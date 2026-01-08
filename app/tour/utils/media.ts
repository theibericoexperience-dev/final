// Shared media-related helpers extracted from TourClient to simplify reuse.
// Keep implementations identical to the previous in-file versions to avoid UX changes.

export function normalizeUrl(raw: string | null | undefined) {
  if (!raw) return raw as any;
  let s = String(raw || '');
  s = s.replace(/\r?\n/g, '').trim();
  try { s = decodeURIComponent(s); } catch (e) { /* noop */ }
  if (!s.startsWith('/')) s = '/' + s;
  try { return encodeURI(s); } catch (e) { return s; }
}

export function safeWebPath(raw?: string | null) {
  if (!raw) return '';
  try {
    let s = String(raw);
    if (s.includes('%25')) {
      try { s = decodeURIComponent(s); } catch (e) { /* noop */ }
    }
    try { s = decodeURIComponent(s); } catch (e) { /* noop */ }
    if (!s.startsWith('/')) s = '/' + s;
    return encodeURI(s);
  } catch (e) { return String(raw); }
}

export function normalizeMediaSrc(p?: string | null) {
  if (!p) return '';
  try {
    const s = String(p || '');
    const m = s.match(/(\/MEDIAWEB\/.*)$/i);
    if (m && m[1]) return m[1];
    const m2 = s.match(/.*(MEDIAWEB\/.*)$/i);
    if (m2 && m2[1]) return '/' + m2[1].replace(/^\//, '');
    if (s.startsWith('/') || s.startsWith('http')) return s;
    return s;
  } catch (e) { return String(p || ''); }
}

export function tryImageFallback(imgEl: HTMLImageElement) {
  try {
    const cur = imgEl.src || '';
    const decoded = decodeURIComponent(cur.split('/').pop() || '');
    if (/\.heic$/i.test(decoded)) {
      const base = cur.replace(/\.heic$/i, '');
      imgEl.onerror = null;
      imgEl.src = base + '.jpg';
      setTimeout(() => { if (imgEl.naturalWidth === 0) imgEl.src = base + '.png'; }, 200);
      setTimeout(() => { if (imgEl.naturalWidth === 0) imgEl.src = '/MEDIAWEB/BEHIND/providers/placeholder.jpg'; }, 800);
      return;
    }
    imgEl.onerror = null;
    imgEl.src = '/MEDIAWEB/BEHIND/providers/placeholder.jpg';
  } catch (e) { imgEl.src = '/MEDIAWEB/BEHIND/providers/placeholder.jpg'; }
}

// Convert text to sentence case: first letter uppercase, and uppercase after punctuation.
export function toSentenceCase(raw?: string | null) {
  if (!raw) return '';
  try {
    let s = String(raw).trim();
    s = s.replace(/\s+/g, ' ');
    s = s.toLowerCase();
    s = s.replace(/^\s*([a-záéíóúñ])/i, (m, p1) => p1.toUpperCase());
    s = s.replace(/([\.\!\?\;:\n]\s+)([a-záéíóúñ])/gi, (m, p1, p2) => p1 + p2.toUpperCase());
    return s;
  } catch (e) { return String(raw || ''); }
}
