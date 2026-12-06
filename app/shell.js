// ChildTube — khung giao diện bản 2: 4 tab (Nhật ký · Hôm nay · Học · Gia đình) + nút bé ở cuối thanh tab (kiểu ảnh đại diện Facebook), chuông "Cần bạn".
// Các màn hình cũ (duyệt video, kênh, lịch sử, thư viện, tìm, cài đặt) vẫn dùng được như trang con có nút quay lại.

const V = { child: null, back: 'today', counts: null };
const MAIN = ['feed', 'today', 'learn', 'family'];
const SUB_OF = { review: 'today', history: 'today', list: 'learn', groups: 'learn', search: 'learn', settings: 'family' };
const SUB_TITLE = { review: 'Cần bạn', history: 'Lịch sử xem', list: 'Kênh & video', groups: 'Thư viện', search: 'Tìm trên YouTube', settings: 'Cài đặt' };
const ROLE_ICON = { owner: '👩', parent: '👨', relative: '👵', teacher: '🧑‍🏫', child: '🧒' };

function kids() { return (S && S.children) || []; }
function curKid() {
  const ks = kids();
  if (V.child === 'all' && ks.length > 1) return null;
  if (!V.child || (V.child !== 'all' && !ks.some((k) => k.id === V.child))) {
    let saved = null; try { saved = localStorage.getItem('ct-child'); } catch (e) { /* bỏ qua */ }
    V.child = saved && (saved === 'all' || ks.some((k) => k.id === saved)) ? saved : ks[0] ? ks[0].id : 'all';
  }
  return V.child === 'all' ? null : ks.find((k) => k.id === V.child) || null;
}
const kidAge = (k) => (k && k.birth ? ageOf(k.birth) : '');
// Avatar 3D và "thế giới khám phá" của bé (lưu ở children.look = 'avatar:thế giới'); TV dùng để đổi nhân vật và kiểu các lựa chọn nổi lên
const AVATARS = [['mascot', 'Bé Mèo'], ['astro', 'Phi hành gia'], ['buddy', 'Bạn Cà Tím'], ['learn', 'Sách Thông thái'], ['star', 'Ngôi Sao'], ['trophy', 'Cúp Vàng']];
const WORLDS = [['candy', '🎈', 'Bóng bay kẹo ngọt'], ['space', '🪐', 'Hành tinh vũ trụ'], ['garden', '🌼', 'Hoa trong vườn'], ['lab', '🧪', 'Bong bóng thí nghiệm'], ['night', '⭐', 'Sao lấp lánh'], ['sport', '⚽', 'Bóng sân chơi']];
// 'photo:<thế giới>' = ảnh thật của bé (children.photo); thiếu ảnh thì coi như Bé Mèo
const lookOf = (k) => {
  const [a, w] = String((k && k.look) || '').split(':'), ww = (d) => (WORLDS.some((x) => x[0] === w) ? w : d);
  if (a === 'photo') return k.photo ? { a, w: ww('candy') } : { a: 'mascot', w: ww('candy') };
  const i = AVATARS.findIndex((x) => x[0] === a); return i < 0 ? null : { a, w: ww(WORLDS[i][0]) };
};
const avSrc = (k, l) => ((l = l || lookOf(k)) && l.a === 'photo' ? k.photo : 'art/' + (l ? l.a : 'mascot') + '.webp');
// Ảnh đại diện: avatar 3D nếu đã chọn, không thì biểu tượng cũ
const kidAv = (k, fb) => { const l = lookOf(k); return l ? `<img src="${avSrc(k, l)}" alt="">` : esc((k && k.emoji) || fb || '🧒'); };
function setKid(id) { V.child = id; try { localStorage.setItem('ct-child', id); } catch (e) { /* bỏ qua */ } render(); }

