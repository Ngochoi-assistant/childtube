// ChildTube — Giao diện bố mẹ (bước 2): Tổng quan · Ghi nhanh trong ngày · Nhật ký (dòng thời gian + thư viện ảnh) · Trung tâm phê duyệt.
// Máy chủ: cloudflare/src/journal.ts. Dùng S, rpc, sheet, toast, esc, thumb, render, tab của app.js.

const P = { ov: null, jr: null, gal: null, ap: null, jSeg: 'time', jChild: '', jKind: '' };
const MOOD = [['vui', '😄', 'Vui'], ['bình thường', '🙂', 'Bình thường'], ['mệt', '🥱', 'Mệt'], ['buồn', '😢', 'Buồn'], ['cáu', '😠', 'Cáu']];
const MOOD_ICON = Object.fromEntries(MOOD.map(([k, i]) => [k, i]));
const JMOOD = [['vui', '😄'], ['bình thường', '🙂'], ['mệt', '🥱'], ['buồn', '😢'], ['cáu', '😠']];   // cảm xúc của bé (giống ghi nhanh)
const JKIND = { checkin: ['☀️', 'Ghi nhanh'], note: ['📝', 'Ghi chú'], milestone: ['🌟', 'Cột mốc'], achievement: ['🏆', 'Thành tích'], feedback: ['🧑‍🏫', 'Nhận xét'], activity: ['🎨', 'Hoạt động'] };
const PRIV = { family: '👨‍👩‍👧 Gia đình', parents: '🔒 Chỉ bố mẹ', sensitive: '⚠️ Nhạy cảm' };
const INTERESTS = ['khủng long', 'xe cộ', 'vũ trụ', 'động vật', 'vẽ', 'âm nhạc', 'xếp hình', 'sách', 'robot', 'nấu ăn', 'thể thao', 'thiên nhiên'];
const ACTIVITIES = ['đọc sách', 'vẽ', 'chơi ngoài trời', 'xếp hình', 'hát', 'nấu ăn cùng bố mẹ', 'thí nghiệm', 'xem TV', 'chơi với bạn'];
const mediaUrl = (u) => (u ? (/^https?:/.test(u) ? u : CT_CONFIG.url + u) : '');
const kidOf = (id) => (S.children || []).find((c) => c.id === id);
const kidLabel = (id) => { const c = kidOf(id); return c ? `${esc(c.emoji)} ${esc(c.name)}` : '👨‍👩‍👧 Cả nhà'; };
const jDay = (d) => {
  const t = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), y = new Date(Date.now() + 7 * 3600e3 - 864e5).toISOString().slice(0, 10);
  if (d === t) return 'Hôm nay'; if (d === y) return 'Hôm qua';
  const [Y, M, D] = d.split('-'); return `${+D} tháng ${+M}${Y !== t.slice(0, 4) ? ' ' + Y : ''}`;
};
const mins = (s) => Math.round((s || 0) / 60);
// Giờ:phút của bài: giờ bố mẹ chọn (data.time), không có thì giờ đăng nếu đăng đúng ngày đó (giờ Việt Nam)
const vnNow = () => new Date(Date.now() + 7 * 3600e3).toISOString();
const jTime = (e) => {
  const d = e.data || {};
  if (d.time) return d.time;
  if (!e.created_at) return '';
  const t = new Date(new Date(e.created_at).getTime() + 7 * 3600e3).toISOString();
  return t.slice(0, 10) === e.day ? t.slice(11, 16) : '';
};
const jWhen = (e) => { const t = jTime(e); return e.day ? jDay(e.day) + (t ? ' lúc ' + t : '') : t; };

// ---------- Tổng quan ----------
async function renderHome() {
  const v = $('#view');
  if (!P.ov) v.innerHTML = '<div class="empty"><span class="spin"></span></div>';
  try { P.ov = await rpc('ct_overview'); } catch (e) { return toast(e.message, true); }
  if (tab === 'home') v.innerHTML = viewHome();
}
function viewHome() {
  const o = P.ov, h = new Date().getHours();
  const hello = h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const kids = o.children.length ? o.children.map((c) => `<div class="pt-kid">
      <div class="pt-kav">${esc(c.emoji)}</div>
      <div class="pt-kinfo"><b>${esc(c.name)}</b><span class="m">${esc((kidOf(c.id) && ageOf(kidOf(c.id).birth)) || c.band_label)}</span>
        <span class="m">${c.last_checkin ? `${MOOD_ICON[c.last_checkin.mood] || '📝'} ${jDay(c.last_checkin.day)}${c.last_checkin.interests && c.last_checkin.interests.length ? ' · thích ' + esc(c.last_checkin.interests.slice(0, 2).join(', ')) : ''}` : 'Chưa ghi hôm nay'}</span></div>
      <button class="btn small primary-s" data-a="P-check" data-id="${c.id}">☀️ Ghi nhanh</button></div>`).join('')
    : '<div class="empty">Chưa có hồ sơ bé. <button class="btn small" data-a="go-settings">Thêm hồ sơ bé</button></div>';
  const used = mins(o.watch.today), lim = o.limit;
  const a = o.approvals;
  const chips = [a.videos && `🎬 ${a.videos} video`, a.drafts && `📝 ${a.drafts} giáo trình nháp`, a.ai_proposals && `🤖 ${a.ai_proposals} đề xuất AI`, a.requests && `🧩 ${a.requests} đề xuất khác`].filter(Boolean);
  const learn = o.learning.map((g) => `<div class="row tap" data-a="P-cur" data-id="${g.id}">
      <div class="av">${esc(g.emoji || '📘')}</div>
      <div class="info"><div class="t">${esc(g.name)}</div>
        <div class="m">${g.child_id ? kidLabel(g.child_id) + ' · ' : ''}${g.done}/${g.total} bài${g.next ? ' · tiếp: ' + esc(g.next.title) : ' · đã học xong 🎉'}</div>
        <div class="bar sm"><i style="width:${Math.round(g.done / g.total * 100)}%"></i></div></div><span class="m">›</span></div>`).join('');
  return `<div class="pt-hello"><b>${hello}!</b><span class="m">${esc(o.family || '')} · ${jDay(o.today)}</span></div>
  <div class="card pt-kids">${kids}</div>
  <div class="pt-grid">
    <div class="card pt-stat tap" data-a="P-hist"><span class="m">📺 Hôm nay bé đã xem</span><b>${used} phút</b>
      ${lim ? `<div class="bar sm"><i style="width:${Math.min(100, Math.round(used / lim * 100))}%"></i></div><span class="m">giới hạn ${lim} phút · tuần này ${mins(o.watch.week)} phút</span>` : `<span class="m">tuần này ${mins(o.watch.week)} phút</span>`}</div>
    <div class="card pt-stat tap ${a.total ? 'warn' : ''}" data-a="P-review"><span class="m">✅ Chờ bạn duyệt</span><b>${a.total || 'Không có'}</b>
      <span class="m">${chips.length ? chips.join(' · ') : 'Mọi thứ đã xong 🎉'}</span></div>
  </div>
  ${learn ? `<h2>📚 Đang học<button class="btn small" data-a="P-groups">Tất cả</button></h2><div class="card">${learn}</div>` : ''}
  <h2>📔 Nhật ký gần đây<button class="btn small" data-a="P-new">+ Ghi</button></h2>
  <div class="card">${o.recent.length ? o.recent.map((e) => entryRow(e, true)).join('') : '<div class="empty">Ghi lại khoảnh khắc của bé: câu hỏi hay, việc bé tự làm được, ảnh hoạt động…</div>'}
    ${o.recent.length ? '<button class="btn link" data-a="P-journal">Xem cả Nhật ký ›</button>' : ''}</div>
  <div class="pt-grid">
    <div class="card pt-stat tap" data-a="P-list"><span class="m">📺 Kênh & video bé được xem</span><b>${S.sources.length}</b><span class="m">Thêm link YouTube, đổi cách duyệt</span></div>
    <div class="card pt-stat tap" data-a="P-ai"><span class="m">🤖 Trợ lý AI</span><b>Soạn giáo trình</b><span class="m">Nói yêu cầu, AI tìm video và đề xuất</span></div>
  </div>`;
}

