// 내 기기 연동: 주인 계정으로 로그인한 기기에서만 온라인 저장소와 맞춤.
// 로그인하지 않은 기기에서는 온라인 저장소에 아무것도 보내거나 묻지 않음.
// 아래 KEY는 공개용 키. 읽고 쓰는 권한은 저장소의 잠금 규칙(diary_owners)이 정함.
(() => {
  const URL_ = 'https://cdrbxkwouxihsxzhhnbz.supabase.co', KEY = 'sb_publishable_9BNpTY7OIbFN7iMmCg9TlQ_Glu4_s9G';
  const BUCKET = 'diary-photos', AUTH = 'color-diary-login', MARKS = 'color-diary-marks';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  const write = (k, v) => (v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k));
  const me = () => read(AUTH, null);
  // removed: 이 기기에서 지웠지만 아직 알리지 못한 기록 / gone: 지워진 것으로 확인된 기록
  const marks = () => ({ removed: {}, gone: [], ...read(MARKS, {}) });

  const fail = (code, status) => Object.assign(new Error(code), { code, status });
  async function call(path, { method = 'GET', headers = {}, body, token, raw } = {}) {
    let r;
    try { r = await fetch(URL_ + path, { method, headers: { apikey: KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body, cache: 'no-store' }); }
    catch { throw fail('offline'); }
    if (!r.ok) throw fail('server', r.status);
    if (raw) return r.blob();
    const t = await r.text(); return t ? JSON.parse(t) : null;
  }
  const json = body => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const keep = (s, email) => { const v = { access: s.access_token, refresh: s.refresh_token, until: Date.now() + s.expires_in * 1000, id: s.user.id, email: s.user.email || email }; write(AUTH, v); return v; };

  async function token() {
    const s = me(); if (!s) throw fail('login');
    if (s.until - Date.now() > 60000) return s.access;
    try { return keep(await call('/auth/v1/token?grant_type=refresh_token', json({ refresh_token: s.refresh })), s.email).access; }
    catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) { write(AUTH, null); throw fail('login'); } throw e; }
  }
  async function login(email, password) {
    let s;
    try { s = keep(await call('/auth/v1/token?grant_type=password', json({ email, password }))); }
    catch (e) { throw e.status === 400 ? fail('wrong') : e; }
    try { if (!(await call('/rest/v1/diary_owners?select=user_id', { token: s.access })).length) throw fail('stranger'); }
    catch (e) { await logout(); throw e; }
  }
  async function logout() {
    const s = me(); write(AUTH, null);
    if (s) await call('/auth/v1/logout?scope=local', { method: 'POST', token: s.access }).catch(() => {});
  }

  const file = (id, at) => `${me().id}/${id}-${at}`;
  const dropPhoto = (path, t) => call(`/storage/v1/object/${BUCKET}`, { token: t, method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [path] }) }).catch(() => {});
  const put = (row, t) => call('/rest/v1/diary_entries?on_conflict=user_id,id', { token: t, method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(row) });
  const toUrl = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(blob); });
  const timeOf = e => e.updatedAt || e.createdAt || 1, photoOf = e => e.photoAt || e.createdAt || 1;

  async function push(e, was) {
    const t = await token(), at = photoOf(e), { thumb, updatedAt, photoAt, ...data } = e;
    let size = was?.photo_size || 0;
    if (!was || was.deleted || +was.photo_at !== at) {
      const blob = await (await fetch(await Store.photo(e.id) || thumb)).blob(); size = blob.size;
      await call(`/storage/v1/object/${BUCKET}/${file(e.id, at)}`, { token: t, method: 'POST', headers: { 'Content-Type': blob.type, 'x-upsert': 'true' }, body: blob });
    }
    const done = await put({ id: e.id, data, updated_at: timeOf(e), photo_at: at, photo_size: size, deleted: false }, t);
    if (done.length && was && !was.deleted && +was.photo_at !== at) await dropPhoto(file(e.id, was.photo_at), t);
    return done[0];
  }
  async function pull(row, mine, { clean, thumbOf }) {
    const t = await token(), [full] = await call(`/rest/v1/diary_entries?select=data&id=eq.${row.id}`, { token: t });
    let photo, thumb = mine?.thumb;
    if (mine && photoOf(mine) === +row.photo_at) photo = await Store.photo(row.id);
    if (!photo) { photo = await toUrl(await call(`/storage/v1/object/authenticated/${BUCKET}/${file(row.id, row.photo_at)}`, { token: t, raw: true })); thumb = await thumbOf(photo); }
    const ok = clean({ entry: { ...full.data, id: row.id, thumb, updatedAt: +row.updated_at, photoAt: +row.photo_at }, photo });
    if (!ok) throw fail('broken');
    // 받는 사이에 이 기기에서 또 고쳤으면 그대로 둠
    const now = (await Store.all()).find(x => x.id === row.id);
    if (marks().removed[row.id] || (now && timeOf(now) > +row.updated_at)) return false;
    await Store.save(ok.entry, ok.photo); return true;
  }

  async function round(tools) {
    const t = await token(), rows = [];
    for (let from = 0; ; from += 1000) {
      const part = await call(`/rest/v1/diary_entries?select=id,updated_at,photo_at,photo_size,deleted&order=id&limit=1000&offset=${from}`, { token: t });
      rows.push(...part); if (part.length < 1000) break;
    }
    const mine = new Map((await Store.all()).map(e => [e.id, e])), far = new Map(rows.map(r => [r.id, r])), out = { sent: 0, got: 0, removed: 0, failed: 0 };
    const start = marks(), keepRow = r => { if (r) far.set(r.id, r); };
    for (const id of new Set([...mine.keys(), ...far.keys(), ...Object.keys(start.removed)])) {
      try {
        const e = mine.get(id), r = far.get(id), cut = e ? 0 : start.removed[id];
        if (cut) {
          if (r && !r.deleted && cut >= +r.updated_at) {
            const s = await token();
            if ((await put({ id, data: null, updated_at: cut, photo_at: 0, photo_size: 0, deleted: true }, s)).length) { far.delete(id); await dropPhoto(file(id, r.photo_at), s); }
          } else if (r && !r.deleted) { const m = marks(); delete m.removed[id]; write(MARKS, m); if (await pull(r, null, tools)) out.got++; continue; }
          const m = marks(); delete m.removed[id]; write(MARKS, m);
        } else if (e && !r) { keepRow(await push(e)); out.sent++; }
        else if (e && r.deleted) {
          if (+r.updated_at >= timeOf(e)) { const m = marks(); if (!m.gone.includes(id)) m.gone.push(id); write(MARKS, m); await Store.remove(id); out.removed++; }
          else { keepRow(await push(e, r)); out.sent++; }
        } else if (e && timeOf(e) > +r.updated_at) { keepRow(await push(e, r)); out.sent++; }
        else if (!r.deleted && (!e || timeOf(e) < +r.updated_at)) { if (await pull(r, e, tools)) out.got++; }
        else if (e && !e.updatedAt) keepRow(await settle(e, r, out));
      } catch (err) { if (err.code === 'login' || err.code === 'offline') throw err; out.failed++; }
    }
    const live = [...far.values()].filter(r => !r.deleted); out.count = live.length; out.bytes = live.reduce((n, r) => n + r.photo_size, 0);
    return out;
  }
  // 연동을 쓰기 전에 두 기기에서 따로 고친 기록: 어느 쪽도 버리지 않고 이 기기 것을 한 장 더 남김
  async function settle(e, r, out) {
    const [full] = await call(`/rest/v1/diary_entries?select=data&id=eq.${r.id}`, { token: await token() }), d = full.data, photo = await Store.photo(e.id);
    let added; const same = ['date', 'title', 'memo', 'pick'].every(k => e[k] === d[k]) && e.colors.join() === d.colors.join();
    if (!same) { const copy = { ...e, id: `${e.id.slice(0, 50)}-2`, updatedAt: Date.now(), photoAt: photoOf(e) }; await Store.save(copy, photo); added = await push(copy); out.sent++; await Store.save({ ...e, ...d, thumb: e.thumb, updatedAt: +r.updated_at, photoAt: +r.photo_at }, photo); out.got++; }
    else await Store.save({ ...e, updatedAt: +r.updated_at, photoAt: +r.photo_at }, photo);
    return added;
  }

  let running, again = false;
  // 여러 번 불러도 한 번에 하나만. 도는 중에 또 부르면 끝난 뒤 한 번 더
  function run(tools) {
    if (!me()) return Promise.resolve(null);
    if (running) { again = true; return running; }
    const work = () => round(tools);
    running = (async () => {
      let sum;
      do { again = false; const o = navigator.locks ? await navigator.locks.request('color-diary-sync', work) : await work(); sum = sum ? { ...o, sent: o.sent + sum.sent, got: o.got + sum.got, removed: o.removed + sum.removed } : o; } while (again && me());
      return { ...sum, at: Date.now() };
    })().finally(() => { running = null; });
    return running;
  }
  window.Sync = {
    me, login, logout, run,
    removed: id => { const m = marks(); m.removed[id] = Date.now(); if (!m.gone.includes(id)) m.gone.push(id); write(MARKS, m); },
    wasRemoved: id => marks().gone.includes(id),
    back: id => { const m = marks(); delete m.removed[id]; m.gone = m.gone.filter(x => x !== id); write(MARKS, m); },
  };
})();
