// Descifra al vuelo las imágenes pedidas como  /repo/nombre.png
// para que "Copiar dirección de la imagen" dé el link limpio.
// LLAVE FIJA: debe ser la misma que en la herramienta XOR y en 404.html
const KEY = '8jXUM2RUsGk2tXDPFU9dIANAVVhob58bmQrdH4Y6';
const CARPETAS = ['images', 'gif', 'others'];
const RESERVADOS = ['', 'index.html', '404.html', 'files.js', 'sw.js'];

const MIME = {
  jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', gif:'image/gif', webp:'image/webp', bmp:'image/bmp',
  svg:'image/svg+xml', ico:'image/x-icon', avif:'image/avif',
  mp4:'video/mp4', webm:'video/webm', mov:'video/mp4', mp3:'audio/mpeg', wav:'audio/wav', ogg:'audio/ogg',
  m4a:'audio/mp4', pdf:'application/pdf', txt:'text/plain'
};
const keyBytes = new TextEncoder().encode(KEY);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const resto = url.pathname.slice(scope.pathname.length);
  if (resto.includes('/') || RESERVADOS.includes(resto)) return;

  const descargar = url.searchParams.has('descargar');
  // Solo imágenes: al cargarlas en <img> o al abrir su link directo.
  // Videos, audio y otros siguen por 404.html (que los descifra y los reproduce).
  const ext = resto.includes('.') ? resto.split('.').pop().toLowerCase() : '';
  const esImagen = /^(jpg|jpeg|png|gif|webp|bmp|svg|ico|avif)$/.test(ext);
  if (!esImagen && !descargar) return;
  if (req.destination !== 'image' && req.mode !== 'navigate' && !descargar) return;

  e.respondWith(descifrar(scope.pathname, resto, descargar).then(r => r || fetch(req)));
});

async function descifrar(base, codificado, descargar){
  let nombre = codificado;
  try { nombre = decodeURIComponent(codificado); } catch (e) {}
  for (const c of CARPETAS) {
    const r = await fetch(base + c + '/' + encodeURIComponent(nombre));
    if (!r.ok) continue;
    const d = new Uint8Array(await r.arrayBuffer());
    for (let i = 0; i < d.length; i++) d[i] ^= keyBytes[i % keyBytes.length];
    const ext = nombre.includes('.') ? nombre.split('.').pop().toLowerCase() : '';
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600' };
    if (descargar) headers['Content-Disposition'] = 'attachment; filename*=UTF-8\'\'' + encodeURIComponent(nombre);
    return new Response(d, { headers });
  }
  return null;
}