// ---------- Ghi nhanh (một chạm) ----------
function checkinSheet(childId) {
  const kids = S.children || [];
  const st = { child: childId || (kids[0] && kids[0].id) || null, mood: null, interests: new Set(), activities: new Set() };
  const recent = [...new Set(((P.jr || []).concat(P.ov ? P.ov.recent : [])).flatMap((e) => (e.data && e.data.interests) || []))];
  const ints = [...new Set([...recent, ...INTERESTS])].slice(0, 16);
  const chip = (grp, v) => `<button class="chip" data-a="ck-${grp}" data-v="${esc(v)}">${esc(v)}</button>`;
  const mediaOk = S.consents && S.consents.media_storage;
  sheet(`<h3>☀️ Ghi nhanh hôm nay</h3>
    ${kids.length > 1 ? `<div class="chips">${kids.map((k) => `<button class="chip ${k.id === st.child ? 'on' : ''}" data-a="ck-kid" data-v="${k.id}">${esc(k.emoji)} ${esc(k.name)}</button>`).join('')}</div>` : ''}
    <label>Hôm nay bé thế nào?</label>
    <div class="pt-moods">${MOOD.map(([k, i, t]) => `<button class="pt-mood" data-a="ck-mood" data-v="${k}"><span>${i}</span>${t}</button>`).join('')}</div>
    <label>Bé thích / hỏi về</label><div class="chips">${ints.map((v) => chip('int', v)).join('')}</div>
    <div class="add"><input id="ck-new" placeholder="Thêm điều bé thích…" maxlength="40"><button class="btn" data-a="ck-add">+</button></div>
    <label>Hôm nay bé đã</label><div class="chips">${ACTIVITIES.map((v) => chip('act', v)).join('')}</div>
    <label>Ghi thêm (không bắt buộc)</label><textarea id="ck-note" rows="2" placeholder="Ví dụ: bé hỏi vì sao trời mưa…"></textarea>
    ${mediaOk ? '<label class="btn small pt-file">📷 Thêm ảnh/video<input type="file" id="ck-files" accept="image/*,video/*" multiple hidden></label><div id="ck-prev" class="pt-prev"></div>'
      : '<div class="hint">Muốn đính kèm ảnh? Bật "Lưu ảnh, video của bé" trong Cài đặt → Quyền riêng tư.</div>'}
    <label>Ai được xem</label><select id="ck-priv">${Object.entries(PRIV).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>
    <button class="btn primary" data-a="ck-save">Lưu</button>`, async (a, b) => {
    const tog = (set) => { const v = b.dataset.v; if (set.has(v)) set.delete(v); else set.add(v); b.classList.toggle('on'); };
    if (a === 'ck-kid') { st.child = b.dataset.v; document.querySelectorAll('[data-a=ck-kid]').forEach((x) => x.classList.toggle('on', x === b)); return; }
    if (a === 'ck-mood') { st.mood = b.dataset.v; document.querySelectorAll('.pt-mood').forEach((x) => x.classList.toggle('on', x === b)); return; }
    if (a === 'ck-int') return tog(st.interests);
    if (a === 'ck-act') return tog(st.activities);
    if (a === 'ck-add') {
      const t = $('#ck-new').value.trim(); if (!t) return;
      st.interests.add(t); $('#ck-new').value = '';
      b.closest('.add').previousElementSibling.insertAdjacentHTML('beforeend', `<button class="chip on" data-a="ck-int" data-v="${esc(t)}">${esc(t)}</button>`);
      return;
    }
    if (a === 'ck-save') {
      st.saved = await saveWithFiles(b, () => rpc('ct_journal_save', { p_id: st.saved || null, p: { kind: 'checkin', child_id: st.child, mood: st.mood, interests: [...st.interests], activities: [...st.activities], body: $('#ck-note').value, privacy: $('#ck-priv').value } }), $('#ck-files'), 'Đã ghi lại 🌱') || st.saved;
    }
  });
  sheetChange = (e) => { if (e.target.id === 'ck-files') previewFiles(e.target, $('#ck-prev')); };
}

