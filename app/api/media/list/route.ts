import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// Return a JSON list of files under public/MEDIAWEB/TOURS/... limited to media extensions.
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const raw = url.searchParams.get('path') || '';
    // sanitize and normalize
    const decoded = decodeURIComponent(raw || '');
    // ensure the path points under MEDIAWEB/TOURS or MEDIAWEB/BEHIND and does not contain traversal
    const rel = decoded.replace(/^\/+/, ''); // remove leading slash
    const normalized = path.normalize(rel);
    // reject traversal
    if (normalized.split(path.sep).includes('..')) {
      return NextResponse.json({ ok: false, error: 'invalid-path' }, { status: 400 });
    }
    const up = normalized.toUpperCase();
    const valid1 = 'MEDIAWEB' + path.sep + 'TOURS';
    const valid2 = 'MEDIAWEB' + path.sep + 'BEHIND';
    if (!(up.startsWith(valid1.toUpperCase()) || up.startsWith(valid2.toUpperCase()))) {
      return NextResponse.json({ ok: false, error: 'invalid-path' }, { status: 400 });
    }

    const publicDir = path.join(process.cwd(), 'public');
    const dir = path.join(publicDir, normalized);
    // check existence
    const stat = await fs.promises.stat(dir).catch(() => null);
    if (!stat || !stat.isDirectory()) {
      return NextResponse.json({ ok: false, files: [], error: 'not-found' });
    }

    const entries = await fs.promises.readdir(dir);
    const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.mov', '.webm', '.heic', '.heif'];

    // try read _meta.json if present to attach captions
    let meta: Record<string, string> = {};
    const metaPath = path.join(dir, '_meta.json');
    try {
      const rawMeta = await fs.promises.readFile(metaPath, 'utf8');
      const parsed = JSON.parse(rawMeta);
      if (parsed && typeof parsed === 'object') meta = parsed as Record<string, string>;
    } catch (err) {
      // ignore if not present or invalid
    }

    const files = entries.filter((f) => {
      const ext = path.extname(f).toLowerCase();
      return allowed.includes(ext);
    }).map((f) => {
      // construct a web-path relative to / with each segment encoded
      const parts = normalized.split(path.sep).map((p) => encodeURIComponent(p)).join('/');
      const webPath = '/' + parts + '/' + encodeURIComponent(f);
      return { path: webPath, filename: f, caption: meta[f] || null };
    });

    return NextResponse.json({ ok: true, files });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
