// Lên giáo trình theo khung sư phạm (frameworks.json): chọn bé + chủ đề → chọn khung (có căn cứ lý thuyết) → xem trước → tạo
// → tự tìm video cho từng bài. Học xong → lưu kết quả + đánh giá → điều chỉnh, hoặc lên giáo trình cấp tiếp theo.
// Dùng chung của app.js/library.js: sheet, closeSheet, sheetChange, $, esc, toast, rpc, act, quietLoad, S, sb, openEditor, curStats, render, L.

let PF = null;
async function plData() {
  if (!PF) {
    const r = await fetch('frameworks.json?v=' + (window.CT_TPL_V || ''), { cache: 'no-cache' });
    if (!r.ok) throw new Error('Không tải được khung giáo trình.');
    PF = await r.json();
  }
  return PF;
}
const plAgeOf = (birth) => (birth ? (Date.now() - new Date(birth)) / (365.25 * 864e5) : null);
const plRule = (age) => PF.ages.find((r) => age < r.max) || PF.ages[PF.ages.length - 1];
const plFits = (range, age) => age >= range[0] - 0.3 && age < range[1] + 0.3;
const plFw = (id) => PF.frameworks.find((f) => f.id === id);
const plTopic = (id) => PF.topics.find((t) => t.id === id);
const plTheory = (id) => PF.theories.find((t) => t.id === id) || { id, name: id, idea: '', apply: '' };
const plShort = (id) => plTheory(id).name.split(' – ')[0].split(' (')[0];
const plAgeText = (a) => (a < 2 ? Math.round(a * 12) + ' tháng' : Math.floor(a) + ' tuổi' + (a % 1 >= 0.5 ? ' rưỡi' : ''));
const plPhaseName = (p) => (p.c ? p.c.replace(/^Vòng \d+ · /, '') : p.t.replace(/:?\s*\{s\}.*$/, '').trim());
const plYr = (n) => String(n).replace('.', ',');
const plKid = (id) => (S.children || []).find((k) => k.id === id);
const plVi = (s) => /[ăâđêôơưáàảãạéèẻẽẹíìỉĩịóòỏõọúùủũụýỳỷỹỵ]/i.test(s);
// Độ dài video tối đa (giây) theo tuổi bé của giáo trình; chưa tải khung thì dùng 10 phút
function plMaxLen(g) {
  if (!PF) return 600;
  const k = g && plKid(g.child_id), a = k && plAgeOf(k.birth);
  return plRule(a || 5).maxLen;
}

const PL_DEF = { child: '', age: 4, topic: '', custom: '', customSubs: '', fw: '', subs: [], lang: 'vi', review: true, fill: true, level: 1, parent: null, again: [], name: '' };
let PL = { ...PL_DEF };

async function plOpen(opts = {}) {
  try { await plData(); } catch (e) { return toast(e.message, true); }
  const kids = S.children || [];
  const child = opts.child !== undefined ? opts.child : (typeof L !== 'undefined' && L.child !== 'all' && L.child) || (kids[0] && kids[0].id) || '';
  PL = { ...PL_DEF, ...opts, child };
  const k = plKid(child), a = k && plAgeOf(k.birth);
  if (a) PL.age = a;
  plStep(opts.step || 1);
}