// ---------- Ảnh/video: xem trước, thu nhỏ, tải lên ----------
function previewFiles(input, box) {
  if (!box) return;
  box.innerHTML = [...input.files].slice(0, 12).map((f) => f.type.startsWith('image/') ? `<img src="${URL.createObjectURL(f)}" alt="">` : `<span class="pt-vid">🎬 ${esc(f.name.slice(0, 18))}</span>`).join('');
}
// Kích thước + ảnh bìa (khung hình ở giây 0,5, cạnh dài 720px) của video vừa chọn: bảng tin hiện ảnh bìa ngay, chỉ tải video khi bấm ▶
function videoSize(file) {
  return new Promise((done) => {
    const v = document.createElement('video'), u = URL.createObjectURL(file);
    let w = null, h = null;
    const end = (poster) => { clearTimeout(t); URL.revokeObjectURL(u); done({ w, h, poster: poster || null }); };
    const t = setTimeout(() => end(null), 6000);
    v.preload = 'auto'; v.muted = true; v.playsInline = true;
    v.onloadedmetadata = () => { w = v.videoWidth || null; h = v.videoHeight || null; try { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); } catch (e) { end(null); } };
    v.onseeked = () => posterOf(v).then(end, () => end(null));
    v.onerror = () => end(null);
    v.src = u;
  });
}
// Chụp khung hình đang hiện của thẻ <video> thành JPEG nhỏ (null nếu không chụp được)
function posterOf(v) {
  return new Promise((ok) => {
    try {
      if (!v.videoWidth) return ok(null);
      const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
      c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      c.toBlob((b) => ok(b && b.size > 2000 && b.size < 400 * 1024 ? b : null), 'image/jpeg', 0.72);
    } catch (e) { ok(null); }   // video khác nguồn chưa cho đọc: bỏ qua
  });
}
const posterFor = new WeakMap();   // tệp video → ảnh bìa đã chụp
function sendPoster(id, blob, tok) {
  return upFetch('/media/v1/poster?id=' + id, { method: 'POST', headers: { Authorization: 'Bearer ' + (tok || UpQ.tok()), 'Content-Type': 'image/jpeg' }, body: blob }, 2);
}
async function shrink(file) {
  if ((file.type || mimeOf(file)).startsWith('video/')) { const d = await videoSize(file); return { blob: file, type: file.type || mimeOf(file), w: d.w, h: d.h, poster: d.poster }; }
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return { blob: file, type: file.type, w: null, h: null };
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
    return { blob, type: 'image/jpeg', w, h };
  } catch (e) { return { blob: file, type: file.type, w: null, h: null }; }   // HEIC… trình duyệt không đọc được: gửi nguyên tệp
}
// Tệp nhỏ gửi một lần; video lớn gửi từng phần 8 MB (tối đa 500 MB), mỗi phần thử lại 3 lần khi mạng chập chờn.
// Tệp đã gửi xong được nhớ lại, nên bấm "Thử tải lại" chỉ gửi những tệp còn thiếu. Trả về số tệp chưa gửi được.
const sentFiles = new WeakSet();
const BIG = 8 * 1024 * 1024;
const mimeOf = (f) => f.type || ({ mov: 'video/quicktime', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', heic: 'image/heic', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' }[(f.name.split('.').pop() || '').toLowerCase()] || '');
async function upFetch(path, opt, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(CT_CONFIG.url + path, opt);
      const j = await r.json().catch(() => ({}));
      if (r.ok) return j;
      if (r.status < 500 || i >= tries) throw Object.assign(new Error((j && j.message) || 'Tải lên lỗi (' + r.status + ')'), { status: r.status });
    } catch (e) { if (i >= tries || !(e instanceof TypeError)) throw e; }   // TypeError = mất mạng giữa chừng: thử lại
    await new Promise((ok) => setTimeout(ok, 1500 * i));
  }
}
// Gửi kèm tiến độ (fetch không báo được % khi tải lên): XHR, thử lại khi mạng chập chờn / máy chủ lỗi 5xx
function upXhr(path, opt, onProg, tries = 3) {
  const once = () => new Promise((ok, bad) => {
    const x = new XMLHttpRequest();
    x.open(opt.method || 'POST', /^https?:/.test(path) ? path : CT_CONFIG.url + path);
    Object.entries(opt.headers || {}).forEach(([k, v]) => x.setRequestHeader(k, v));
    if (onProg) x.upload.onprogress = (e) => { if (e.lengthComputable) onProg(e.loaded); };
    x.onload = () => {
      let j = {}; try { j = JSON.parse(x.responseText || '{}'); } catch (e) { j = {}; }
      if (x.status >= 200 && x.status < 300) ok(Object.assign(j, { etag: j.etag || (x.getResponseHeader('ETag') || '').replace(/"/g, '') }));
      else bad(Object.assign(new Error((j && j.message) || 'Tải lên lỗi (' + x.status + ')'), { status: x.status, retry: x.status >= 500 }));
    };
    x.onerror = x.ontimeout = () => bad(Object.assign(new Error('Mất mạng khi đang tải lên'), { retry: true }));
    x.send(opt.body);
  });
  return (async () => {
    for (let i = 1; ; i++) {
      try { return await once(); } catch (e) { if (i >= tries || !e.retry) throw e; if (onProg) onProg(0); }
      await new Promise((ok) => setTimeout(ok, 1500 * i));
    }
  })();
}
// entryId: id mục Nhật ký, hoặc 'msg=<id>' để gắn vào tin nhắn. pct(0..1) báo tiến độ của tệp này.
// entryId cũng có thể là 'stage=1' (gửi trước khi lưu bài). Trả về { id, url } của tệp.
// Máy chủ có link thẳng vào R2 (st.urls): mọi tệp gửi thẳng vào kho, không qua Worker (đường qua Worker từ VN chỉ ~0,1 MB/giây).
// Không có: tệp nhỏ gửi một lần qua Worker, video lớn gửi 5 phần 8 MB cùng lúc qua Worker.
let upDirect = null;   // null = chưa biết máy chủ có link thẳng không
async function sendFile(entryId, f, tok, pct) {
  const r = await sendFile0(entryId, f, tok, pct);
  const pst = posterFor.get(f);
  if (r && r.id && pst) await sendPoster(r.id, pst, tok).catch(() => {});   // thiếu ảnh bìa: video vẫn dùng được
  return r;
}
async function sendFile0(entryId, f, tok, pct) {
  const H = { Authorization: 'Bearer ' + tok };
  const q = String(entryId).includes('=') ? String(entryId) : 'entry=' + entryId, msg = q.startsWith('msg=') ? q.slice(4) : null;
  const s = await shrink(f), type = s.type || mimeOf(f), size = s.blob.size;
  if (s.poster) posterFor.set(f, s.poster);
  pct(0);
  if (size <= BIG && upDirect === false) {
    const r = await upXhr(`/media/v1/upload?${q}${s.w ? `&w=${s.w}&h=${s.h}` : ''}`, { method: 'POST', headers: { ...H, 'Content-Type': type }, body: s.blob }, (n) => pct(n / size), 2);
    pct(1);
    return r;
  }
  let st;
  try { st = await upFetch(`/media/v1/upload/start?${q}&mime=${encodeURIComponent(type)}&size=${size}${s.w ? `&w=${s.w}&h=${s.h}` : ''}`, { method: 'POST', headers: H }); }
  catch (e) {   // máy chủ bản cũ chưa có tải từng phần: gửi một lần nếu ≤ 50 MB
    if (e.status !== 404 || size > 50 * 1024 * 1024) throw e;
    return upXhr(`/media/v1/upload?${q}`, { method: 'POST', headers: { ...H, 'Content-Type': type }, body: s.blob }, (n) => pct(n / size), 1);
  }
  const jobs = [];
  for (let n = 1, o = 0; o < size; n++, o += st.part) jobs.push({ n, o });
  const direct = upDirect = !!(st.urls && st.urls.length === jobs.length);
  const sent = {}, parts = [];
  const tick = () => pct(Object.values(sent).reduce((a, b) => a + b, 0) / size);
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const { n, o } = jobs[next++];
      const r = await upXhr(direct ? st.urls[n - 1] : `/media/v1/upload/part?${msg ? 'msg=' + msg + '&' : ''}id=${st.id}&upload=${encodeURIComponent(st.upload)}&n=${n}`,
        { method: 'PUT', headers: direct ? {} : H, body: s.blob.slice(o, o + st.part) }, (b) => { sent[n] = b; tick(); }, direct ? 5 : 3);
      parts.push({ n, etag: r.etag });
      sent[n] = Math.min(st.part, size - o); tick();
    }
  };
  await Promise.all(jobs.slice(0, 5).map(worker));
  parts.sort((a, b) => a.n - b.n);
  const stage = q === 'stage=1';
  const r = await upFetch('/media/v1/upload/done' + (msg ? '?msg=' + msg : stage ? '?stage=1' : ''), { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: st.id, upload: st.upload, entry: msg || stage ? null : entryId, msg, stage, mime: type, parts, w: s.w, h: s.h }) });
  pct(1);
  return r;
}
// Gửi tối đa 2 tệp cùng lúc; nút hiện tiến độ chung "Đang tải 2/5 tệp · 40%"
async function uploadFiles(entryId, input, btn) {
  if (!input || !input.files || !input.files.length) return 0;
  const tok = (JSON.parse(localStorage.getItem('ct-session') || '{}') || {}).access_token;
  const files = [...input.files].slice(0, 12).filter((f) => !sentFiles.has(f));
  const total = files.reduce((a, f) => a + f.size, 0) || 1, prog = new Map();
  let bad = 0, done = 0, next = 0;
  const vids = files.filter((f) => (f.type || mimeOf(f)).startsWith('video/')).length;
  const what = vids === files.length ? 'video' : vids ? 'ảnh/video' : 'ảnh';
  const show = () => {
    const p = [...prog.entries()].reduce((a, [f, x]) => a + x * f.size, 0) / total;
    const t = `Đang tải ${what} ${Math.min(done + 1, files.length)}/${files.length} · ${Math.round(p * 100)}%`;
    if (btn) btn.textContent = t; else toast(t);
  };
  const worker = async () => {
    while (next < files.length) {
      const f = files[next++];
      if (f.size > 500 * 1024 * 1024) { bad++; toast(f.name + ': quá 500 MB. Hãy cắt ngắn video rồi thử lại.', true); continue; }
      try { await sendFile(entryId, f, tok, (x) => { prog.set(f, x); show(); }); sentFiles.add(f); prog.set(f, 1); }
      catch (e) { bad++; prog.delete(f); toast(f.name + ': ' + e.message, true); }
      done++; show();
    }
  };
  show();
  await Promise.all([worker(), worker()]);
  return bad;
}
// Lưu bài trước, rồi gửi ảnh/video. Nếu có tệp lỗi: giữ nguyên khung soạn, lần bấm sau chỉ sửa bài đó + gửi tệp còn thiếu (không tạo bài trùng).
async function saveWithFiles(b, saveFn, input, doneMsg) {
  b.disabled = true;
  const txt = b.dataset.txt || (b.dataset.txt = b.textContent);
  try {
    const id = await saveFn();
    const bad = await uploadFiles(id, input, b);
    if (bad) { b.disabled = false; b.textContent = '↻ Thử tải lại ' + bad + ' tệp'; toast(`Đã lưu bài, còn ${bad} tệp chưa tải lên. Bấm "Thử tải lại".`, true); return id; }
    closeSheet(); toast(doneMsg); P.ov = null; P.jr = null; P.gal = null;
    if (typeof Feed !== 'undefined') Feed.list = null;
    render();
    return id;
  } catch (e) { b.disabled = false; b.textContent = txt; toast(e.message, true); return null; }
}

