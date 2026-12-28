// 기록 저장소: 이 기기의 브라우저(IndexedDB). 온라인으로 보내는 일은 sync.js가 로그인한 주인 기기에서만 함.
(() => {
  let opening;
  const open = () => opening ||= new Promise((ok, no) => {
    const r = indexedDB.open('colorm-color-diary', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('entries', { keyPath: 'id' });
      r.result.createObjectStore('photos', { keyPath: 'id' }); // 큰 사진은 따로 두어 목록을 가볍게
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { opening = null; no(r.error); };
  });
  async function run(mode, work) {
    const db = await open();
    return new Promise((ok, no) => {
      const t = db.transaction(['entries', 'photos'], mode);
      const req = work(t.objectStore('entries'), t.objectStore('photos'));
      t.oncomplete = () => ok(req && req.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  }
  window.Store = {
    all: () => run('readonly', e => e.getAll()),
    photo: id => run('readonly', (e, p) => p.get(id)).then(r => r && r.data),
    photos: () => run('readonly', (e, p) => p.getAll()),
    save: (entry, photo) => run('readwrite', (e, p) => { e.put(entry); p.put({ id: entry.id, data: photo }); }),
    saveMany: list => run('readwrite', (e, p) => { for (const x of list) { e.put(x.entry); p.put({ id: x.entry.id, data: x.photo }); } }),
    remove: id => run('readwrite', (e, p) => { e.delete(id); p.delete(id); }),
  };
})();
