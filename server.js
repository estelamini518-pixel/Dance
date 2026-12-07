/* Servidor opcional de DanceFlow (Node 18+, sin dependencias).
   Sirve la app y guarda los comentarios en server/data/comments.json para que
   todos los visitantes vean lo mismo y el administrador responda desde cualquier navegador.

   Uso:   node server/server.js            (abre http://localhost:3000)
   Admin: contraseña en la variable DANCEFLOW_ADMIN, o se genera sola la primera vez
          y se guarda en server/data/admin-password.txt                              */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'comments.json');
const PASS_FILE = path.join(DATA_DIR, 'admin-password.txt');
const PORT = Number(process.env.PORT) || 3000;
const MAX_NAME = 40, MAX_TEXT = 500, MAX_COMMENTS = 500;

fs.mkdirSync(DATA_DIR, { recursive: true });

/* ---------- Contraseña de administrador ---------- */
let ADMIN_PASS = process.env.DANCEFLOW_ADMIN;
let generated = false;
if (!ADMIN_PASS) {
  try { ADMIN_PASS = fs.readFileSync(PASS_FILE, 'utf8').trim(); } catch (e) { /* aún no existe */ }
  if (!ADMIN_PASS) {
    ADMIN_PASS = crypto.randomBytes(6).toString('base64url');
    fs.writeFileSync(PASS_FILE, ADMIN_PASS + '\n', { mode: 0o600 });
    generated = true;
  }
}
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const checkPass = (p) => crypto.timingSafeEqual(sha(p), sha(ADMIN_PASS));

/* ---------- Base de datos en archivo ---------- */
let comments = [];
try { comments = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); if (!Array.isArray(comments)) comments = []; } catch (e) { comments = []; }
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DB_FILE + '.tmp';
    fs.writeFile(tmp, JSON.stringify(comments, null, 2), (err) => { if (!err) fs.rename(tmp, DB_FILE, () => {}); });
  }, 50);
}
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, max);

/* ---------- Sesiones y límites ---------- */
const tokens = new Map(); // token -> expiración
const TOKEN_MS = 12 * 3600e3;
const hits = new Map();   // clave -> [timestamps]
function limited(key, max, windowMs) {
  const now = Date.now(), arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(key, arr);
  return arr.length > max;
}
setInterval(() => {
  const now = Date.now();
  for (const [t, exp] of tokens) if (exp < now) tokens.delete(t);
  for (const [k, arr] of hits) if (!arr.some((t) => now - t < 3600e3)) hits.delete(k);
}, 600e3).unref();
function isAdmin(req) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  const exp = m && tokens.get(m[1]);
  return !!exp && exp > Date.now();
}

/* ---------- Utilidades HTTP ---------- */
function send(res, code, body, headers) {
  const isStr = typeof body === 'string' || Buffer.isBuffer(body);
  res.writeHead(code, Object.assign({
    'Content-Type': isStr ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin'
  }, headers));
  res.end(isStr ? body : JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 10e3) { reject(Object.assign(new Error('grande'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(Object.assign(new Error('json'), { code: 400 })); } });
    req.on('error', reject);
  });
}
const ip = (req) => req.socket.remoteAddress || 'x';