// ---------- Nhật ký ----------
function entryRow(e, compact) {
  const k = JKIND[e.kind] || ['📝', ''];
  const d = e.data || {};
  const chips = [d.mood && `${MOOD_ICON[d.mood] || ''} ${esc(d.mood)}`, ...(d.interests || []).map((x) => '❤️ ' + esc(x)), ...(d.activities || []).map((x) => '✔ ' + esc(x))].filter(Boolean);
  const media = (e.media || []).filter((m) => m.url);
  return `<div class="pt-entry ${compact ? 'compact' : ''}">
    <div class="pt-eh"><span class="pt-ei">${k[0]}</span><div class="pt-et"><b>${esc(e.title || k[1])}</b>
      <span class="m">${kidLabel(e.child_id)} · ${jWhen(e)}${e.source === 'teacher' ? ' · 🧑‍🏫 giáo viên' : ''}</span></div>
      ${compact ? '' : `<span class="badge">${PRIV[e.privacy] || ''}</span>`}</div>
    ${e.body ? `<div class="pt-eb">${esc(e.body)}</div>` : ''}
    ${chips.length ? `<div class="pt-echips">${chips.slice(0, compact ? 4 : 20).map((c) => `<span>${c}</span>`).join('')}</div>` : ''}
    ${media.length ? `<div class="pt-media ${media.length === 1 ? 'one' : ''}">${media.slice(0, compact ? 3 : 12).map((m) => m.mime.startsWith('image/')
      ? `<img src="${esc(mediaUrl(m.url))}" alt="" loading="lazy" data-a="P-img" data-src="${esc(mediaUrl(m.url))}">`
      : `<video src="${esc(mediaUrl(m.url))}" controls playsinline preload="metadata"></video>`).join('')}</div>` : ''}
    ${compact || !(e.mine || (S.me && ['owner', 'parent'].includes(S.me.role))) ? '' : `<div class="pt-eact"><button class="btn small" data-a="P-edit" data-id="${e.id}">✎ Sửa</button><button class="btn small" data-a="P-del" data-id="${e.id}">🗑 Xoá</button></div>`}
  </div>`;
}
async function renderJournal() {
  const v = $('#view');
  if (!P.jr) v.innerHTML = '<div class="empty"><span class="spin"></span></div>';
  try {
    if (P.jSeg === 'gal') P.gal = await rpc('ct_journal_list', { p_media: true, p_child: P.jChild || null });
    else P.jr = await rpc('ct_journal_list', { p_child: P.jChild || null, p_kind: P.jKind || null });
  } catch (e) { return toast(e.message, true); }
  if (tab === 'journal') v.innerHTML = viewJournal();
}
function viewJournal() {
  const seg = (k, t) => `<button class="chip ${P.jSeg === k ? 'on' : ''}" data-a="P-seg" data-v="${k}">${t}</button>`;
  const kids = S.children || [];
  const kc = kids.length ? `<div class="chips strip">${[['', 'Tất cả bé'], ...kids.map((k) => [k.id, `${k.emoji} ${k.name}`])].map(([k, t]) => `<button class="chip ${P.jChild === k ? 'on' : ''}" data-a="P-kid" data-v="${k}">${esc(t)}</button>`).join('')}</div>` : '';
  let body;
  if (P.jSeg === 'gal') {
    const media = (P.gal || []).flatMap((e) => e.media.filter((m) => m.url).map((m) => ({ ...m, e })));
    body = media.length ? `<div class="pt-gallery">${media.map((m) => m.mime.startsWith('image/')
      ? `<img src="${esc(mediaUrl(m.url))}" alt="" loading="lazy" data-a="P-img" data-src="${esc(mediaUrl(m.url))}" data-cap="${esc((m.e.title || '') + ' · ' + jDay(m.e.day))}">`
      : `<video src="${esc(mediaUrl(m.url))}" preload="metadata" controls playsinline></video>`).join('')}</div>`
      : '<div class="card"><div class="empty">Chưa có ảnh/video. Thêm ảnh khi ghi nhanh hoặc ghi Nhật ký.</div></div>';
  } else {
    const kinds = `<div class="chips strip">${[['', 'Mọi loại'], ...Object.entries(JKIND).map(([k, [i, t]]) => [k, i + ' ' + t])].map(([k, t]) => `<button class="chip ${P.jKind === k ? 'on' : ''}" data-a="P-kind" data-v="${k}">${t}</button>`).join('')}</div>`;
    const list = P.jr || [];
    const days = []; for (const e of list) { const last = days[days.length - 1]; if (last && last.day === e.day) last.items.push(e); else days.push({ day: e.day, items: [e] }); }
    body = kinds + (days.length ? days.map((d) => `<div class="pt-day"><div class="pt-dayh">${jDay(d.day)}</div><div class="card">${d.items.map((e) => entryRow(e, false)).join('')}</div></div>`).join('')
      : '<div class="card"><div class="empty">Chưa có mục ghi nào. Bấm <b>+ Ghi</b> để bắt đầu Nhật ký của bé.</div></div>');
  }
  return `<h2>📔 Nhật ký của bé<button class="btn small primary-s" data-a="P-new">+ Ghi</button></h2>
    <div class="lb-seg">${seg('time', '🗓 Dòng thời gian')}${seg('gal', '🖼 Thư viện ảnh')}</div>${kc}${body}`;
}
function entrySheet(e, opts) {
  const kids = S.children || [], isNew = !e;
  e = e || { kind: 'note', title: '', body: '', day: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), child_id: kids[0] ? kids[0].id : null, privacy: 'family', media: [] };
  const mediaOk = S.consents && S.consents.media_storage;
  let savedId = isNew ? null : e.id;
  const grp = 'je' + Date.now();   // nhóm tệp của khung soạn này trong hàng đợi tải lên
  sheet(`<h3>${isNew ? '📝 Ghi Nhật ký' : '✎ Sửa mục ghi'}</h3>
    <label>Loại</label><select id="je-kind">${Object.entries(JKIND).filter(([k]) => k !== 'feedback' && k !== 'checkin').map(([k, [i, t]]) => `<option value="${k}" ${e.kind === k ? 'selected' : ''}>${i} ${t}</option>`).join('')}</select>
    <label>Bé</label><select id="je-kid"><option value="">👨‍👩‍👧 Cả nhà</option>${kids.map((k) => `<option value="${k.id}" ${e.child_id === k.id ? 'selected' : ''}>${esc(k.emoji)} ${esc(k.name)}</option>`).join('')}</select>
    <button type="button" class="je-fa" id="je-fa" data-a="je-fa"></button>
    <label>Tiêu đề</label><input id="je-title" value="${esc(e.title)}" maxlength="120" placeholder="Ví dụ: Bin tự đi xe đạp">
    <label>Nội dung</label><textarea id="je-body" rows="4" placeholder="Chuyện gì đã xảy ra, bé nói gì, cảm xúc thế nào…">${esc(e.body)}</textarea>
    <div class="pt-two"><div><label>Ngày</label><input id="je-day" type="date" value="${esc(e.day)}"></div>
      <div><label>Giờ</label><input id="je-time" type="time" value="${esc(isNew ? vnNow().slice(11, 16) : jTime(e))}"></div></div>
    <label>Ai được xem</label><select id="je-priv">${Object.entries(PRIV).map(([k, t]) => `<option value="${k}" ${e.privacy === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
    ${mediaOk ? `<label class="btn small pt-file">📷 Thêm ảnh/video<input type="file" id="je-files" accept="image/*,video/*" multiple hidden></label><div id="je-prev" class="pt-prev up-prev" data-group="${grp}"></div>`
      : '<div class="hint">Muốn đính kèm ảnh? Bật "Lưu ảnh, video của bé" trong Cài đặt → Quyền riêng tư.</div>'}
    <label class="pt-chk"><input type="checkbox" id="je-lesson" ${e.data && e.data.lesson ? 'checked' : ''}> 🎓 Video người thân dạy bé <span class="hint">— hiện ở mục “Người thân dạy” trên TV để bé xem lại</span></label>
    ${(e.media || []).length ? `<div class="pt-media">${e.media.filter((m) => m.url).map((m) => `<span class="pt-mx"><img src="${esc(mediaUrl(m.url))}" alt=""><button class="icon-btn" data-a="je-mdel" data-id="${m.id}">✕</button></span>`).join('')}</div>` : ''}
    <button class="btn primary" data-a="je-save">Lưu</button>`, async (a, b) => {
    if (a === 'je-mdel') { if (!confirm('Xoá ảnh này?')) return; try { await rpc('ct_media_delete', { p_id: b.dataset.id }); b.parentElement.remove(); } catch (err) { toast(err.message, true); } return; }
    if (a === 'je-fa-x') { fa = { feel: null, act: null }; return paintFa(); }
    if (a === 'je-fa') return feelPicker(fa, (r) => { fa = r; paintFa(); });
    if (a === 'je-up-x') return UpQ.remove(b.dataset.key);
    if (a !== 'je-save') return;
    const mood = fa.feel ? fa.feel.m || null : null;
    const files = UpQ.of(grp);
    if (!$('#je-title').value.trim() && !$('#je-body').value.trim() && !files.length && !fa.feel && !fa.act) return toast('Hãy ghi vài chữ hoặc thêm ảnh/video.', true);
    b.disabled = true; b.textContent = 'Đang đăng…';
    try {
      savedId = await rpc('ct_journal_save', { p_id: savedId, p: { kind: $('#je-kind').value, child_id: $('#je-kid').value || null, title: $('#je-title').value || (files.length && !$('#je-body').value.trim() ? (files.some((j) => j.vid) ? 'Video mới' : 'Ảnh mới') : ''), body: $('#je-body').value, day: $('#je-day').value, time: $('#je-time').value || null, privacy: $('#je-priv').value, lesson: $('#je-lesson').checked, mood, feel: fa.feel, act: fa.act } });
      const busy = UpQ.busy(grp);
      UpQ.bind(grp, savedId);   // tệp xong rồi gắn ngay, tệp đang tải gắn khi xong
      closeSheet(); toast(busy ? 'Đã đăng · ảnh/video đang tải tiếp' : 'Đã đăng');
      P.ov = null; P.jr = null; P.gal = null;
      if (typeof Feed !== 'undefined') Feed.list = null;
      render();
    } catch (err) { b.disabled = false; b.textContent = 'Lưu'; toast(err.message, true); }
  });
  sheetChange = (ev) => { if (ev.target.id === 'je-files') { UpQ.add(ev.target.files, grp); ev.target.value = ''; } };   // chọn là gửi ngay
  // Cảm xúc / hoạt động đang gắn (bài cũ chỉ có "mood" thì đổi sang cảm xúc tương ứng)
  const old = e.data || {}, legacy = !old.feel && old.mood ? FEELINGS.find((f) => f[2] === old.mood) : null;
  let fa = { feel: old.feel || (legacy ? { e: legacy[0], t: old.mood === 'bình thường' ? 'bình thường' : legacy[1], m: old.mood } : null), act: old.act || null };
  const paintFa = () => {
    const t = feelText(fa), el = $('#je-fa'); if (!el) return;
    el.innerHTML = t ? `<span class="je-fa-on">Bé ${t}</span><i data-a="je-fa-x" aria-label="Bỏ">✕</i>` : '<span>😊 Cảm xúc / Hoạt động của bé</span><em>›</em>';
  };
  paintFa();
  if (opts && opts.feel) setTimeout(() => feelPicker(fa, (r) => { fa = r; paintFa(); }), 50);
}
// ---------- Xem ảnh/video toàn màn hình (vuốt trái/phải), tải về máy ----------
// items: [{ url, mime }]. Trên iPhone, "Tải về" mở bảng chia sẻ để chọn "Lưu hình ảnh" / "Lưu video".
// Video dùng trình phát riêng giống YouTube: chạm để hiện/ẩn nút, ⏪10 ⏯ 10⏩, thanh tua, tắt tiếng,
// ⛶ phóng to / ⤡ thu nhỏ. Thoát: nút ✕, vuốt xuống, hoặc nút Quay lại của điện thoại (đang phóng to thì thu nhỏ trước).
function mediaViewer(items, start, cap) {
  items = (items || []).filter((m) => m && m.url);
  if (!items.length) return;
  let k = Math.max(0, Math.min(start || 0, items.length - 1)), ready = null, x0 = null, y0 = null, full = false, hideT = null;
  let el = $('#mv');
  if (!el) { el = document.createElement('div'); el.id = 'mv'; el.className = 'mv hidden'; document.body.appendChild(el); }
  const name = (m, i) => `childtube-${new Date().toISOString().slice(0, 10)}-${i + 1}.${({ 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/heic': 'heic', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' })[m.mime] || 'jpg'}`;
  const tm = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const vid = () => el.querySelector('.mv-stage video');
  const ctl = () => `<div class="vp-ctl">
      <div class="vp-mid"><button data-vp="b10" aria-label="Lùi 10 giây">⟲<small>10</small></button><button data-vp="pp" class="vp-pp" aria-label="Phát / tạm dừng">❚❚</button><button data-vp="f10" aria-label="Tới 10 giây">⟳<small>10</small></button></div>
      <div class="vp-bar"><span class="vp-t">0:00 / 0:00</span><input class="vp-seek" type="range" min="0" max="1000" value="0" aria-label="Tua">
        <button data-vp="mute" aria-label="Bật/tắt tiếng">🔊</button><button data-vp="fs" class="vp-fs" aria-label="Phóng to">⛶</button></div></div>`;
  const paint = () => {
    const m = items[k], isV = m.mime.startsWith('video/');
    ready = null;
    el.innerHTML = `<div class="mv-top"><button data-mv="x" aria-label="Đóng">✕</button><span>${items.length > 1 ? `${k + 1} / ${items.length}` : ''}</span><button data-mv="dl" class="mv-dl">⬇ Tải về</button></div>
      <div class="mv-stage${isV ? ' vp show' : ''}">${isV ? `<video src="${esc(m.url)}" playsinline webkit-playsinline autoplay preload="auto"></video>${ctl()}` : `<img src="${esc(m.url)}" alt="">`}</div>
      ${items.length > 1 ? `<button class="mv-nav l" data-mv="prev" aria-label="Trước">‹</button><button class="mv-nav r" data-mv="next" aria-label="Sau">›</button>` : ''}
      ${cap ? `<div class="mv-cap">${esc(cap)}</div>` : ''}`;
    if (isV) wire(vid());
  };
  // Hiện nút điều khiển; đang phát thì 3 giây sau tự ẩn
  const showCtl = (on = true) => {
    const st = el.querySelector('.mv-stage.vp'); if (!st) return;
    clearTimeout(hideT); st.classList.toggle('show', on);
    const v = vid();
    if (on && v && !v.paused) hideT = setTimeout(() => st.classList.remove('show'), 3000);
  };
  const wire = (v) => {
    const st = el.querySelector('.mv-stage'), seek = st.querySelector('.vp-seek'), t = st.querySelector('.vp-t'), pp = st.querySelector('.vp-pp'), mu = st.querySelector('[data-vp="mute"]');
    let drag = false;
    const upd = () => {
      const d = v.duration || 0;
      if (!drag) seek.value = d ? Math.round(v.currentTime / d * 1000) : 0;
      seek.style.setProperty('--p', (seek.value / 10) + '%');
      t.textContent = tm(v.currentTime) + ' / ' + tm(d);
    };
    const icon = () => { pp.textContent = v.ended ? '↻' : v.paused ? '▶' : '❚❚'; mu.textContent = v.muted ? '🔇' : '🔊'; };
    v.addEventListener('timeupdate', upd); v.addEventListener('loadedmetadata', upd); v.addEventListener('durationchange', upd);
    v.addEventListener('play', () => { icon(); showCtl(); }); v.addEventListener('pause', () => { icon(); showCtl(); });
    v.addEventListener('ended', () => { icon(); showCtl(); }); v.addEventListener('volumechange', icon);
    seek.addEventListener('input', () => { drag = true; showCtl(); seek.style.setProperty('--p', (seek.value / 10) + '%'); if (v.duration) t.textContent = tm(seek.value / 1000 * v.duration) + ' / ' + tm(v.duration); });
    seek.addEventListener('change', () => { drag = false; if (v.duration) v.currentTime = seek.value / 1000 * v.duration; showCtl(); });
    const p = v.play(); if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(() => icon()); });
    icon(); showCtl();
  };
  const vpAct = (a) => {
    const v = vid(); if (!v) return;
    if (a === 'pp') { if (v.ended) v.currentTime = 0; if (v.paused) v.play().catch(() => {}); else v.pause(); }
    else if (a === 'b10') v.currentTime = Math.max(0, v.currentTime - 10);
    else if (a === 'f10') v.currentTime = Math.min(v.duration || 0, v.currentTime + 10);
    else if (a === 'mute') v.muted = !v.muted;
    else if (a === 'fs') return setFull(!full);
    showCtl();
  };
  // Phóng to: Android/máy tính dùng toàn màn hình thật (video ngang thì xoay ngang); iPhone phủ kín màn hình trong app
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const setFull = (on) => {
    full = on; el.classList.toggle('full', on);
    const b = el.querySelector('.vp-fs'); if (b) { b.textContent = on ? '⤡' : '⛶'; b.setAttribute('aria-label', on ? 'Thu nhỏ' : 'Phóng to'); }
    try {
      if (on && !fsEl()) {
        const r = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen ? el.webkitRequestFullscreen() : null;
        const v = vid();
        if (r && r.then) r.then(() => { if (v && v.videoWidth > v.videoHeight && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {});
      } else if (!on && fsEl()) {
        try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* không hỗ trợ */ }
        (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen && document.webkitExitFullscreen());
      }
    } catch (e) { /* trình duyệt không cho: vẫn phủ kín bằng CSS */ }
    showCtl();
  };
  const fsChange = () => { if (!fsEl() && full) { full = false; el.classList.remove('full'); const b = el.querySelector('.vp-fs'); if (b) b.textContent = '⛶'; } };
  const go = (d) => { const n = k + d; if (n < 0 || n >= items.length) return; k = n; paint(); };
  // Nút Quay lại của điện thoại / trình duyệt: đang phóng to thì thu nhỏ, không thì đóng
  const onPop = () => { if (full) { setFull(false); history.pushState({ mv: 1 }, ''); } else close(true); };
  const close = (fromPop) => {
    if (fsEl()) setFull(false);
    const v = vid(); if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    clearTimeout(hideT); full = false;
    el.classList.add('hidden'); el.classList.remove('full'); el.innerHTML = ''; document.body.classList.remove('mv-open');
    document.removeEventListener('keydown', key); window.removeEventListener('popstate', onPop);
    document.removeEventListener('fullscreenchange', fsChange); document.removeEventListener('webkitfullscreenchange', fsChange);
    if (!fromPop && history.state && history.state.mv) history.back();
  };
  const key = (e) => {
    if (e.key === 'Escape') { if (full) setFull(false); else close(); }
    else if (e.key === ' ' && vid()) { e.preventDefault(); vpAct('pp'); }
    else if (e.key === 'ArrowLeft') vid() ? vpAct('b10') : go(-1);
    else if (e.key === 'ArrowRight') vid() ? vpAct('f10') : go(1);
    else if (e.key === 'f' && vid()) setFull(!full);
  };
  const save = async (btn) => {
    const m = items[k];
    try {
      if (ready && navigator.share) { await navigator.share({ files: [ready] }); return; }   // lần bấm thứ hai (iPhone cần thao tác tay để mở bảng chia sẻ)
      btn.textContent = 'Đang tải…'; btn.disabled = true;
      const blob = await (await fetch(m.url)).blob();
      const file = new File([blob], name(m, k), { type: m.mime });
      btn.disabled = false; btn.textContent = '⬇ Tải về';
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        ready = file;
        try { await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'NotAllowedError') btn.textContent = '📥 Bấm để lưu'; }
        return;
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    } catch (e) { btn.disabled = false; btn.textContent = '⬇ Tải về'; if (e.name !== 'AbortError') toast('Chưa tải về được: ' + e.message, true); }
  };
  let lastTap = 0;
  el.onclick = (e) => {
    const vb = e.target.closest('[data-vp]');
    if (vb) { e.stopPropagation(); return vpAct(vb.dataset.vp); }
    if (e.target.closest('.vp-bar')) return;
    const st = e.target.closest('.mv-stage.vp');
    if (st) {   // chạm video: hiện/ẩn nút; chạm đúp nửa trái/phải: lùi/tới 10 giây
      const now = Date.now(), r = st.getBoundingClientRect();
      if (now - lastTap < 300) { vpAct(e.clientX < r.left + r.width / 2 ? 'b10' : 'f10'); lastTap = 0; return; }
      lastTap = now;
      return showCtl(!st.classList.contains('show'));
    }
    const b = e.target.closest('[data-mv]');
    if (!b) { if (e.target === el || e.target.classList.contains('mv-stage')) close(); return; }
    const a = b.dataset.mv;
    if (a === 'x') close(); else if (a === 'prev') go(-1); else if (a === 'next') go(1); else if (a === 'dl') save(b);
  };
  // Vuốt trái/phải: ảnh/video khác. Vuốt xuống: đóng (đang phóng to thì thu nhỏ).
  el.ontouchstart = (e) => { if (e.target.closest('.vp-bar')) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
  el.ontouchend = (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) { if (full) setFull(false); else close(); return; }
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  };
  document.addEventListener('keydown', key);
  document.addEventListener('fullscreenchange', fsChange); document.addEventListener('webkitfullscreenchange', fsChange);
  history.pushState({ mv: 1 }, ''); window.addEventListener('popstate', onPop);
  document.body.classList.add('mv-open');
  el.classList.remove('hidden');
  paint();
}
function imageSheet(src, cap) { sheet(`<img class="pt-full" src="${esc(src)}" alt="">${cap ? `<div class="hint">${esc(cap)}</div>` : ''}<button class="btn primary" data-a="x">Đóng</button>`, () => closeSheet()); }

// ---------- Trung tâm phê duyệt (đầu tab Duyệt) ----------
function approvalCenterHtml() {
  const ap = P.ap;
  if (!ap) return '';
  const block = (title, rows) => (rows.length ? `<h2>${title}</h2><div class="card">${rows.join('')}</div>` : '');
  const req = ap.requests.map((r) => `<div class="row"><div class="av">🧩</div><div class="info"><div class="t">${esc(r.title)}</div><div class="m">${r.child_id ? kidLabel(r.child_id) + ' · ' : ''}${esc(r.summary || '')}</div>
      ${r.evidence && r.evidence.length ? `<div class="m">Căn cứ: ${r.evidence.slice(0, 3).map((x) => esc(x.note || x.type || '')).join(' · ')}</div>` : ''}</div>
      <button class="icon-btn" data-a="P-req" data-id="${r.id}" data-on="1" title="Đồng ý">✅</button><button class="icon-btn" data-a="P-req" data-id="${r.id}" data-on="0" title="Từ chối">🚫</button></div>`);
  const ai = ap.ai_proposals.map((p) => `<div class="row tap" data-a="P-aichat" data-id="${p.group_id || ''}"><div class="av">${esc(p.emoji || '🤖')}</div>
      <div class="info"><div class="t">${esc(p.name)}</div><div class="m">${p.mode === 'edit' ? 'Đề xuất sửa' : 'Giáo trình mới'} · ${p.lessons} bài${p.changes.length ? ' · ' + esc(p.changes[0]) : ''}</div></div><span class="m">Mở ›</span></div>`);
  const drafts = ap.drafts.map((g) => `<div class="row tap" data-a="P-cur" data-id="${g.id}"><div class="av">${esc(g.emoji || '📘')}</div>
      <div class="info"><div class="t">${esc(g.name)}</div><div class="m">${kidLabel(g.child_id)} · Bản nháp${g.ai ? ' · có phần AI soạn' : ''} — xem lại rồi bấm Xuất bản</div></div><span class="m">›</span></div>`);
  const total = req.length + ai.length + drafts.length;
  return `<div class="card pt-apsum"><b>✅ Trung tâm phê duyệt</b><div class="m">Mọi thứ mới (video, giáo trình, đề xuất của AI) chỉ đến với bé sau khi bạn duyệt.</div>
      <div class="pt-echips">${[ap.videos.reduce((n, s) => n + s.n, 0) && `🎬 ${ap.videos.reduce((n, s) => n + s.n, 0)} video`, drafts.length && `📝 ${drafts.length} nháp`, ai.length && `🤖 ${ai.length} đề xuất AI`, req.length && `🧩 ${req.length} đề xuất khác`].filter(Boolean).map((x) => `<span>${x}</span>`).join('') || '<span id="ap-none">Không có gì chờ duyệt 🎉</span>'}<span id="ap-sg" class="hidden"></span></div></div>
    ${block('🧩 Đề xuất chờ duyệt', req)}${block('🤖 Đề xuất AI chưa chốt', ai)}${block('📝 Giáo trình nháp', drafts)}`;
}
const _renderReview = renderReview;
renderReview = async function () {
  try { P.ap = await rpc('ct_approvals_list'); } catch (e) { P.ap = null; }
  await _renderReview();
  if (tab === 'review' && P.ap) $('#view').insertAdjacentHTML('afterbegin', approvalCenterHtml());
};

// (Bản 2: điều hướng, Tổng quan và Nhật ký chuyển sang shell.js / today.js / feed.js; tệp này còn giữ các hộp thoại dùng chung.)
const goTab = (t) => vGo({ home: 'today', journal: 'feed' }[t] || t);

$('#view').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-a^="P-"]');
  if (!b) return;
  const a = b.dataset.a, id = b.dataset.id;
  if (a === 'P-check') return checkinSheet(id);
  if (a === 'P-new') return entrySheet(null);
  if (a === 'P-edit') return entrySheet((P.jr || []).concat(P.ov ? P.ov.recent : []).find((x) => x.id === id));
  if (a === 'P-del') { if (!confirm('Xoá mục ghi này (kèm ảnh/video)?')) return; try { await rpc('ct_journal_delete', { p_id: id }); P.jr = null; P.ov = null; P.gal = null; toast('Đã xoá'); render(); } catch (err) { toast(err.message, true); } return; }
  if (a === 'P-img') return imageSheet(b.dataset.src, b.dataset.cap);
  if (a === 'P-seg') { P.jSeg = b.dataset.v; return render(); }
  if (a === 'P-kid') { P.jChild = b.dataset.v; P.jr = null; return render(); }
  if (a === 'P-kind') { P.jKind = b.dataset.v; P.jr = null; return render(); }
  if (a === 'P-home') return goTab('home');
  if (a === 'P-hist') return goTab('history');
  if (a === 'P-list') return goTab('list');
  if (a === 'P-review') return goTab('review');
  if (a === 'P-groups') return goTab('groups');
  if (a === 'P-journal') return goTab('journal');
  if (a === 'P-ai') return aiChat.open(null, () => { P.ov = null; render(); });
  if (a === 'P-aichat') return aiChat.open(id || null, () => { P.ap = null; render(); });
  if (a === 'P-cur') return openEditor(id);
  if (a === 'P-req') {
    try { await rpc('ct_approval_decide', { p_id: id, p_on: b.dataset.on === '1' }); toast(b.dataset.on === '1' ? 'Đã đồng ý' : 'Đã từ chối'); render(); } catch (err) { toast(err.message, true); }
  }
});