// ---------- Bước 1: bé + chủ đề ----------
function plStep1() {
  const kids = S.children || [], rule = plRule(PL.age);
  const fit = PF.topics.filter((t) => plFits(t.age, PL.age)), other = PF.topics.filter((t) => !plFits(t.age, PL.age));
  const tcard = (t, off) => `<button class="pl-topic ${PL.topic === t.id ? 'on' : ''} ${off ? 'off' : ''}" data-a="pl-topic" data-v="${t.id}">
      <span class="e">${t.emoji}</span><b>${esc(t.name)}</b><span class="m">${plYr(t.age[0])}–${Math.floor(t.age[1])} tuổi</span></button>`;
  return `<h3>🧭 Lên giáo trình mới <span class="m">· bước 1/3</span></h3>
    <label>Cho bé</label>
    <div class="chips">${kids.map((k) => `<button class="chip ${PL.child === k.id ? 'on' : ''}" data-a="pl-kid" data-v="${k.id}">${esc(k.emoji)} ${esc(k.name)}${k.birth ? ' · ' + plAgeText(plAgeOf(k.birth)) : ''}</button>`).join('')}
      <button class="chip ${PL.child ? '' : 'on'}" data-a="pl-kid" data-v="">👨‍👩‍👧 Chọn theo tuổi</button></div>
    ${PL.child && plKid(PL.child) && plKid(PL.child).birth ? '' : `<div class="chips">${[2, 3, 4, 5, 6, 7].map((y) => `<button class="chip ${Math.floor(PL.age) === y ? 'on' : ''}" data-a="pl-age" data-v="${y}">${y === 7 ? '7–8' : y} tuổi</button>`).join('')}</div>`}
    <div class="pl-rule">⏱ <b>Hợp với ${rule.label}:</b> mỗi buổi khoảng ${rule.session} phút, mỗi video tối đa ${Math.round(rule.maxLen / 60)} phút. ${esc(rule.note)}
      <button class="btn link" data-a="pl-why" data-v="screen">Căn cứ</button></div>
    <label>Chủ đề</label>
    <div class="pl-topics">${fit.map((t) => tcard(t)).join('')}
      <button class="pl-topic ${PL.topic === 'custom' ? 'on' : ''}" data-a="pl-topic" data-v="custom"><span class="e">✍️</span><b>Chủ đề riêng</b><span class="m">bố mẹ tự đặt</span></button></div>
    ${PL.topic === 'custom' ? `<label>Tên chủ đề</label><input id="pl-cname" value="${esc(PL.custom)}" placeholder="Ví dụ: Khám phá vũ trụ" maxlength="60">
      <label>Các ý nhỏ (cách nhau bằng dấu phẩy)</label><input id="pl-csubs" value="${esc(PL.customSubs)}" placeholder="Mặt Trời, Mặt Trăng, Các hành tinh, Phi hành gia">
      <div class="hint">Mỗi ý thành một chương hoặc một bài; từ khoá tìm video lấy theo tên ý.</div>` : ''}
    ${other.length ? `<details class="pl-more"><summary>Chủ đề cho tuổi khác (${other.length})</summary><div class="pl-topics">${other.map((t) => tcard(t, true)).join('')}</div></details>` : ''}
    <button class="btn primary" data-a="pl-next1">Tiếp: chọn khung giáo trình ›</button>`;
}

// ---------- Bước 2: khung sư phạm ----------
function plStep2() {
  const t = plTopic(PL.topic), best = (t && t.best) || [];
  const list = PF.frameworks.slice().sort((a, b) => (plFits(b.age, PL.age) - plFits(a.age, PL.age)) || ((best.indexOf(a.id) + 1 || 99) - (best.indexOf(b.id) + 1 || 99)));
  const rec = list.find((f) => plFits(f.age, PL.age) && best.includes(f.id)) || list.find((f) => plFits(f.age, PL.age));
  const card = (f) => {
    const ok = plFits(f.age, PL.age);
    return `<div class="pl-fw ${PL.fw === f.id ? 'on' : ''} ${ok ? '' : 'off'}">
      <button class="pl-fwh" data-a="pl-fw" data-v="${f.id}" ${ok ? '' : 'disabled'}>
        <span class="e">${f.emoji}</span><span><b>${esc(f.name)}</b>${rec && rec.id === f.id ? ' <span class="badge pub">⭐ Hợp nhất</span>' : ''}
        <span class="m">${plYr(f.age[0])}–${Math.floor(f.age[1])} tuổi${ok ? '' : ' · chưa hợp tuổi bé'}</span></span></button>
      <div class="m">${esc(f.idea)}</div>
      <div class="pl-steps">${f.phases.map((p) => `<span>${esc(plPhaseName(p))}</span>`).join('<i>→</i>')}</div>
      <div class="pl-th">📖 Căn cứ: ${f.theories.map((id) => `<button class="chip" data-a="pl-why" data-v="${id}">${esc(plShort(id))}</button>`).join('')}</div>
    </div>`;
  };
  return `<h3>🧭 Chọn khung giáo trình <span class="m">· bước 2/3</span></h3>
    <p class="hint" style="margin-top:0">Khung quyết định <b>thứ tự học</b> và <b>việc bố mẹ làm cùng bé</b> sau mỗi video. Mỗi khung dựa trên lý thuyết giáo dục trẻ em; bấm tên lý thuyết để đọc.</p>
    ${list.map(card).join('')}
    <div class="add"><button class="btn" data-a="pl-back" data-v="1">‹ Quay lại</button></div>`;
}

