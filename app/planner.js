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
// Độ dài video tối đa (giây) theo giai đoạn tuổi của bé (thang tuổi); chưa tải khung thì dùng 10 phút
function plMaxLen(g) {
  if (!PF) return 600;
  const st = plStageOfGroup(g);
  return st.video ? st.maxLen : 180;
}
function plStageOfGroup(g) { if (g && g.plan && g.plan.months) return stOf(+g.plan.months); const k = g && plKid(g.child_id); return stOf(k ? stMonths(k.birth) : null); }

// ---------- Thang tuổi: dưới 3 tuổi theo từng 3 tháng, từ 3 tuổi theo năm (frameworks.json → stages, months) ----------
const stMonths = (birth) => (birth ? Math.max(0, (Date.now() - new Date(birth)) / (30.4375 * 864e5)) : null);
const stOf = (m) => { const x = m == null ? 48 : m; return PF.stages.find((s) => x >= s.from && x < s.to) || PF.stages[PF.stages.length - 1]; };
const stAge = (m) => (m == null ? '' : m < 36 ? Math.floor(m) + ' tháng' : Math.floor(m / 12) + ' tuổi');
const stRange = (s) => (s.to <= 36 ? `${s.from}–${s.to - 1} tháng` : s.from >= 84 ? '7–8 tuổi' : s.from / 12 + ' tuổi');
const stTitle = (s) => (s.to <= 36 ? `${stRange(s)} · ${s.name}` : s.name);
const stRule = (s) => (s.video ? `≤ ${Math.round(s.maxLen / 60)} phút/video · ${s.perDay ? '≤ ' + s.perDay + ' phút/ngày' : 'giới hạn ngày do bố mẹ đặt'}` : 'Chưa xem video');
const stMonthOf = (m) => (m != null && m < 36 ? PF.months[String(Math.floor(m))] : null);
// Chủ đề tạo nhanh: chủ đề của tháng này trước, rồi các chủ đề của giai đoạn
function stQuick(m) {
  const st = stOf(m), me = stMonthOf(m), ids = [];
  if (me) ids.push(me.t);
  for (const t of st.topics || []) if (!ids.includes(t)) ids.push(t);
  return ids.filter((id) => plTopic(id));
}
// Tuổi ghi trong tên video → các khoảng tháng; lý do loại video theo giai đoạn (giống máy chủ: cloudflare/src/suggest.ts)
function stTitleAges(title) {
  let t = ' ' + String(title || '').toLowerCase() + ' ';
  const out = [], unit = (u) => (/th|mon/.test(u) ? 1 : 12);
  t = t.replace(/(\d{1,2})\s*(?:-|–|~|đến|tới|to)\s*(\d{1,2})\s*(tuổi|tháng|years?|yrs?|months?)/g, (_, a, b, u) => { const k = unit(u); out.push([+a * k, (+b + 1) * k]); return ' '; });
  t = t.replace(/(\d{1,2})\s*(tuổi|tháng|years?\s*old|yrs?|months?\s*old)\s*(trở lên|\+)?/g, (_, a, u, up) => { const k = unit(u); out.push([+a * k, up ? 1200 : (+a + 1) * k]); return ' '; });
  t.replace(/(?:lớp|grade)\s*(\d)/g, (_, n) => { out.push([(5 + +n) * 12, (6 + +n) * 12]); return ''; });
  if (out.length) return out;   // đã ghi tuổi/lớp cụ thể thì không xét từ chung chung (mầm non, mẫu giáo…)
  [[/tiểu học|học sinh|primary school/, 72, 132], [/mẫu giáo|preschool/, 36, 72], [/kindergarten/, 60, 72], [/nhà trẻ|toddler/, 12, 36],
    [/sơ sinh|newborn|for babies|baby songs?/, 0, 24], [/mầm non/, 18, 72], [/thiếu niên|teen/, 120, 216]].forEach(([re, a, b]) => { if (re.test(t)) out.push([a, b]); });
  return out;
}
function stWhy(v, st) {
  const title = String(v.title || '');
  if (new RegExp(PF.filters.scary, 'i').test(title)) return 'scary';
  if (st.ban && new RegExp(st.ban, 'i').test(title)) return 'ban';
  const ages = stTitleAges(title), lo = st.from - 6, hi = st.to + 12;
  if (ages.length && !ages.some(([a, b]) => a < hi && b > lo)) return 'age';
  if (v.seconds && st.maxLen && v.seconds > st.maxLen) return 'long';
  return '';
}

const PL_DEF = { child: '', age: 4, topic: '', custom: '', customSubs: '', fw: '', subs: [], lang: 'vi', review: true, fill: true, level: 1, parent: null, again: [], name: '', tm: 48 };
let PL = { ...PL_DEF };

