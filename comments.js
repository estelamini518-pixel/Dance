/* Blog de comentarios con respuestas del administrador.
   Dos modos, elegidos solos:
   - Servidor (node server/server.js): comentarios compartidos entre todos; contraseña real en el servidor.
   - Local (Live Server / hosting estático): se guardan en este navegador. Sirve para demostrar, pero otros
     dispositivos no ven los comentarios y la contraseña de administrador no es segura frente a alguien técnico. */
(function () {
  const $ = (id) => document.getElementById(id);
  const feed = $('commentFeed');
  if (!feed) return;
  const API = window.DanceFlowAPI || { toast() {}, notify() {} };
  const MAX = 500;

  const form = $('commentForm'), nameIn = $('commentName'), textIn = $('commentText'), counter = $('commentCounter');
  const errEl = $('commentError'), adminErr = $('adminError'), adminForm = $('adminForm'), adminPass = $('adminPass');
  const adminToggle = $('adminToggle'), adminStatus = $('adminStatus'), note = $('storageNote');

  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin espacio */ } };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  const cleanText = (v, max) => String(v || '').replace(/\r\n?/g, '\n').trim().slice(0, max);

  let mode = 'local', admin = false, token = null, comments = [];
  try { token = sessionStorage.getItem('danceflow_admin_token'); } catch (e) { token = null; }

  /* ---------- Adaptador local ---------- */
  const LKEY = 'danceflow_comments';
  const local = {
    async list() {
      let list = get(LKEY, null);
      if (!Array.isArray(list)) {
        list = [{ id: uid(), name: 'Equipo DanceFlow', text: '¡Bienvenid@ al blog! Cuéntanos qué estilo quieres aprender y qué paso se te complica.', date: new Date().toISOString(),
          replies: [{ id: uid(), text: 'Aquí te responderemos tus dudas. ¡Anímate a comentar! 💃', date: new Date().toISOString() }] }];
        set(LKEY, list);
      }
      return list;
    },
    async add(name, text) { const list = await this.list(); const c = { id: uid(), name, text, date: new Date().toISOString(), replies: [] }; list.unshift(c); set(LKEY, list.slice(0, 200)); return c; },
    async reply(id, text) { const list = await this.list(); const c = list.find((x) => x.id === id); if (!c) throw new Error('No existe'); c.replies.push({ id: uid(), text, date: new Date().toISOString() }); set(LKEY, list); },
    async remove(id) { set(LKEY, (await this.list()).filter((c) => c.id !== id)); },
    async removeReply(id, rid) { const list = await this.list(); const c = list.find((x) => x.id === id); if (c) c.replies = c.replies.filter((r) => r.id !== rid); set(LKEY, list); }
  };

  /* ---------- Adaptador de servidor ---------- */
  async function call(method, url, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    let data = null; try { data = await res.json(); } catch (e) { /* sin cuerpo */ }
    if (!res.ok) { const e = new Error((data && data.error) || 'Error de red'); e.status = res.status; throw e; }
    return data;
  }
  const remote = {
    async list() { const d = await call('GET', '/api/comments'); admin = !!d.admin && !!token; if (!d.admin && token) { token = null; try { sessionStorage.removeItem('danceflow_admin_token'); } catch (e) { /* */ } } return d.comments; },
    add: (name, text) => call('POST', '/api/comments', { name, text }),
    reply: (id, text) => call('POST', `/api/comments/${id}/reply`, { text }),
    remove: (id) => call('DELETE', `/api/comments/${id}`),
    removeReply: (id, rid) => call('DELETE', `/api/comments/${id}/reply/${rid}`)
  };
  const store = () => (mode === 'server' ? remote : local);

  /* ---------- Contraseña local (solo modo local) ---------- */
  async function hash(s) {
    if (window.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('danceflow:' + s));
      return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; for (const ch of 'danceflow:' + s) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0; return String(h);
  }

  /* ---------- Render ---------- */
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  function render() {
    feed.textContent = '';
    if (!comments.length) { feed.appendChild(el('p', 'comment-empty', 'Aún no hay comentarios. ¡Sé la primera persona en escribir!')); }
    comments.forEach((c) => {
      const card = el('article', 'comment-card');
      const head = el('div', 'comment-head');
      head.appendChild(el('span', 'avatar', (c.name || '?').trim().charAt(0).toUpperCase()));
      const who = el('div', 'comment-who'); who.appendChild(el('strong', '', c.name)); who.appendChild(el('small', '', fmtDate(c.date))); head.appendChild(who);
      if (admin) { const del = el('button', 'icon-btn', 'Eliminar'); del.type = 'button'; del.addEventListener('click', () => act(() => store().remove(c.id), 'Comentario eliminado.')); head.appendChild(del); }
      card.appendChild(head);
      card.appendChild(el('p', 'comment-text', c.text));
      (c.replies || []).forEach((r) => {
        const box = el('div', 'reply');
        const top = el('div', 'reply-head'); top.appendChild(el('span', 'badge-admin', 'Guía de calma')); top.appendChild(el('small', '', fmtDate(r.date)));
        if (admin) { const d = el('button', 'icon-btn', 'Quitar'); d.type = 'button'; d.addEventListener('click', () => act(() => store().removeReply(c.id, r.id), 'Respuesta eliminada.')); top.appendChild(d); }
        box.appendChild(top); box.appendChild(el('p', 'comment-text', r.text)); card.appendChild(box);
      });
      if (admin) {
        const f = el('form', 'reply-form'); const ta = el('textarea'); ta.rows = 2; ta.maxLength = MAX; ta.placeholder = 'Responder como guía de calma…'; ta.setAttribute('aria-label', 'Respuesta'); ta.required = true;
        const b = el('button', 'button secondary', 'Responder'); b.type = 'submit';
        f.appendChild(ta); f.appendChild(b);
        f.addEventListener('submit', (e) => { e.preventDefault(); const t = cleanText(ta.value, MAX); if (t) act(() => store().reply(c.id, t), 'Respuesta publicada ✓'); });
        card.appendChild(f);
      }
      feed.appendChild(card);
    });
    adminStatus.textContent = admin ? 'Modo administrador ✓' : 'Modo visitante';
    adminStatus.classList.toggle('on', admin);
    adminToggle.textContent = admin ? 'Cerrar sesión de administrador' : 'Soy administrador';
    adminForm.classList.toggle('hidden', admin || !adminOpen);
  }

  async function refresh() {
    try { comments = await store().list(); } catch (e) { /* conserva lo que había */ }
    if (mode === 'local') admin = sessionStorage.getItem('danceflow_admin_local') === '1';
    render(); checkReplies();
  }
  async function act(fn, okMsg) {
    try { await fn(); if (okMsg) API.toast(okMsg); await refresh(); } catch (e) { API.toast(e.message || 'No se pudo completar.'); }
  }

  /* ---------- Avisos de respuesta para quien comentó ---------- */
  function checkReplies() {
    const mine = get('danceflow_my_comments', []), seen = get('danceflow_seen_replies', {});
    let changed = false;
    comments.forEach((c) => {
      if (!mine.includes(c.id)) return;
      const n = (c.replies || []).length;
      if (seen[c.id] == null) { seen[c.id] = n; changed = true; return; }
      if (n > seen[c.id]) {
        const last = c.replies[n - 1];
        API.toast('💬 El administrador respondió tu comentario');
        API.notify('El administrador respondió 💬', { body: last.text.slice(0, 120), tag: 'danceflow-reply-' + c.id });
        seen[c.id] = n; changed = true;
      } else if (n < seen[c.id]) { seen[c.id] = n; changed = true; }
    });
    if (changed) set('danceflow_seen_replies', seen);
  }

  /* ---------- Formulario de comentario ---------- */
  textIn.addEventListener('input', () => { counter.textContent = `${textIn.value.length} / ${MAX}`; });
  try { const saved = localStorage.getItem('danceflow_comment_name'); if (saved) nameIn.value = saved; } catch (e) { /* */ }
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); errEl.textContent = '';
    const name = cleanText(nameIn.value, 40), text = cleanText(textIn.value, MAX);
    if (!name || !text) { errEl.textContent = 'Escribe tu nombre y tu comentario.'; return; }
    try {
      const c = await store().add(name, text);
      const mine = get('danceflow_my_comments', []); mine.push(c.id); set('danceflow_my_comments', mine.slice(-50));
      const seen = get('danceflow_seen_replies', {}); seen[c.id] = 0; set('danceflow_seen_replies', seen);
      try { localStorage.setItem('danceflow_comment_name', name); } catch (e2) { /* */ }
      textIn.value = ''; counter.textContent = `0 / ${MAX}`;
      API.toast('¡Comentario publicado! 🎉'); await refresh();
    } catch (err) { errEl.textContent = err.message || 'No se pudo publicar.'; }
  });

  /* ---------- Administrador ---------- */
  let adminOpen = false;
  function setAdminPlaceholder() {
    adminPass.placeholder = (mode === 'local' && !get('danceflow_admin_hash', null)) ? 'Crea tu contraseña (mín. 4 caracteres)' : 'Contraseña de administrador';
    adminForm.querySelector('button').textContent = (mode === 'local' && !get('danceflow_admin_hash', null)) ? 'Crear' : 'Entrar';
  }
  adminToggle.addEventListener('click', async () => {
    adminErr.textContent = '';
    if (admin) {
      if (mode === 'server') { try { await call('POST', '/api/admin/logout'); } catch (e) { /* */ } token = null; try { sessionStorage.removeItem('danceflow_admin_token'); } catch (e) { /* */ } }
      else sessionStorage.removeItem('danceflow_admin_local');
      admin = false; adminOpen = false; render(); return;
    }
    adminOpen = !adminOpen; setAdminPlaceholder(); render(); if (adminOpen) adminPass.focus();
  });
  adminForm.addEventListener('submit', async (e) => {
    e.preventDefault(); adminErr.textContent = '';
    const pw = adminPass.value;
    if (!pw) return;
    try {
      if (mode === 'server') {
        const d = await call('POST', '/api/admin/login', { password: pw });
        token = d.token; try { sessionStorage.setItem('danceflow_admin_token', token); } catch (e2) { /* */ }
        admin = true;
      } else {
        const stored = get('danceflow_admin_hash', null);
        if (!stored) {
          if (pw.length < 4) { adminErr.textContent = 'Usa al menos 4 caracteres.'; return; }
          set('danceflow_admin_hash', await hash(pw)); API.toast('Contraseña creada. Guárdala bien.');
        } else if ((await hash(pw)) !== stored) { adminErr.textContent = 'Contraseña incorrecta.'; return; }
        sessionStorage.setItem('danceflow_admin_local', '1'); admin = true;
      }
      adminPass.value = ''; adminOpen = false; await refresh(); API.toast('Modo administrador activado');
    } catch (err) { adminErr.textContent = err.message || 'No se pudo entrar.'; }
  });

  /* ---------- Inicio ---------- */
  async function detect() {
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      try {
        const res = await fetch('/api/comments', { headers: token ? { Authorization: 'Bearer ' + token } : {} });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) { mode = 'server'; set('danceflow_comments_mode', 'server'); }
        else set('danceflow_comments_mode', 'local');
      } catch (e) { if (get('danceflow_comments_mode', '') === 'server') mode = 'server'; /* sin conexión: sigue en modo servidor */ }
    }
    note.textContent = mode === 'server'
      ? 'Los comentarios se guardan en el servidor y los ven todas las personas.'
      : 'Modo demostración: los comentarios se guardan solo en este navegador. Para compartirlos entre dispositivos, ejecuta node server/server.js.';
    await refresh();
    if (mode === 'server') setInterval(() => { if (!document.hidden) refresh(); }, 30000);
    else window.addEventListener('storage', (ev) => { if (ev.key === LKEY) refresh(); });
  }
  detect();
  window.DanceFlowComments = { get mode() { return mode; } };
})();
