// Billeder til tilbudsmappen. Gemmes i Supabase Storage (privat bucket "billeder") under <bruger-id>/<mappe>/...
// Billeder skaleres ned i browseren før upload, så de fylder lidt og loader hurtigt.
import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { uid } from './defaults.js';

const BUCKET = 'billeder';
const cache = new Map(); // sti -> { url, exp }

// Direkte URL'er (data:, http, blob:) bruges som de er – fx eksempelbilleder.
const isDirect = (p) => /^(data:|https?:|blob:)/.test(p || '');

async function shrink(file, max, keepPng) {
  if (!/^image\//.test(file.type) || file.type === 'image/gif') return file;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const type = keepPng && file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  return new Promise((res) => c.toBlob((b) => res(b || file), type, 0.86));
}

export async function uploadBillede(file, mappe, { max = 2200, keepPng = false } = {}) {
  const { data } = await supabase.auth.getUser();
  const userId = data?.user?.id;
  if (!userId) throw new Error('Du er ikke logget ind.');
  const blob = await shrink(file, max, keepPng);
  const ext = blob.type === 'image/png' ? 'png' : 'jpg';
  const path = `${userId}/${mappe}/${uid('b')}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, upsert: false });
  if (error) {
    if (/bucket/i.test(error.message)) throw new Error('Billedlageret er ikke sat op endnu. Kør supabase/migrations/20261207000000_billeder.sql i Supabase → SQL Editor.');
    throw error;
  }
  return path;
}

export async function sletBillede(path) {
  if (!path || isDirect(path)) return;
  cache.delete(path);
  await supabase.storage.from(BUCKET).remove([path]);
}

export function useBillede(path) {
  const hit = path && (isDirect(path) ? { url: path, exp: Infinity } : cache.get(path));
  const [url, setUrl] = useState(hit && hit.exp > Date.now() ? hit.url : null);
  useEffect(() => {
    if (!path) { setUrl(null); return; }
    if (isDirect(path)) { setUrl(path); return; }
    const c = cache.get(path);
    if (c && c.exp > Date.now()) { setUrl(c.url); return; }
    let off = false;
    supabase.storage.from(BUCKET).createSignedUrl(path, 6 * 3600).then(({ data }) => {
      if (!data?.signedUrl) return;
      cache.set(path, { url: data.signedUrl, exp: Date.now() + 5.5 * 3600e3 });
      if (!off) setUrl(data.signedUrl);
    });
    return () => { off = true; };
  }, [path]);
  return url;
}