// Chủ đề đang chọn: danh sách ý nhỏ {n, vi, en}
function plSubs() {
  if (PL.topic === 'custom') return PL.customSubs.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 12).map((n) => ({ n, vi: n, en: n }));
  const t = plTopic(PL.topic);
  return t ? t.subs : [];
}
function plSubObj(n) { return plSubs().find((s) => s.n === n) || { n, vi: n, en: n }; }
function plTopicName() { return PL.topic === 'custom' ? PL.custom : (plTopic(PL.topic) || {}).name || ''; }

// Sinh cây chương → bài từ khung + các ý đã chọn
function plBuild() {
  const fw = plFw(PL.fw), subs = PL.subs.map(plSubObj);
  let k = 0;
  const lesson = (ph, s) => {
    const lang = PL.lang === 'both' ? (k++ % 2 ? 'en' : 'vi') : PL.lang;
    const useEn = lang === 'en' && s.en;
    const query = useEn ? ph.en.replace('{en}', s.en) : ph.vi.replace('{vi}', s.vi || s.n);
    return { title: ph.t.replace('{s}', s.n), task: ph.task.replace('{s}', s.n), query };
  };
  let mods = fw.layout === 'phase'
    ? fw.phases.map((ph) => ({ title: ph.c, lessons: subs.map((s) => lesson(ph, s)) }))
    : subs.map((s) => ({ title: s.n, lessons: fw.phases.map((ph) => lesson(ph, s)) }));
  if (PL.again.length) {
    mods.unshift({ title: '🔁 Ôn lại điều bé còn chưa vững', lessons: PL.again.map((n) => lesson(PF.review, plSubObj(n))) });
  }
  if (PL.review && subs.length) {
    const all = { n: plTopicName() || subs[0].n, vi: subs[0].vi, en: subs[0].en };
    mods.push({ title: PF.review.c, lessons: [lesson(PF.review, all)].concat(subs.length > 2 ? [lesson(PF.review, subs[subs.length - 1])] : []) });
  }
  return mods;
}

