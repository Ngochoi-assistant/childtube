// ChildTube — "YouTube trên TV": đăng nhập YouTube (Premium, không quảng cáo) cho TV mà không phải gõ bằng remote.
// Bố mẹ nhập email trên điện thoại → bấm Kết nối → TV tự mở trang đăng nhập Google điền sẵn email →
// Google hỏi "Có phải bạn?" trên điện thoại → bấm Có → bấm ↩ trên remote. Màn này theo dõi từng bước TV báo về.
// Tài khoản Google không đi qua ChildTube: TV đăng nhập thẳng với Google, ChildTube chỉ lưu email để điền sẵn.
const YtTV = {
  tvs: [], tv: null, sentAt: 0, timer: null,
  // Dòng trên trang Gia đình
  row() {
    const tvs = S.tvs || [];
    const on = tvs.filter((t) => t.yt_state === 'back' || t.yt_state === 'opening');
    const sub = !tvs.length ? 'Ghép TV trước, rồi đăng nhập YouTube từ điện thoại' : on.length ? `Đã kết nối: ${on.map((t) => t.name).join(', ')}` : 'Chưa kết nối · bỏ quảng cáo bằng YouTube Premium';
    return `<div class="item tap" data-a="Y-open"><div class="ic">▶️</div><div class="info"><div class="t">YouTube trên TV</div><div class="m">${esc(sub)}</div></div><span class="chev">›</span></div>`;
  },
  myEmail() { return (S.family && S.family.yt_email) || ((S.members || []).find((m) => m.me) || {}).email || ''; },
  open() {
    this.tvs = S.tvs || [];
    if (!this.tv || !this.tvs.some((t) => t.id === this.tv)) this.tv = this.tvs[0] ? this.tvs[0].id : null;
    this.sentAt = 0;
    const flow = `<div class="yt-flow"><div><span>📱</span><b>Điện thoại</b><em>nhập email, bấm Kết nối</em></div><i>›</i>
      <div><span>📺</span><b>TV tự mở</b><em>trang Google, điền sẵn email</em></div><i>›</i>
      <div><span>✅</span><b>Bấm "Có"</b><em>trên thông báo Google</em></div></div>`;
    if (!this.tvs.length) {
      sheet(`<h3>▶️ YouTube trên TV</h3>${flow}<div class="empty">Chưa có TV nào. Hãy ghép TV ở Gia đình → TV & giờ xem trước nhé.</div>`);
      return;
    }
    sheet(`<h3>▶️ YouTube trên TV</h3>
      <p class="hint">Đăng nhập tài khoản <b>YouTube Premium</b> cho TV để video của bé không có quảng cáo. Không cần gõ bằng remote.</p>
      ${flow}
      ${this.tvs.length > 1 ? `<label>TV nào?</label><div class="chips">${this.tvs.map((t) => `<button class="chip ${t.id === this.tv ? 'on' : ''}" data-a="y-tv" data-v="${t.id}">📺 ${esc(t.name)}</button>`).join('')}</div>` : ''}
      <label>Email tài khoản YouTube</label><input id="y-email" type="email" inputmode="email" autocomplete="email" value="${esc(this.myEmail())}" placeholder="vd: bome@gmail.com">
      <p class="hint">Mật khẩu không nhập ở đây. Google sẽ tự hỏi xác nhận trên điện thoại đang đăng nhập tài khoản này.</p>
      <button class="btn primary" data-a="y-go">📺 Kết nối ngay</button>
      <div id="y-steps"></div>
      <button class="btn link" data-a="y-off">Tắt YouTube Premium trên TV này (phát ẩn danh)</button>`,
    async (a, b) => {
      if (a === 'y-tv') { this.tv = b.dataset.v; document.querySelectorAll('[data-a=y-tv]').forEach((x) => x.classList.toggle('on', x === b)); this.sentAt = 0; return this.paint(); }
      if (a === 'y-go' || a === 'y-off') {
        const ok = await act(() => rpc('ct_tv_youtube', { p_tv: this.tv, p_action: a === 'y-off' ? 'off' : 'login', p_email: $('#y-email').value }), a === 'y-off' ? 'Đã gửi lệnh tắt tới TV' : 'Đã gửi tới TV');
        if (ok === undefined) return;
        if (S.family && a === 'y-go') S.family.yt_email = $('#y-email').value.trim().toLowerCase();
        this.sentAt = Date.now();
        return this.poll();
      }
    });
    this.poll();
  },
  async poll() {
    clearTimeout(this.timer);
    if (!$('#y-steps') || $('#sheet').classList.contains('hidden')) return;
    try { this.tvs = await rpc('ct_tv_youtube', { p_action: 'status' }); S.tvs = (S.tvs || []).map((t) => ({ ...t, ...(this.tvs.find((x) => x.id === t.id) || {}) })); } catch (e) { /* mạng chậm */ }
    this.paint();
    const t = this.tvs.find((x) => x.id === this.tv);
    const busy = t && (t.yt_req || (t.yt_state === 'opening' && Date.parse(t.yt_at) > Date.now() - 15 * 60e3));
    if (busy || (this.sentAt && Date.now() - this.sentAt < 20 * 60e3)) this.timer = setTimeout(() => this.poll(), 3000);
  },
  paint() {
    const el = $('#y-steps'); if (!el) return;
    const t = this.tvs.find((x) => x.id === this.tv);
    if (!t) { el.innerHTML = ''; return; }
    const req = t.yt_req, st = t.yt_state;
    if (!req && !st) { el.innerHTML = ''; return; }
    if (st === 'cancel' && !req) { el.innerHTML = `<div class="yt-steps">${this.step('wait', 'Đã huỷ trên TV', 'Ai đó bấm ↩ trên remote khi TV đang đếm ngược. Bấm Kết nối ngay để thử lại.')}</div>`; return; }
    if (req === 'off' || st === 'off') {
      el.innerHTML = `<div class="yt-steps">${this.step(st === 'off' ? 'done' : 'now', 'TV tắt YouTube Premium', st === 'off' ? 'Xong — video phát ẩn danh như trước.' : 'Đang chờ TV nhận lệnh… (TV cần đang mở ChildTube)')}</div>`;
      return;
    }
    const s2 = st === 'opening' || st === 'back' ? 'done' : 'now';
    const s3 = st === 'back' ? 'done' : st === 'opening' ? 'now' : 'wait';
    const s4 = st === 'back' ? 'done' : st === 'opening' ? 'now' : 'wait';
    el.innerHTML = `<div class="yt-steps">
      ${this.step('done', 'Đã gửi lệnh tới TV', '')}
      ${this.step(s2, 'TV mở trang đăng nhập Google', s2 === 'now' ? 'Đang chờ TV… Hãy bật TV và mở ChildTube (ở bất kỳ màn nào trừ lúc đang phát video).' : 'TV đã mở, email điền sẵn.')}
      ${this.step(s3, 'Xác nhận trên điện thoại', 'Google gửi thông báo <b>"Có phải bạn đang đăng nhập?"</b> tới điện thoại này → chọn <b>Có</b>. Không thấy thì mở app Gmail / YouTube. Nếu TV hỏi mật khẩu, nhập bằng remote một lần.')}
      ${this.step(s4, 'Bấm ↩ Quay lại trên remote', st === 'back' ? 'TV đã về ChildTube. Video phát bằng tài khoản vừa đăng nhập 🎉' : 'Khi TV hiện trang chủ YouTube là đã đăng nhập xong.')}
    </div>`;
  },
  step(state, title, sub) {
    const ic = state === 'done' ? '✓' : state === 'now' ? '<span class="spin"></span>' : '';
    return `<div class="yt-step ${state}"><span class="yt-dot">${ic}</span><div><b>${title}</b>${sub ? `<em>${sub}</em>` : ''}</div></div>`;
  },
};
$('#view').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a="Y-open"]');
  if (b) YtTV.open();
});