async function plOpen(opts = {}) {
  try { await plData(); } catch (e) { return toast(e.message, true); }
  const kids = S.children || [];
  const child = opts.child !== undefined ? opts.child : (typeof L !== 'undefined' && L.child !== 'all' && L.child) || (kids[0] && kids[0].id) || '';
  PL = { ...PL_DEF, ...opts, child };
  const k = plKid(child), m = k && k.birth ? stMonths(k.birth) : null;
  plSetTm(opts.tm || (m != null && m >= 18 ? Math.floor(m) : m != null ? 18 : Math.round(PL.age * 12)));
  plStep(opts.step || 1);
}

// ---------- Bước 1: bé + độ tuổi muốn lên giáo trình + chủ đề ----------
// Độ tuổi đích (PL.tm, tính theo tháng) có thể khác tuổi hiện tại của bé: bố mẹ soạn trước cho 26, 28, 30 tháng…
const plNowM = () => { const k = plKid(PL.child); return k && k.birth ? Math.floor(stMonths(k.birth)) : null; };
function plSetTm(m) {
  PL.tm = Math.max(18, Math.min(96, Math.round(m)));
  PL.age = PL.tm / 12 + 0.01;
}
function plTmStep(dir) {
  const m = PL.tm;
  if (dir > 0) return plSetTm(m < 36 ? m + 1 : Math.floor(m / 12) * 12 + 12);
  return plSetTm(m <= 36 ? m - 1 : m % 12 ? Math.floor(m / 12) * 12 : m - 12);
}
// Ý nhỏ của chủ đề: nếu là chủ đề của tháng đích thì đưa các ý của tháng lên đầu
function plTopicSubs() {
  const t = plTopic(PL.topic), me = PL.tm < 36 ? PF.months[String(PL.tm)] : null;
  PL.subObjs = null;
  if (t && me && me.t === t.id && me.subs && me.subs.length) PL.subObjs = me.subs.concat(t.subs.filter((s) => !me.subs.some((x) => x.n === s.n)));
}
// Khung gợi ý cho chủ đề + tuổi đích
function plRec(tid) {
  const t = plTopic(tid), best = (t && t.best) || [], st = stOf(PL.tm), fits = (id) => plFw(id) && plFits(plFw(id).age, PL.age);
  if (best.includes(st.fw) && fits(st.fw)) return plFw(st.fw);
  const id = best.find(fits) || (fits(st.fw) ? st.fw : PF.frameworks.map((f) => f.id).find(fits)) || best[0] || st.fw;
  return plFw(id);
}
const plAgeRange = (t) => `${plYr(t.age[0])}–${Math.floor(t.age[1])} tuổi`;
function plStep1() {
  const kids = S.children || [], k = plKid(PL.child), now = plNowM(), tm = PL.tm, st = stOf(tm), rule = plRule(PL.age);
  const me = tm < 36 ? PF.months[String(tm)] : null, sug = stQuick(tm).slice(0, 6), y = tm / 12;
  const done = (id) => S.groups.filter((g) => g.plan && g.plan.topic === id && (!PL.child || g.child_id === PL.child)).length;
  const tcard = (t, why) => {
    const n = done(t.id), fit = plFits(t.age, y);
    const tag = why || (fit ? plAgeRange(t) : y < t.age[0] ? `${plAgeRange(t)} · học sớm được` : `${plAgeRange(t)} · ôn lại`);
    return `<button class="pl-topic ${PL.topic === t.id ? 'on' : ''}" data-a="pl-topic" data-v="${t.id}">
      <span class="e">${t.emoji}</span><b>${esc(t.name)}</b><span class="m">${tag}</span>${n ? `<span class="pl-done">✓ đã có ${n} giáo trình</span>` : ''}</button>`;
  };
  const why = (id) => (me && me.t === id ? `🗓 Chủ đề tháng ${tm}${me.subs ? ': ' + esc(me.subs.map((s) => s.n).join(', ')) : ''}` : `Hợp giai đoạn “${esc(st.name)}”`);
  const quick = [now != null ? [now, `Bây giờ · ${stAge(now)}`] : null, [24, '2 tuổi'], [27, '27 tháng'], [30, '2 tuổi rưỡi'], [33, '33 tháng'], [36, '3 tuổi'], [48, '4 tuổi'], [60, '5 tuổi'], [72, '6 tuổi'], [84, '7–8 tuổi']]
    .filter((x) => x && (now == null || x[0] === now || x[0] > now));
  const t = plTopic(PL.topic), rec = PL.topic && PL.topic !== 'custom' ? plRec(PL.topic) : null;
  const ahead = now != null && tm > now ? tm - now : 0;
  return `<h3>🧭 Lên giáo trình mới <span class="m">· bước 1/3</span></h3>
    <label>Cho bé</label>
    <div class="chips">${kids.map((x) => `<button class="chip ${PL.child === x.id ? 'on' : ''}" data-a="pl-kid" data-v="${x.id}">${esc(x.emoji)} ${esc(x.name)}${x.birth ? ' · ' + plAgeText(plAgeOf(x.birth)) : ''}</button>`).join('')}
      <button class="chip ${PL.child ? '' : 'on'}" data-a="pl-kid" data-v="">👨‍👩‍👧 Chọn theo tuổi</button></div>
    <label>Soạn cho độ tuổi</label>
    <div class="pl-tm"><button class="btn" data-a="pl-tm" data-v="-1" ${tm <= 18 ? 'disabled' : ''} aria-label="Bớt">−</button>
      <div><b>${stAge(tm)}</b><span class="m">${ahead ? `sau ${ahead} tháng nữa · soạn trước` : now != null && tm === now ? 'tuổi của bé bây giờ' : now != null && tm < now ? 'nhỏ hơn bé bây giờ · ôn lại' : esc(st.name)}</span></div>
      <button class="btn" data-a="pl-tm" data-v="1" ${tm >= 96 ? 'disabled' : ''} aria-label="Thêm">+</button></div>
    <div class="chips pl-tmq">${quick.map(([m, l]) => `<button class="chip ${tm === m ? 'on' : ''}" data-a="pl-tmset" data-v="${m}">${l}</button>`).join('')}</div>
    <div class="pl-rule">🪜 <b>${esc(stTitle(st))}:</b> ${esc(stRule(st))}${st.video ? ', ' + esc(st.pace) : ''}. ${esc(st.video ? rule.note : st.note)}
      <button class="btn link" data-a="pl-ladder">Thang tuổi</button> <button class="btn link" data-a="pl-why" data-v="screen">Căn cứ</button></div>
    <label>⭐ Gợi ý cho ${k ? esc(k.name) + ' lúc ' : ''}${stAge(tm)}</label>
    <div class="pl-topics pl-sug">${sug.map((id) => tcard(plTopic(id), why(id))).join('')}</div>
    <label>Tất cả chủ đề <span class="m">· chủ đề nào cũng chọn được, video sẽ lọc theo tuổi ${stAge(tm)}</span></label>
    <div class="pl-topics">${PF.topics.filter((x) => !sug.includes(x.id)).sort((a, b) => plFits(b.age, y) - plFits(a.age, y)).map((x) => tcard(x)).join('')}
      <button class="pl-topic ${PL.topic === 'custom' ? 'on' : ''}" data-a="pl-topic" data-v="custom"><span class="e">✍️</span><b>Chủ đề riêng</b><span class="m">bố mẹ tự đặt</span></button></div>
    ${PL.topic === 'custom' ? `<label>Tên chủ đề</label><input id="pl-cname" value="${esc(PL.custom)}" placeholder="Ví dụ: Khám phá vũ trụ" maxlength="60">
      <label>Các ý nhỏ (cách nhau bằng dấu phẩy)</label><input id="pl-csubs" value="${esc(PL.customSubs)}" placeholder="Mặt Trời, Mặt Trăng, Các hành tinh, Phi hành gia">
      <div class="hint">Mỗi ý thành một chương hoặc một bài; từ khoá tìm video lấy theo tên ý.</div>` : ''}
    ${t && !plFits(t.age, y) ? `<div class="pl-rule">ℹ️ <b>${esc(t.name)}</b> thường dành cho ${plAgeRange(t)}. Vẫn tạo được: giáo trình sẽ ít ý hơn, mỗi video ≤ ${Math.round((st.maxLen || 180) / 60)} phút và bỏ video không hợp ${stAge(tm)}.</div>` : ''}
    <div class="pl-go">${rec ? `<div class="m">Khung gợi ý: <b>${rec.emoji} ${esc(rec.name)}</b> · ${esc(t.name)} · ${stAge(tm)}</div>
      <button class="btn primary" data-a="pl-fast">Tiếp: xem trước bài học ›</button>
      <button class="btn" data-a="pl-next1">Đổi sang khung khác</button>` : `<button class="btn primary" data-a="pl-next1">Tiếp: chọn khung giáo trình ›</button>`}</div>`;
}