// ---------- Bước 3: xem trước & chỉnh ----------
function plStep3() {
  const fw = plFw(PL.fw), t = plTopic(PL.topic), rule = plRule(PL.age), subs = plSubs();
  const fixedLang = t && t.lang;
  const mods = PL.subs.length ? plBuild() : [];
  const n = mods.reduce((s, m) => s + m.lessons.length, 0), perSession = Math.max(1, Math.round(rule.session / Math.min(rule.maxLen / 60, 6)));
  const sessions = Math.ceil(n / perSession), weeks = Math.ceil(sessions / rule.perWeek);
  return `<h3>🧭 Xem trước & tạo <span class="m">· bước 3/3</span></h3>
    <div class="pl-sum">${fw.emoji} <b>${esc(fw.name)}</b> · ${esc(plTopicName())} · ${rule.label}${PL.level > 1 ? ` · <span class="badge pub">Cấp ${PL.level}</span>` : ''}
      <button class="btn link" data-a="pl-back" data-v="2">Đổi khung</button></div>
    <label>Tên giáo trình</label><input id="pl-name" value="${esc(PL.name)}" maxlength="120">
    <label>Các ý sẽ học (${PL.subs.length})</label>
    <div class="chips">${subs.map((s) => `<button class="chip ${PL.subs.includes(s.n) ? 'on' : ''}" data-a="pl-sub" data-v="${esc(s.n)}">${PL.subs.includes(s.n) ? '✓ ' : ''}${esc(s.n)}</button>`).join('')}</div>
    <div class="hint">Gợi ý ${rule.subs} ý cho ${rule.label}: ít ý, học kỹ, lặp lại nhiều lần tốt hơn học nhiều.</div>
    ${fixedLang ? '' : `<label>Ngôn ngữ video</label><div class="chips">${[['vi', '🇻🇳 Tiếng Việt'], ['en', '🇬🇧 Tiếng Anh'], ['both', 'Xen kẽ cả hai']].map(([v, l]) => `<button class="chip ${PL.lang === v ? 'on' : ''}" data-a="pl-lang" data-v="${v}">${l}</button>`).join('')}</div>`}
    <label class="switch"><input type="checkbox" id="pl-review" ${PL.review ? 'checked' : ''}> Thêm chương <b>ôn tập cách quãng</b> ở cuối</label>
    <label class="switch"><input type="checkbox" id="pl-fill" ${PL.fill ? 'checked' : ''}> Tự tìm video hợp tuổi cho từng bài (bố mẹ xem lại trước khi xuất bản)</label>
    <div class="pl-est">📅 <b>${n} bài</b> · mỗi buổi ~${rule.session} phút (${perSession} bài) · khoảng <b>${weeks} tuần</b> nếu học ${rule.perWeek} buổi/tuần</div>
    <div class="pl-tree">${mods.map((m, mi) => `<div class="pl-mod"><b>Chương ${mi + 1}. ${esc(m.title)}</b>${m.lessons.map((l) => `<div class="pl-les">▸ ${esc(l.title)}<span class="m">👪 ${esc(l.task)}</span></div>`).join('')}</div>`).join('') || '<div class="empty">Chọn ít nhất một ý để học.</div>'}</div>
    <div class="pl-th">📖 Căn cứ: ${fw.theories.map((id) => `<button class="chip" data-a="pl-why" data-v="${id}">${esc(plShort(id))}</button>`).join('')}</div>
    <div class="add"><button class="btn" data-a="pl-back" data-v="2">‹ Quay lại</button><button class="btn primary" style="flex:1" data-a="pl-create" ${n ? '' : 'disabled'}>✨ ${PL.fill ? 'Tạo & tìm video' : 'Tạo giáo trình'}</button></div>`;
}

function plTheorySheet(id, back) {
  const t = plTheory(id);
  sheet(`<h3>📖 ${esc(t.name)}</h3>
    <p><b>Ý chính:</b> ${esc(t.idea)}</p>
    <p><b>Áp dụng trong giáo trình:</b> ${esc(t.apply)}</p>
    <p class="hint">Khung giáo trình dùng lý thuyết này: ${PF.frameworks.filter((f) => f.theories.includes(id)).map((f) => f.emoji + ' ' + esc(f.name)).join(', ') || 'quy tắc chung theo tuổi'}.</p>
    <button class="btn primary" data-a="pl-x">‹ Quay lại</button>`, () => back());
}

function plStep(n) {
  PL.stepN = n;
  const html = n === 1 ? plStep1() : n === 2 ? plStep2() : plStep3();
  const box = $('.sheet-box'), y = box && !$('#sheet').classList.contains('hidden') && PL.keepY ? box.scrollTop : 0;
  sheet(html, plClick);
  sheetChange = (e) => {
    if (e.target.id === 'pl-review') { PL.review = e.target.checked; plRe(); }
    if (e.target.id === 'pl-fill') { PL.fill = e.target.checked; plRe(); }
  };
  const b2 = $('.sheet-box'); if (b2) b2.scrollTop = y;
  PL.keepY = false;
}
function plRead() {
  if ($('#pl-cname')) PL.custom = $('#pl-cname').value.trim();
  if ($('#pl-csubs')) PL.customSubs = $('#pl-csubs').value;
  if ($('#pl-name')) PL.name = $('#pl-name').value.trim();
}
const plRe = () => { plRead(); PL.keepY = true; plStep(PL.stepN); };