// Thanh chọn bé + chuông
function kidbarHtml() {
  const ks = kids(), k = curKid();
  const n = V.counts == null ? (typeof pendTotal === 'function' ? pendTotal() : 0) : V.counts;
  const av = (id, emoji, label, on) => `<button class="kb-kid ${on ? 'on' : ''}" data-a="V-kid" data-id="${id}"><span class="kb-av">${emoji}</span><span class="kb-n">${esc(label)}</span></button>`;
  return `<div class="kb">${ks.map((x) => av(x.id, kidAv(x), x.name + (kidAge(x) ? ' · ' + kidAge(x).replace(' tuổi', 't') : ''), k && k.id === x.id)).join('')}
    ${ks.length > 1 ? av('all', '👨‍👩‍👧', 'Cả nhà', !k) : ''}${!ks.length ? '<button class="kb-kid" data-a="V-addkid"><span class="kb-av">＋</span><span class="kb-n">Thêm bé</span></button>' : ''}</div>`;
}
// Nút bé ở cuối thanh tab: ảnh đại diện + tên bé đang xem; chạm để đổi bé
function kidTab() {
  const el = $('#tab-kid'); if (!el) return;
  const ks = kids(), k = curKid();
  el.querySelector('.tk-av').innerHTML = k ? kidAv(k) : ks.length ? '👨‍👩‍👧' : '＋';
  el.querySelector('.tk-n').textContent = k ? k.name + (kidAge(k) ? ' · ' + kidAge(k).replace(' tuổi', 't') : '') : ks.length ? 'Cả nhà' : 'Thêm bé';
}
function kidPicker() {
  const ks = kids(), k = curKid();
  if (!ks.length) return vGo('settings');
  const row = (id, emoji, name, sub, on) => `<button class="kp-row ${on ? 'on' : ''}" data-a="kp" data-id="${id}"><span class="kb-av">${emoji}</span><span><b>${esc(name)}</b><em>${esc(sub)}</em></span>${on ? '<i>✓</i>' : ''}</button>`;
  sheet(`<h3>Đang xem nhật ký, bài học của</h3><div class="kp">${ks.map((x) => row(x.id, kidAv(x), x.name, kidAge(x) || '', k && k.id === x.id)).join('')}
    ${ks.length > 1 ? row('all', '👨‍👩‍👧', 'Cả nhà', 'Tất cả các bé', !k) : ''}
    ${S.restricted ? '' : '<button class="kp-row" data-a="kp-add"><span class="kb-av">＋</span><span><b>Thêm bé</b><em>Tên, ngày sinh</em></span></button>'}</div>`, (a, b) => {
    closeSheet();
    if (a === 'kp') setKid(b.dataset.id);
    else if (a === 'kp-add') vGo('settings');
  });
}
function topbar() {
  kidTab();
  const n = V.counts == null ? (typeof pendTotal === 'function' ? pendTotal() : 0) : V.counts;
  const bell = $('#v-bell');
  if (bell) { bell.querySelector('b').textContent = n > 99 ? '99+' : n; bell.querySelector('b').classList.toggle('hidden', !n); }
}

// Chuyển tab
function vGo(t, sub) {
  if (!MAIN.includes(t) && !SUB_OF[t]) t = 'today';
  if (SUB_OF[t] && MAIN.includes(tab)) V.back = tab;
  tab = t;
  const main = MAIN.includes(t) ? t : SUB_OF[t];
  document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x.dataset.tab === main));
  if (sub !== undefined) V.sub = sub;
  render(); window.scrollTo(0, 0);
}

const _renderV1 = render;
render = function () {
  if (!S) return;
  document.body.classList.add('v2');
  document.body.dataset.tab = tab;   // clay.css: màu riêng theo tab
  topbar();
  const view = $('#view');
  if (S.restricted) {
    // Người thân / giáo viên: Nhật ký (thả cảm xúc, bình luận), Học (chỉ xem), Gia đình (tài khoản)
    document.body.classList.add('ro2');
    if (!['feed', 'learn', 'family'].includes(tab)) { tab = 'feed'; document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x.dataset.tab === 'feed')); }
    if (tab === 'feed') return Feed.render();
    if (tab === 'family') return Hub.render();
    _renderV1(); return;
  }
  if (tab === 'today') return Today.render();
  if (tab === 'learn') return Learn.render();
  if (tab === 'feed') return Feed.render();
  if (tab === 'family') return Hub.render();
  // trang con kiểu cũ
  _renderV1();
  view.insertAdjacentHTML('afterbegin', `<div class="v-sub"><button class="v-back" data-a="V-back">‹</button><b>${esc(SUB_TITLE[tab] || '')}</b></div>`);
};
// Hình 3D dùng chung (web/app/art): thẻ banner có nhân vật, hàng lối tắt ô hình 3D
const artBanner = (img, title, sub, tone) => `<div class="art-banner ${tone || ''}"><div><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div><img src="art/${img}.webp" alt=""></div>`;
const artTiles = (list) => `<div class="art-tiles">${list.map(([img, label, act]) => `<button class="art-tile" data-a="${act}"><img src="art/${img}.webp" alt=""><span>${label}</span></button>`).join('')}</div>`;
// tiêu đề trang (dùng trong các màn hình mới)
const pageHead = (title, sub) => `<div class="v-head"><h1>${title}</h1>${sub ? `<div class="v-subt">${sub}</div>` : ''}</div>`;

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a^="V-"]');
  if (!b) return;
  const a = b.dataset.a;
  if (a === 'V-kid') return setKid(b.dataset.id);
  if (a === 'V-back') return vGo(V.back || SUB_OF[tab] || 'today');
  if (a === 'V-bell') return vGo('review');
  if (a === 'V-go') return vGo(b.dataset.v);
  if (a === 'V-addkid') return vGo('settings');
  if (a === 'V-kidpick') return kidPicker();
});