// ---------- Bước 2: khung sư phạm ----------
function plStep2() {
  const t = plTopic(PL.topic), best = (t && t.best) || [];
  const list = PF.frameworks.slice().sort((a, b) => (plFits(b.age, PL.age) - plFits(a.age, PL.age)) || ((best.indexOf(a.id) + 1 || 99) - (best.indexOf(b.id) + 1 || 99)));
  const rec = PL.topic === 'custom' ? list.find((f) => plFits(f.age, PL.age)) : plRec(PL.topic);
  const card = (f) => {
    const ok = plFits(f.age, PL.age);
    return `<div class="pl-fw ${PL.fw === f.id ? 'on' : ''} ${ok ? '' : 'off'}">
      <button class="pl-fwh" data-a="pl-fw" data-v="${f.id}">
        <span class="e">${f.emoji}</span><span><b>${esc(f.name)}</b>${rec && rec.id === f.id ? ' <span class="badge pub">⭐ Hợp nhất</span>' : ''}
        <span class="m">${plYr(f.age[0])}–${Math.floor(f.age[1])} tuổi${ok ? '' : ' · thường cho bé lớn hơn, vẫn chọn được'}</span></span></button>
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
  if (PL.subObjs) return PL.subObjs;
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
    <div class="pl-sum">${fw.emoji} <b>${esc(fw.name)}</b> · ${esc(plTopicName())} · cho ${stAge(PL.tm)}${PL.level > 1 ? ` · <span class="badge pub">Cấp ${PL.level}</span>` : ''}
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
  if (a === 'pl-ladder') return stLadder(PL.child);
  if (a === 'pl-why') { plRead(); const n = PL.stepN; return plTheorySheet(v, () => plStep(n)); }
  if (a === 'pl-kid') { PL.child = v; const m = plNowM(); if (m != null) plSetTm(Math.max(18, m)); plTopicSubs(); return plRe(); }
  if (a === 'pl-tm') { plTmStep(+v); plTopicSubs(); return plRe(); }
  if (a === 'pl-tmset') { plSetTm(+v); plTopicSubs(); return plRe(); }
  if (a === 'pl-topic') { plRead(); PL.topic = v; PL.subs = []; PL.fw = ''; plTopicSubs(); const t = plTopic(v); if (t && t.lang) PL.lang = t.lang; else if (v !== 'custom' && PL.lang === 'en' && !t.lang) PL.lang = 'vi'; return plRe(); }
  if (a === 'pl-back') { plRead(); return plStep(+v); }
  if (a === 'pl-next1') {
    plRead();
    if (!PL.topic) return toast('Hãy chọn một chủ đề.', true);
    if (PL.topic === 'custom' && (!PL.custom || !plSubs().length)) return toast('Hãy đặt tên chủ đề và ít nhất một ý nhỏ.', true);
    return plStep(2);
  }
  if (a === 'pl-fast') { plRead(); if (!PL.topic) return toast('Hãy chọn một chủ đề.', true); return plClick('pl-fw', { dataset: { v: plRec(PL.topic).id } }); }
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

function plPayload() {
  const fw = plFw(PL.fw), t = plTopic(PL.topic), rule = plRule(PL.age);
  const st = stOf(PL.tm);
  return { name: PL.name, emoji: t ? t.emoji : fw.emoji, child_id: PL.child || null, subject: t ? t.subject : '', source_type: 'parent',
    goal: t ? t.goal : 'Tìm hiểu về ' + PL.custom, age_label: st.video ? stTitle(st) : rule.label, minutes: rule.session, mode: 'active', locked: false,
    framework: fw.id, level: PL.level, parent_group: PL.parent,
    plan: { topic: PL.topic, name: plTopicName(), subs: PL.subs, lang: PL.lang, months: PL.tm, ...(PL.subObjs ? { subObjs: PL.subObjs.filter((x) => PL.subs.includes(x.n)) } : {}) }, modules: plBuild() };
}
async function plCreate(b) {
  plRead();
  const fw = plFw(PL.fw), t = plTopic(PL.topic), rule = plRule(PL.age);
  if (!PL.name) return toast('Hãy đặt tên giáo trình.', true);
  b.disabled = true; b.innerHTML = '<span class="spin"></span>';
  const id = await act(() => rpc('ct_cur_build', { p: plPayload() }));
  if (!id) { b.disabled = false; b.textContent = '✨ Tạo giáo trình'; return; }
  await quietLoad();
  if (PL.fill) await plFill(id);
  else closeSheet();
  openEditor(id);
}

// ---------- Tự tìm video cho các bài chưa có video ----------
function plPick(results, used, maxLen, st) {
  const ok = (r, lim) => r.embed !== false && r.seconds >= 30 && r.seconds <= lim && !used.has(r.id) && !/#shorts/i.test(r.title || '')
    && !(st && ['scary', 'ban', 'age'].includes(stWhy(r, st)));
  const pool = results.filter((r) => ok(r, maxLen));
  const good = pool.filter((r) => !r.views || r.views >= 2000);
  return good[0] || pool[0] || results.find((r) => ok(r, maxLen * 1.5)) || null;
}
async function plFill(gid, box) {
  await plData().catch(() => null);
  const g = S.groups.find((x) => x.id === gid);
  if (!g) return;
  const maxLen = plMaxLen(g), st = PF ? plStageOfGroup(g) : null;
  const used = new Set(g.items.map((i) => i.video_id).filter(Boolean));
  const todo = (g.modules || []).flatMap((m) => m.lessons).filter((l) => !l.items.length && (l.query || l.title));
  if (!todo.length) { if (box) box.innerHTML = plQkDone(g, 0, 0); else closeSheet(); return toast('Bài nào cũng đã có video.'); }
  let done = 0, found = 0, stop = false;
  const state = {};   // bài → 'run' | 1 (có video) | 0 (chưa tìm được)
  const paint = box
    ? () => { box.innerHTML = plQkProg(g, state, done, todo.length, found, maxLen); }
    : () => sheet(`<h3>✨ Đang tìm video cho từng bài</h3>
    <div class="pl-prog"><i style="width:${Math.round(done / todo.length * 100)}%"></i></div>
    <p class="m">${done}/${todo.length} bài · đã chọn được ${found} video hợp tuổi (≤ ${Math.round(maxLen / 60)} phút, phát được trên TV)</p>
    <p class="hint">Video được chọn theo từ khoá của từng bài. Khi xong, bấm ảnh để xem thử, không hợp thì bấm ✕ và tìm video khác.</p>
    <button class="btn" data-a="pl-stop">Dừng lại</button>`, (a) => { if (a === 'pl-stop') stop = true; });
  if (box) box.onclick = (e) => { const b = e.target.closest('[data-a="QK-stop"]'); if (b) { stop = true; b.disabled = true; } };
  paint();
  const one = async (l) => {
    if (stop) return;
    state[l.id] = 'run'; paint();
    const q = l.query || l.title;
    try {
      const { data, error } = await sb.functions.invoke('ct-search', { body: { q, type: 'video', lang: plVi(q) ? 'vi' : 'en' } });
      if (error) throw new Error(error.message);
      const v = plPick(data.results || [], used, maxLen, st);
      if (v) {
        used.add(v.id);
        await rpc('ct_video_meta', { p_videos: [v] }).catch(() => {});
        await rpc('ct_content_add', { p_lesson: l.id, p_videos: [{ id: v.id, title: v.title, channel: v.channel, seconds: v.seconds, thumb: v.thumb }], p_source: 'parent' });
        found++;
      }
      state[l.id] = v ? 1 : 0;
    } catch (e) { state[l.id] = 0; /* bỏ qua bài này, bố mẹ tự tìm */ }
    done++;
    if (!stop) paint();
  };
  for (let i = 0; i < todo.length && !stop; i += 3) await Promise.all(todo.slice(i, i + 3).map(one));
  await quietLoad();
  if (box) { box.onclick = null; box.innerHTML = plQkDone(S.groups.find((x) => x.id === gid) || g, found, todo.length); return; }
  closeSheet();
  toast(`Đã tìm được ${found}/${todo.length} bài. Hãy xem thử trước khi xuất bản.`);
}

// ---------- Tạo nhanh tại chỗ (trang Hôm nay, Gợi ý, tab Học, Thang tuổi) ----------
// Chọn khung hợp tuổi + ý của tháng này → tạo bản nháp → tự tìm video ngay trong ô (box). Không có gì tự lên TV.
async function plQuick(tid, child, box) {
  try { await plData(); } catch (e) { return toast(e.message, true); }
  const t = plTopic(tid); if (!t) return;
  const k = plKid(child), m = k ? stMonths(k.birth) : null, st = stOf(m), age = m != null ? m / 12 : 4;
  if (!st.video) return toast('Bé dưới 18 tháng chưa nên xem video (AAP/WHO).', true);
  const me = stMonthOf(m), month = me && me.t === tid ? me : null;
  const fits = (id) => plFw(id) && plFits(plFw(id).age, age);
  const fw = (t.best.includes(st.fw) && fits(st.fw) && st.fw) || t.best.find(fits) || (fits(st.fw) ? st.fw : t.best[0]);
  const subObjs = month && month.subs ? month.subs : null;
  const subs = (subObjs || t.subs).slice(0, m != null && m < 36 ? 2 : plRule(age).subs);
  PL = { ...PL_DEF, child: child || '', age, topic: tid, fw, subObjs, subs: subs.map((x) => x.n), lang: t.lang || 'vi',
    tm: m != null ? Math.max(18, Math.floor(m)) : 48, name: t.name + (month ? ` · ${Math.floor(m)} tháng` : ''), fill: true, review: true };
  if (box) box.classList.add('qk-busy');
  if (box) box.innerHTML = `<div class="qk-run"><b>${t.emoji} ${esc(t.name)}</b><div class="m"><span class="spin"></span> Đang soạn bài theo khung ${esc(plFw(fw).emoji + ' ' + plFw(fw).name)}…</div></div>`;
  let id;
  try { id = await rpc('ct_cur_build', { p: plPayload() }); } catch (e) { if (box) box.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return toast(e.message, true); }
  await quietLoad();
  await plFill(id, box || null);
  if (!box) openEditor(id);
  return id;
}
function plQkHead(g) {
  const f = plFw(g.framework);
  return `<div class="qk-h"><span class="e">${esc(g.emoji || '📘')}</span><div><b>${esc(g.name)}</b><div class="m">${f ? esc(f.emoji + ' ' + f.name) + ' · ' + f.theories.slice(0, 3).map(plShort).map(esc).join(', ') : ''}</div></div></div>`;
}
function plQkProg(g, state, done, total, found, maxLen) {
  const mods = (g.modules || []).map((md, i) => {
    const ls = md.lessons, ok = ls.filter((l) => state[l.id] === 1 || l.items.length).length, run = ls.some((l) => state[l.id] === 'run');
    const fin = ls.every((l) => state[l.id] === 1 || state[l.id] === 0 || l.items.length);
    return `<div><b>${i + 1} · ${esc(md.title)}</b> <span class="m">${run ? '⏳' : fin ? (ok ? `✅ ${ok}/${ls.length} bài có video` : '— chưa tìm được') : '·'}</span></div>`;
  }).join('');
  const n = (g.modules || []).reduce((s, md) => s + md.lessons.length, 0);
  return `${plQkHead(g)}<div class="pl-prog"><i style="width:${Math.round(done / Math.max(1, total) * 100)}%"></i></div>
    <div class="m"><span class="chip ok">✓ Đã soạn ${n} bài</span> Đang tìm video ≤ ${Math.round(maxLen / 60)} phút: ${done}/${total} bài · được ${found}</div>
    <div class="qk-tree">${mods}</div><button class="btn small" data-a="QK-stop">Dừng tìm</button>`;
}
function plQkDone(g, found, total) {
  const n = (g.modules || []).reduce((s, md) => s + md.lessons.length, 0);
  const task = (g.modules || []).flatMap((md) => md.lessons).map((l) => l.task || l.note).find(Boolean);
  return `${plQkHead(g)}<div class="m"><span class="chip ok">✓ ${n} bài</span> ${total ? `Tìm được video cho ${found}/${total} bài.` : ''}</div>
    ${task ? `<div class="hint">👪 Mỗi bài có việc bố mẹ làm cùng bé, ví dụ: “${esc(task)}”</div>` : ''}
    <div class="qk-note">Giáo trình đang là <b>bản nháp</b>. Bấm <b>👀 Xem & duyệt</b> để xem từng video rồi <b>📺 đưa lên TV</b>. Không có gì tự lên TV.</div>
    <div class="qk-acts"><button class="btn primary" data-a="QK-open" data-id="${g.id}">👀 Xem & duyệt</button><button class="btn" data-a="QK-more">Tạo chủ đề khác</button></div>`;
}
// Ô "tạo ngay" cho một bé: danh sách chủ đề hợp tuổi, mỗi chủ đề một nút ⚡ Tạo ngay
function plQuickList(k, n, opts = {}) {
  if (!PF || !k) return '';
  const m = stMonths(k.birth), st = stOf(m);
  if (!st.video) return '';
  const rule = plRule(m != null ? m / 12 : 4), me = stMonthOf(m);
  return stQuick(m).slice(0, n).map((id) => {
    const t = plTopic(id), month = me && me.t === id;
    const fwId = (t.best.includes(st.fw) && st.fw) || t.best[0], f = plFw(fwId) || plFw(st.fw);
    return opts.tile
      ? `<div class="qk-tile"><span class="e">${t.emoji}</span><b>${esc(t.name)}</b><span class="m">${month ? '🗓 chủ đề tháng này' : esc(f.emoji + ' ' + f.name)}</span><button class="btn primary small" data-a="QK-go" data-v="${id}" data-k="${k.id}">⚡ Tạo ngay</button></div>`
      : `<div class="qk-row"><span class="e">${t.emoji}</span><div class="i"><b>${esc(t.name)}</b><span class="m">${month ? '🗓 Chủ đề tháng này · ' : ''}${esc(f.emoji + ' ' + f.name)} · ${rule.session} phút/buổi</span></div><button class="btn primary small" data-a="QK-go" data-v="${id}" data-k="${k.id}">⚡ Tạo ngay</button></div>`;
  }).join('');
}
// Nút ⚡ Tạo ngay / Xem & duyệt / Tạo chủ đề khác ở bất cứ trang nào
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a^="QK-"]');
  if (!b) return;
  const a = b.dataset.a;
  if (a === 'QK-go') {
    e.stopPropagation();
    const host = b.closest('[data-qk]') || b.closest('.card') || b.parentElement;
    if (host && host.closest('#sheet')) { closeSheet(); return plQuick(b.dataset.v, b.dataset.k, null); }
    return plQuick(b.dataset.v, b.dataset.k, host);
  }
  if (a === 'QK-open') { e.stopPropagation(); closeSheet(); return openEditor(b.dataset.id); }
  if (a === 'QK-more') { e.stopPropagation(); if (typeof render === 'function') render(); }
});

// ---------- Trang thang tuổi + chi tiết giai đoạn (bảng trượt) ----------
async function stLadder(kid) {
  try { await plData(); } catch (e) { return toast(e.message, true); }
  const k = plKid(kid) || curKidSafe(), m = k ? stMonths(k.birth) : null, cur = stOf(m);
  if (k && !k.birth) toast('Thêm ngày sinh của bé để biết bé đang ở giai đoạn nào.');
  const row = (s) => {
    const state = m == null ? '' : s.to <= m ? 'past' : s === cur ? 'cur' : '';
    const unlock = s.video && s.from > 18 ? (s.topics || []).filter((id) => !(PF.stages[PF.stages.indexOf(s) - 1].topics || []).includes(id)).map((id) => plTopic(id)).filter(Boolean) : [];
    const left = state === 'past' ? '✓ đã qua' : state === 'cur' ? '◀ bây giờ' : m != null && s.from > m && s.from - m < 12 ? `còn ${Math.max(1, Math.ceil(s.from - m))} tháng` : '';
    return `<button class="st-row ${state}" data-a="st-open" data-v="${s.id}"><div class="h">${s.emoji} ${esc(stTitle(s))}<span class="a">${left}</span></div>
      <div class="k">${esc(stRule(s))}${s.video ? ' · ' + esc(s.pace) : ''}${unlock.length ? `<br><b>Mở thêm:</b> ${unlock.map((t) => esc(t.name.toLowerCase())).join(', ')}` : state === 'cur' && s.video ? '<br>' + (s.topics || []).map((id) => plTopic(id)).filter(Boolean).slice(0, 4).map((t) => esc(t.name)).join(' · ') : ''}</div></button>`;
  };
  sheet(`<h3>🪜 Thang tuổi${k ? ' của ' + esc(k.name) : ''}</h3>
    <p class="hint" style="margin-top:0">Dưới 3 tuổi đổi theo <b>từng 3 tháng</b>, từ 3 tuổi đổi theo <b>từng năm</b>. Gợi ý video, độ dài, chủ đề và khung giáo trình tự đổi khi bé lớn. Bấm một giai đoạn để xem chi tiết.</p>
    <div class="st-ld"><div class="st-yr">DƯỚI 3 TUỔI · THEO THÁNG</div>${PF.stages.filter((s) => s.to <= 36).map(row).join('')}
    <div class="st-yr">TỪ 3 TUỔI · THEO NĂM</div>${PF.stages.filter((s) => s.to > 36).map(row).join('')}</div>
    <p class="hint">Căn cứ: khuyến nghị màn hình AAP/WHO · mốc phát triển CDC · Chương trình GDMN & GDPT 2018.</p>`, (a, b) => {
    if (a === 'st-open') return stDetail(k ? k.id : '', b.dataset.v);
  });
}
const curKidSafe = () => (typeof curKid === 'function' ? curKid() : null);
function stDetail(kid, sid) {
  const k = plKid(kid), m = k ? stMonths(k.birth) : null, s = PF.stages.find((x) => x.id === sid) || stOf(m), isCur = m != null && stOf(m) === s;
  const f = plFw(s.fw), base = Math.floor(m != null && isCur ? m : s.from);
  const months = s.to <= 36 && s.video ? [base - 1, base, base + 1].filter((x) => PF.months[String(x)]) : [];
  const mcard = (x) => {
    const e = PF.months[String(x)], t = plTopic(e.t), past = m != null && x < Math.floor(m), now = m != null && x === Math.floor(m);
    return `<div class="st-m ${now ? 'now' : ''} ${past ? 'past' : ''}"><div class="mm">${x} tháng${now ? ' · nay' : ''}</div><div class="e">${t.emoji}</div><b>${esc(t.name)}</b>
      <div class="m">${past ? '✓ đã qua' : now ? (e.subs || t.subs).slice(0, 2).map((x2) => esc(x2.n)).join(', ') : m != null && x > m ? '🔒 tháng sau' : (e.subs || t.subs).slice(0, 2).map((x2) => esc(x2.n)).join(', ')}</div></div>`;
  };
  const me = isCur ? stMonthOf(m) : null;
  sheet(`<button class="btn link" data-a="st-back">‹ Thang tuổi</button>
    <h3>${s.emoji} ${esc(stTitle(s))}</h3>
    <div class="st-card"><b>🌱 Bé thường làm được</b> <span class="m">· tham khảo ${esc(s.src || 'CDC')}</span>
      ${s.milestones.map((x) => `<div class="st-li">• ${esc(x)}</div>`).join('')}<div class="hint">Mỗi bé một khác. Đây là để tham khảo, không phải bài kiểm tra.</div></div>
    <div class="st-card"><b>📺 Luật xem video ở tuổi này</b>
      ${s.video ? `<div class="chips"><span class="chip ok">≤ ${Math.round(s.maxLen / 60)} phút / video</span><span class="chip ok">${s.perDay ? '≤ ' + s.perDay + ' phút / ngày' : 'Bố mẹ đặt giới hạn ngày'}</span>${s.to <= 36 ? '<span class="chip ok">Luôn có bố mẹ</span>' : ''}<span class="chip ok">${esc(s.pace)}</span></div>
      <div class="hint">Tự loại video ghi tuổi không hợp, dài quá ${Math.round(s.maxLen / 60)} phút, có nội dung dễ gây sợ${s.ban ? ' hoặc nội dung quá sớm với tuổi (' + esc(s.ban.split('|').filter((x) => !/[()\[\]?\\]/.test(x)).slice(0, 4).join(', ')) + '…)' : ''}.</div>`
      : `<div class="hint">${esc(s.note)}</div>`}</div>
    ${months.length ? `<b class="st-sub">🗓 Chủ đề theo tháng</b><div class="st-ms">${months.map(mcard).join('')}</div>` : ''}
    ${me && k ? `<button class="btn primary st-go" data-a="QK-go" data-v="${me.t}" data-k="${k.id}">⚡ Tạo giáo trình tháng này: ${esc(plTopic(me.t).name)}</button>`
      : s.video && isCur && k ? `<b class="st-sub">⚡ Tạo nhanh</b><div class="qk-list">${plQuickList(k, 4)}</div>` : ''}
    ${s.video && f ? `<div class="st-card"><b>🧭 Khung hợp tuổi</b><div>${f.emoji} <b>${esc(f.name)}</b> · ${esc(f.idea)}</div>
      <div class="pl-th">📖 Căn cứ: ${f.theories.map((id) => `<button class="chip" data-a="pl-why" data-v="${id}">${esc(plShort(id))}</button>`).join('')}</div></div>` : ''}
    ${!s.video ? stBabyHtml(k, m) : `<div class="st-card soft"><b>🧩 Tắt màn hình, chơi cùng bé</b>${(s.play || []).map((x) => `<div class="st-li">${esc(x)}</div>`).join('')}</div>`}`, (a, b) => {
    if (a === 'st-back') return stLadder(kid);
    if (a === 'pl-why') return plTheorySheet(b.dataset.v, () => stDetail(kid, sid));
  });
}
// Bé dưới 18 tháng: không gợi ý video — trò chơi theo tháng, bài hát bố mẹ hát, gọi video người thân
function stBabyHtml(k, m) {
  const mm = m == null ? 0 : m, b = PF.baby.find((x) => mm >= x.from && mm < x.to) || PF.baby[PF.baby.length - 1], name = k ? esc(k.name) : 'bé';
  return `<div class="st-card"><b>🗓 Tháng này${m != null ? ` (${Math.floor(m)} tháng)` : ''} chơi gì cùng ${name}</b>${b.play.map((x) => `<div class="st-li">${esc(x)}</div>`).join('')}</div>
    <div class="st-card"><b>🎶 Bài hát để bố mẹ hát cùng bé</b>${PF.songs.map((x) => `<div class="st-li">🎵 <b>${esc(x.n)}</b> · ${esc(x.d)}</div>`).join('')}<div class="hint">Bố mẹ hát cho bé nghe, không phát video.</div></div>
    <div class="st-card soft"><b>📞 Gọi video với ông bà</b><div class="hint">Cách dùng màn hình được khuyến khích ở tuổi này.</div></div>
    ${m != null ? `<p class="hint" style="text-align:center">Gợi ý video sẽ bắt đầu khi ${name} được <b>18 tháng</b> (còn ${Math.max(1, Math.ceil(18 - m))} tháng).</p>` : ''}`;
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
  PL = { ...PL_DEF, child: g.child_id || '', age, tm: Math.max(18, Math.round(age * 12)), topic: plan.topic, custom: plan.topic === 'custom' ? plan.name : '', customSubs: plan.topic === 'custom' ? (plan.subs || []).join(', ') : '',
    fw, subs, lang: plan.lang || 'vi', level, parent: g.id, again: again.filter((n) => !subs.includes(n)), name: `${base} · Cấp ${level}` };
  plStep(3);
}

// Thẻ tóm tắt khung trong trình soạn (căn cứ lý thuyết)
function plFwLine(g) {
  if (!PF || !g.framework || !plFw(g.framework)) return '';
  const f = plFw(g.framework);
  return `<div class="pl-fwline">${f.emoji} Khung <b>${esc(f.name)}</b>${g.level > 1 ? ` · Cấp ${g.level}` : ''} · căn cứ: ${f.theories.map((id) => `<button class="chip" data-a="E-why" data-v="${id}">${esc(plShort(id))}</button>`).join('')}</div>`;
}