async function plClick(a, b) {
  const v = b.dataset.v;
  if (a === 'pl-x') return;
  if (a === 'pl-why') { plRead(); const n = PL.stepN; return plTheorySheet(v, () => plStep(n)); }
  if (a === 'pl-kid') { PL.child = v; const k = plKid(v), ag = k && plAgeOf(k.birth); if (ag) PL.age = ag; return plRe(); }
  if (a === 'pl-age') { PL.age = +v + 0.5; return plRe(); }
  if (a === 'pl-topic') { plRead(); PL.topic = v; const t = plTopic(v); if (t && t.lang) PL.lang = t.lang; else if (v !== 'custom' && PL.lang === 'en' && !t.lang) PL.lang = 'vi'; return plRe(); }
  if (a === 'pl-back') { plRead(); return plStep(+v); }
  if (a === 'pl-next1') {
    plRead();
    if (!PL.topic) return toast('Hãy chọn một chủ đề.', true);
    if (PL.topic === 'custom' && (!PL.custom || !plSubs().length)) return toast('Hãy đặt tên chủ đề và ít nhất một ý nhỏ.', true);
    return plStep(2);
  }
  if (a === 'pl-fw') {
    PL.fw = v;
    const t = plTopic(PL.topic), rule = plRule(PL.age), subs = plSubs();
    if (!PL.subs.length || !PL.subs.every((n) => subs.some((s) => s.n === n))) PL.subs = subs.slice(0, rule.subs).map((s) => s.n);
    if (!PL.name) PL.name = PL.topic === 'custom' ? PL.custom : t.name;
    return plStep(3);
  }
  if (a === 'pl-sub') { const i = PL.subs.indexOf(v); if (i >= 0) PL.subs.splice(i, 1); else PL.subs.push(v); return plRe(); }
  if (a === 'pl-lang') { PL.lang = v; return plRe(); }
  if (a === 'pl-create') return plCreate(b);
}

async function plCreate(b) {
  plRead();
  const fw = plFw(PL.fw), t = plTopic(PL.topic), rule = plRule(PL.age);
  if (!PL.name) return toast('Hãy đặt tên giáo trình.', true);
  b.disabled = true; b.innerHTML = '<span class="spin"></span>';
  const p = { name: PL.name, emoji: t ? t.emoji : fw.emoji, child_id: PL.child || null, subject: t ? t.subject : '', source_type: 'parent',
    goal: t ? t.goal : 'Tìm hiểu về ' + PL.custom, age_label: rule.label, minutes: rule.session, mode: 'active', locked: false,
    framework: fw.id, level: PL.level, parent_group: PL.parent, plan: { topic: PL.topic, name: plTopicName(), subs: PL.subs, lang: PL.lang }, modules: plBuild() };
  const id = await act(() => rpc('ct_cur_build', { p }));
  if (!id) { b.disabled = false; b.textContent = '✨ Tạo giáo trình'; return; }
  await quietLoad();
  if (PL.fill) await plFill(id);
  else closeSheet();
  openEditor(id);
}

// ---------- Tự tìm video cho các bài chưa có video ----------
function plPick(results, used, maxLen) {
  const ok = (r, lim) => r.embed !== false && r.seconds >= 30 && r.seconds <= lim && !used.has(r.id) && !/#shorts/i.test(r.title || '');
  const pool = results.filter((r) => ok(r, maxLen));
  const good = pool.filter((r) => !r.views || r.views >= 2000);
  return good[0] || pool[0] || results.find((r) => ok(r, maxLen * 1.5)) || null;
}
async function plFill(gid) {
  await plData().catch(() => null);
  const g = S.groups.find((x) => x.id === gid);
  if (!g) return;
  const maxLen = plMaxLen(g);
  const used = new Set(g.items.map((i) => i.video_id).filter(Boolean));
  const todo = (g.modules || []).flatMap((m) => m.lessons).filter((l) => !l.items.length && (l.query || l.title));
  if (!todo.length) { closeSheet(); return toast('Bài nào cũng đã có video.'); }
  let done = 0, found = 0, stop = false;
  const paint = () => sheet(`<h3>✨ Đang tìm video cho từng bài</h3>
    <div class="pl-prog"><i style="width:${Math.round(done / todo.length * 100)}%"></i></div>
    <p class="m">${done}/${todo.length} bài · đã chọn được ${found} video hợp tuổi (≤ ${Math.round(maxLen / 60)} phút, phát được trên TV)</p>
    <p class="hint">Video được chọn theo từ khoá của từng bài. Khi xong, bấm ảnh để xem thử, không hợp thì bấm ✕ và tìm video khác.</p>
    <button class="btn" data-a="pl-stop">Dừng lại</button>`, (a) => { if (a === 'pl-stop') stop = true; });
  paint();
  const one = async (l) => {
    if (stop) return;
    const q = l.query || l.title;
    try {
      const { data, error } = await sb.functions.invoke('ct-search', { body: { q, type: 'video', lang: plVi(q) ? 'vi' : 'en' } });
      if (error) throw new Error(error.message);
      const v = plPick(data.results || [], used, maxLen);
      if (v) {
        used.add(v.id);
        await rpc('ct_video_meta', { p_videos: [v] }).catch(() => {});
        await rpc('ct_content_add', { p_lesson: l.id, p_videos: [{ id: v.id, title: v.title, channel: v.channel, seconds: v.seconds, thumb: v.thumb }], p_source: 'parent' });
        found++;
      }
    } catch (e) { /* bỏ qua bài này, bố mẹ tự tìm */ }
    done++;
    if (!stop) paint();
  };
  for (let i = 0; i < todo.length && !stop; i += 3) await Promise.all(todo.slice(i, i + 3).map(one));
  await quietLoad();
  closeSheet();
  toast(`Đã tìm được ${found}/${todo.length} bài. Hãy xem thử trước khi xuất bản.`);
}