/* ---------- API ---------- */
async function api(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api', ...]
  const method = req.method;

  if (parts[1] === 'comments' && parts.length === 2) {
    if (method === 'GET') return send(res, 200, { admin: isAdmin(req), comments });
    if (method === 'POST') {
      if (limited('post:' + ip(req), 5, 60e3)) return send(res, 429, { error: 'Demasiados comentarios seguidos. Espera un momento.' });
      const body = await readBody(req);
      const name = clean(body.name, MAX_NAME), text = clean(body.text, MAX_TEXT);
      if (!name || !text) return send(res, 400, { error: 'Escribe tu nombre y tu comentario.' });
      const c = { id: crypto.randomUUID(), name, text, date: new Date().toISOString(), replies: [] };
      comments.unshift(c);
      if (comments.length > MAX_COMMENTS) comments.length = MAX_COMMENTS;
      save();
      return send(res, 201, c);
    }
  }

  if (parts[1] === 'admin' && parts[2] === 'login' && method === 'POST') {
    if (limited('login:' + ip(req), 8, 10 * 60e3)) return send(res, 429, { error: 'Demasiados intentos. Intenta en unos minutos.' });
    const body = await readBody(req);
    if (!checkPass(clean(body.password, 200))) return send(res, 401, { error: 'Contraseña incorrecta.' });
    const token = crypto.randomBytes(24).toString('base64url');
    tokens.set(token, Date.now() + TOKEN_MS);
    return send(res, 200, { token });
  }
  if (parts[1] === 'admin' && parts[2] === 'logout' && method === 'POST') {
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || ''); if (m) tokens.delete(m[1]);
    return send(res, 200, { ok: true });
  }

  if (parts[1] === 'comments' && parts[2]) {
    if (!isAdmin(req)) return send(res, 401, { error: 'Solo el administrador puede hacer esto.' });
    const c = comments.find((x) => x.id === parts[2]);
    if (!c) return send(res, 404, { error: 'Comentario no encontrado.' });
    if (parts[3] === 'reply' && method === 'POST') {
      const body = await readBody(req), text = clean(body.text, MAX_TEXT);
      if (!text) return send(res, 400, { error: 'Escribe una respuesta.' });
      const r = { id: crypto.randomUUID(), text, date: new Date().toISOString() };
      c.replies.push(r); save();
      return send(res, 201, r);
    }
    if (parts[3] === 'reply' && parts[4] && method === 'DELETE') {
      c.replies = c.replies.filter((r) => r.id !== parts[4]); save();
      return send(res, 200, { ok: true });
    }
    if (!parts[3] && method === 'DELETE') {
      comments = comments.filter((x) => x.id !== c.id); save();
      return send(res, 200, { ok: true });
    }
  }
  return send(res, 404, { error: 'No existe.' });
}

/* ---------- Archivos estáticos (solo los de la app) ---------- */
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8'
};
const ALLOWED = new Set(['index.html', 'styles.css', 'app.js', 'dancer.js', 'dance-steps.js', 'academy.js', 'gamemusic.js', 'game.js', 'music.js',
  'meditation.js', 'comments.js', 'service-worker.js', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'icon-maskable-192.png', 'icon-maskable-512.png']);
function serveVideo(req, res, name) {
  const file = path.join(ROOT, name);
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'No encontrado');
    const type = name.endsWith('.webm') ? 'video/webm' : 'video/mp4';
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    let start = 0, end = st.size - 1, code = 200;
    if (m && (m[1] || m[2])) { if (m[1]) { start = +m[1]; if (m[2]) end = Math.min(+m[2], end); } else { start = Math.max(0, st.size - +m[2]); } code = 206; }
    if (start > end || start >= st.size) return send(res, 416, 'Rango no válido', { 'Content-Range': `bytes */${st.size}` });
    const h = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'X-Content-Type-Options': 'nosniff' };
    if (code === 206) h['Content-Range'] = `bytes ${start}-${end}/${st.size}`;
    res.writeHead(code, h);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file, { start, end }).pipe(res);
  });
}
function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Método no permitido');
  let name;
  try { name = decodeURIComponent(url.pathname).replace(/^\/+/, ''); } catch (e) { return send(res, 400, 'Solicitud inválida'); }
  if (name === '') name = 'index.html';
  if (/^videos\/[a-z0-9-]+\.(mp4|webm)$/.test(name)) return serveVideo(req, res, name);
  if (!ALLOWED.has(name)) return send(res, 404, 'No encontrado');
  fs.readFile(path.join(ROOT, name), (err, buf) => {
    if (err) return send(res, 404, 'No encontrado');
    const h = { 'Content-Type': TYPES[path.extname(name)] || 'application/octet-stream', 'Cache-Control': name === 'service-worker.js' ? 'no-cache' : 'no-cache' };
    res.writeHead(200, Object.assign({ 'X-Content-Type-Options': 'nosniff' }, h));
    res.end(req.method === 'HEAD' ? undefined : buf);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    return serveStatic(req, res, url);
  } catch (e) {
    send(res, e.code === 413 || e.code === 400 ? e.code : 500, { error: e.code === 413 ? 'Mensaje demasiado grande.' : e.code === 400 ? 'Solicitud inválida.' : 'Error del servidor.' });
  }
});
server.listen(PORT, () => {
  console.log(`DanceFlow en http://localhost:${PORT}`);
  if (process.env.DANCEFLOW_ADMIN) console.log('Administrador: contraseña tomada de DANCEFLOW_ADMIN.');
  else if (generated) console.log(`Administrador: contraseña generada → ${ADMIN_PASS}  (guardada en server/data/admin-password.txt)`);
  else console.log('Administrador: contraseña en server/data/admin-password.txt');
});