// ---------- Học xong: lưu kết quả ----------
const PL_RATE = [['good', '😊 Làm tốt'], ['ok', '🙂 Đang tiến bộ'], ['again', '🔁 Cần ôn lại']];
const plIsReview = (title) => /^🔁/.test(title || '');
function plComplete(g, after) {
  const s = curStats(g), start = g.published_at || g.created_at;
  const days = start ? Math.max(1, Math.round((Date.now() - new Date(start)) / 864e5)) : null;
  // Đánh giá theo từng ý của chủ đề (giáo trình theo khung); giáo trình tự soạn thì theo chương
  const parts = g.plan && g.plan.subs && g.plan.subs.length ? g.plan.subs : (g.modules || []).filter((m) => !plIsReview(m.title)).map((m) => m.title);
  const rate = {}; parts.forEach((n) => { rate[n] = 'ok'; });
  const paint = () => sheet(`<h3>🏁 Lưu kết quả: ${esc(g.name)}</h3>
    <div class="pl-sum">${s.main ? `Bé đã xem <b>${s.done}/${s.main}</b> video chính` : 'Chưa có video'}${days ? ` · trong ${days} ngày` : ''}${s.done < s.main ? ' · <span class="m">còn bài chưa xem, vẫn lưu được</span>' : ' 🎉'}</div>
    <label>Bé nắm từng ${g.plan && g.plan.subs && g.plan.subs.length ? 'ý' : 'phần'} thế nào?</label>
    ${parts.map((n) => `<div class="pl-rate"><span>${esc(n)}</span><div class="chips">${PL_RATE.map(([v, l]) => `<button class="chip ${rate[n] === v ? 'on' : ''}" data-a="pc-r" data-m="${esc(n)}" data-v="${v}">${l}</button>`).join('')}</div></div>`).join('')}
    <label>Ghi chú (bé thích gì, còn khó gì)</label><textarea id="pc-note" rows="3" maxlength="1000" placeholder="Ví dụ: Bé thích nhất bài cá heo, còn lẫn cua với tôm"></textarea>
    <label class="switch"><input type="checkbox" id="pc-keep" checked> Vẫn để trên TV cho bé xem lại</label>
    <p class="hint">Kết quả được lưu vào Lịch sử của giáo trình. Phần <b>Cần ôn lại</b> sẽ tự thành chương ôn tập ở giáo trình cấp tiếp theo.</p>
    <button class="btn primary" data-a="pc-save">💾 Lưu kết quả</button>`, async (a, b) => {
    if (a === 'pc-r') { rate[b.dataset.m] = b.dataset.v; b.parentNode.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b)); return; }
    if (a !== 'pc-save') return;
    const note = $('#pc-note').value.trim(), keep = $('#pc-keep').checked;
    const r = await act(() => rpc('ct_cur_complete', { p_id: g.id, p_review: { rating: rate, note }, p_keep: keep }));
    if (!r) return;
    await quietLoad();
    if (typeof render === 'function' && !document.body.classList.contains('ed-open')) render();
    const ng = S.groups.find((x) => x.id === g.id) || g;
    sheet(`<h3>🎉 Đã lưu kết quả</h3>
      <p>Giáo trình nằm ở mục <b>🏁 Đã học xong</b>${keep ? ', bé vẫn xem lại được trên TV' : ', đã ẩn khỏi TV'}.</p>
      <button class="btn primary" data-a="pc-next">⬆️ Lên giáo trình cấp tiếp theo</button>
      <button class="btn" data-a="pc-edit">✎ Điều chỉnh giáo trình này</button>
      <button class="btn" data-a="pc-x">Đóng</button>`, async (a2) => {
      if (a2 === 'pc-next') return plNext(ng);
      if (a2 === 'pc-edit') return plReopen(ng);
      closeSheet(); if (after) after();
    });
  });
  paint();
}

async function plReopen(g) {
  await act(() => rpc('ct_cur_reopen', { p_id: g.id }), 'Đã mở lại để điều chỉnh');
  await quietLoad(); closeSheet(); openEditor(g.id);
}

// Cấp tiếp theo: cùng chủ đề, các ý chưa học (+ ôn ý còn yếu); hết ý thì học lại cả chủ đề với khung khó hơn
const PL_LADDER = ['cungxem', 'xoanoc', 'bloom', 'duan'];
async function plNext(g) {
  try { await plData(); } catch (e) { return toast(e.message, true); }
  const k = plKid(g.child_id), age = (k && plAgeOf(k.birth)) || 4.5, rule = plRule(age);
  const plan = g.plan || {}, t = plTopic(plan.topic);
  const again = Object.entries((g.review && g.review.rating) || {}).filter(([, v]) => v === 'again').map(([n]) => n);
  const level = (g.level || 1) + 1;
  if (!t && plan.topic !== 'custom') {
    return plOpen({ child: g.child_id || '', topic: 'custom', custom: g.subject || g.name, level, parent: g.id, again: [], step: 1 });
  }
  const learned = new Set(S.groups.filter((x) => x.plan && x.plan.topic === plan.topic && (x.child_id || '') === (g.child_id || '')).flatMap((x) => x.plan.subs || []));
  const subsAll = t ? t.subs.map((s) => s.n) : plan.subs || [];
  let subs = subsAll.filter((n) => !learned.has(n)).slice(0, rule.subs);
  let fw = plFw(g.framework) && plFits(plFw(g.framework).age, age) ? g.framework : (PL_LADDER.find((f) => plFits(plFw(f).age, age)) || 'xoanoc');
  if (subs.length < 2) {   // đã học hết các ý: vòng xoắn ốc mới, khung khó hơn
    subs = subsAll.slice(0, rule.subs);
    const i = PL_LADDER.indexOf(fw), up = PL_LADDER.slice(i + 1).find((f) => plFits(plFw(f).age, age));
    if (up) fw = up;
  }
  const base = t ? t.name : plan.name || g.name.replace(/ · Cấp \d+$/, '');
  PL = { ...PL_DEF, child: g.child_id || '', age, topic: plan.topic, custom: plan.topic === 'custom' ? plan.name : '', customSubs: plan.topic === 'custom' ? (plan.subs || []).join(', ') : '',
    fw, subs, lang: plan.lang || 'vi', level, parent: g.id, again: again.filter((n) => !subs.includes(n)), name: `${base} · Cấp ${level}` };
  plStep(3);
}

// Thẻ tóm tắt khung trong trình soạn (căn cứ lý thuyết)
function plFwLine(g) {
  if (!PF || !g.framework || !plFw(g.framework)) return '';
  const f = plFw(g.framework);
  return `<div class="pl-fwline">${f.emoji} Khung <b>${esc(f.name)}</b>${g.level > 1 ? ` · Cấp ${g.level}` : ''} · căn cứ: ${f.theories.map((id) => `<button class="chip" data-a="E-why" data-v="${id}">${esc(plShort(id))}</button>`).join('')}</div>`;
}
