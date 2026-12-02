// Tiện ích dùng chung: icon, danh mục, định dạng tiền/ngày, khung điều hướng, toast, hộp xác nhận.
window.FG = window.FG || {};
(function (FG) {
  // ---------- Icon (nét 24px) ----------
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    shield: '<path d="M12 3 5 6v5.5c0 4.3 3 8 7 9.5 4-1.5 7-5.2 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    // danh mục
    food: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17.5 21V3c-2.2 1-3.5 3.6-3.5 7.5V13h3.5"/>',
    transport: '<rect x="4" y="3.5" width="16" height="13" rx="2.5"/><path d="M4 10.5h16M8 16.5V20M16 16.5V20M8 13.5h.01M16 13.5h.01"/>',
    shopping: '<path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    bills: '<path d="M13 2.5 4.5 14H11l-1 7.5L19.5 10H13z"/>',
    housing: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v11h14V9M10 20v-5h4v5"/>',
    entertainment: '<rect x="2.5" y="7" width="19" height="11" rx="4"/><path d="M7.5 10.5v4M5.5 12.5h4M15 11.5h.01M17.5 13.5h.01" />',
    health: '<path d="M20.4 8.6a4.8 4.8 0 0 0-8.4-3.2 4.8 4.8 0 0 0-8.4 3.2C3.6 14 12 20 12 20s8.4-6 8.4-11.4z"/>',
    education: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v5c1.5 1.4 3.4 2 5.5 2s4-.6 5.5-2v-5"/>',
    other: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
    salary: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 12h.01M18 12h.01"/>',
    bonus: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
    freelance: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 20h20"/>',
    gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8C10.5 4 7 4 7 6s2.5 2 5 2zm0 0c1.5-4 5-4 5-2s-2.5 2-5 2z"/>',
    interest: '<path d="M18.5 5.5 5.5 18.5"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
    // tài khoản
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
    bank: '<path d="M3 9.5h18L12 4z"/><path d="M5.5 9.5v8M10 9.5v8M14 9.5v8M18.5 9.5v8M3 20.5h18"/>',
    ewallet: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>',
  };
  FG.icon = (name, size) =>
    `<svg class="ic" width="${size || 20}" height="${size || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.other}</svg>`;

  // ---------- Danh mục & tài khoản ----------
  FG.CATEGORIES = {
    expense: [
      { id: 'food', name: 'Ăn uống', icon: 'food', color: '#C9721F' },
      { id: 'transport', name: 'Di chuyển', icon: 'transport', color: '#2F6FA8' },
      { id: 'shopping', name: 'Mua sắm', icon: 'shopping', color: '#A83F8C' },
      { id: 'bills', name: 'Hóa đơn', icon: 'bills', color: '#A88412' },
      { id: 'housing', name: 'Nhà ở', icon: 'housing', color: '#5B4FB0' },
      { id: 'entertainment', name: 'Giải trí', icon: 'entertainment', color: '#1F8A7E' },
      { id: 'health', name: 'Sức khỏe', icon: 'health', color: '#C23F57' },
      { id: 'education', name: 'Học tập', icon: 'education', color: '#4E6A1E' },
      { id: 'other-expense', name: 'Khác', icon: 'other', color: '#6E7466' },
    ],
    income: [
      { id: 'salary', name: 'Lương', icon: 'salary', color: '#4F6A0C' },
      { id: 'bonus', name: 'Thưởng', icon: 'bonus', color: '#A88412' },
      { id: 'freelance', name: 'Việc làm thêm', icon: 'freelance', color: '#1F8A7E' },
      { id: 'gift', name: 'Được cho, tặng', icon: 'gift', color: '#A83F8C' },
      { id: 'interest', name: 'Lãi tiết kiệm', icon: 'interest', color: '#2F6FA8' },
      { id: 'other-income', name: 'Khác', icon: 'other', color: '#6E7466' },
    ],
  };
  const ALL_CATS = [...FG.CATEGORIES.expense, ...FG.CATEGORIES.income];
  FG.cat = (id) => ALL_CATS.find((c) => c.id === id) || { id, name: 'Khác', icon: 'other', color: '#6E7466' };

  FG.ACCOUNTS = [
    { id: 'cash', name: 'Tiền mặt', icon: 'cash' },
    { id: 'bank', name: 'Ngân hàng', icon: 'bank' },
    { id: 'ewallet', name: 'Ví điện tử', icon: 'ewallet' },
  ];
  FG.account = (id) => FG.ACCOUNTS.find((a) => a.id === id) || FG.ACCOUNTS[0];

  // ---------- Định dạng ----------
  const nf = new Intl.NumberFormat('vi-VN');
  FG.fmt = {
    num: (n) => nf.format(Math.round(n)),
    money: (n) => nf.format(Math.round(n)) + ' đ',
    signed: (n, type) => (type === 'income' ? '+' : '−') + nf.format(Math.round(Math.abs(n))) + ' đ',
    // 18.000.000 -> "18tr", 450.000 -> "450k"
    short(n) {
      const a = Math.abs(n);
      const sign = n < 0 ? '−' : '';
      if (a >= 1e6) return sign + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace('.', ',').replace(',0', '') + 'tr';
      if (a >= 1e3) return sign + Math.round(a / 1e3) + 'k';
      return sign + a;
    },
  };
  FG.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Ngày tháng (dạng YYYY-MM-DD theo giờ máy) ----------
  const pad = (n) => String(n).padStart(2, '0');
  const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  FG.date = {
    iso: (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()),
    parse: (s) => {
      const [y, m, d] = s.split('-').map(Number);
      return new Date(y, m - 1, d);
    },
    today: () => FG.date.iso(new Date()),
    addDays: (s, n) => {
      const d = FG.date.parse(s);
      d.setDate(d.getDate() + n);
      return FG.date.iso(d);
    },
    short: (s) => {
      const d = FG.date.parse(s);
      return pad(d.getDate()) + '/' + pad(d.getMonth() + 1);
    },
    weekday: (s) => WEEKDAYS[FG.date.parse(s).getDay()],
    // "Hôm nay", "Hôm qua", "Thứ Hai, 30/11"
    label(s) {
      const t = FG.date.today();
      if (s === t) return 'Hôm nay';
      if (s === FG.date.addDays(t, -1)) return 'Hôm qua';
      const d = FG.date.parse(s);
      const yr = d.getFullYear() !== new Date().getFullYear() ? '/' + d.getFullYear() : '';
      return WEEKDAYS[d.getDay()] + ', ' + FG.date.short(s) + yr;
    },
    long(s) {
      const d = FG.date.parse(s);
      return WEEKDAYS[d.getDay()] + ', ' + d.getDate() + ' tháng ' + (d.getMonth() + 1);
    },
  };
  FG.month = {
    current: () => FG.date.today().slice(0, 7),
    shift(ym, n) {
      const [y, m] = ym.split('-').map(Number);
      const d = new Date(y, m - 1 + n, 1);
      return d.getFullYear() + '-' + pad(d.getMonth() + 1);
    },
    label(ym) {
      const [y, m] = ym.split('-').map(Number);
      return 'Tháng ' + m + '/' + y;
    },
  };

  // ---------- Hàng giao dịch dùng chung ----------
  FG.txRow = (t, opts) => {
    opts = opts || {};
    const c = FG.cat(t.category);
    const sub = opts.sub === 'date' ? FG.date.label(t.date) : FG.account(t.account).name;
    const actions = opts.actions
      ? `<span class="tx-actions">
           <a class="icon-btn" href="record.html?id=${t.id}" aria-label="Sửa giao dịch">${FG.icon('edit', 18)}</a>
           <button class="icon-btn danger" data-del="${t.id}" aria-label="Xóa giao dịch">${FG.icon('trash', 18)}</button>
         </span>`
      : '';
    return `<li class="tx" data-id="${t.id}">
      <span class="cat-ic" style="--c:${c.color}">${FG.icon(c.icon, 18)}</span>
      <span class="tx-main">
        <span class="tx-title">${FG.esc(c.name)}</span>
        ${t.note ? `<span class="tx-note">${FG.esc(t.note)}</span>` : ''}
      </span>
      <span class="tx-amt">
        <span class="amt ${t.type === 'income' ? 'pos' : 'neg'}">${FG.fmt.signed(t.amount, t.type)}</span>
        <span class="tx-sub">${sub}</span>
      </span>
      ${actions}
    </li>`;
  };

  // ---------- Khung trang: thanh bên + thanh tab di động ----------
  FG.requireAuth = () => {
    const u = FG.auth.currentUser();
    if (!u) location.replace('auth.html');
    return u;
  };

  const initials = (name) => {
    const parts = name.trim().split(/\s+/);
    return ((parts.length > 1 ? parts[parts.length - 1][0] : '') + parts[0][0]).toUpperCase();
  };
  FG.firstName = (name) => name.trim().split(/\s+/).pop();

  FG.mountShell = (active, user) => {
    const nav = [
      { id: 'dashboard', href: 'index.html', label: 'Tổng quan', icon: 'home' },
      { id: 'record', href: 'record.html', label: 'Ghi thu chi', icon: 'plus' },
      { id: 'transactions', href: 'transactions.html', label: 'Sổ giao dịch', icon: 'list' },
    ];
    const cur = (id) => (id === active ? ' aria-current="page"' : '');
    const side = document.getElementById('sidebar');
    side.innerHTML = `
      <a class="brand" href="index.html"><span class="brand-mark">${FG.icon('shield', 18)}</span>FinGuard</a>
      <nav class="side-nav" aria-label="Điều hướng chính">
        ${nav.map((n) => `<a href="${n.href}"${cur(n.id)}>${FG.icon(n.icon)}<span>${n.label}</span></a>`).join('')}
      </nav>
      <div class="side-foot">
        <span class="avatar">${FG.esc(initials(user.name))}</span>
        <span class="me"><b>${FG.esc(user.name)}</b><small>${FG.esc(user.email)}</small></span>
        <button class="icon-btn on-dark" id="logoutBtn" aria-label="Đăng xuất" title="Đăng xuất">${FG.icon('logout', 18)}</button>
      </div>`;
    side.querySelector('#logoutBtn').addEventListener('click', FG.auth.logout);

    const tab = document.getElementById('tabbar');
    tab.innerHTML = `
      <a href="index.html"${cur('dashboard')}>${FG.icon('home')}<span>Tổng quan</span></a>
      <a href="record.html" class="tab-add"${cur('record')} aria-label="Ghi thu chi">${FG.icon('plus', 26)}</a>
      <a href="transactions.html"${cur('transactions')}>${FG.icon('list')}<span>Sổ giao dịch</span></a>`;

    // Phím tắt N: mở trang ghi khoản mới
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'n' && e.key !== 'N') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = document.activeElement;
      if (el && (el.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(el.tagName))) return;
      if (active !== 'record') location.href = 'record.html';
    });
  };

  // ---------- Toast ----------
  let toastTimer;
  FG.toast = (msg, action) => {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.innerHTML = `<span>${FG.esc(msg)}</span>` + (action ? `<button type="button">${FG.esc(action.label)}</button>` : '');
    if (action) {
      el.querySelector('button').onclick = () => {
        el.classList.remove('show');
        action.fn();
      };
    }
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), action ? 6000 : 3200);
  };

  // ---------- Hộp xác nhận ----------
  FG.confirm = ({ title, body, ok, danger }) =>
    new Promise((resolve) => {
      const d = document.createElement('dialog');
      d.className = 'modal';
      d.innerHTML = `<form method="dialog">
        <h2>${FG.esc(title)}</h2>
        <p>${body}</p>
        <div class="modal-actions">
          <button value="cancel" class="btn btn-ghost">Hủy</button>
          <button value="ok" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${FG.esc(ok || 'Đồng ý')}</button>
        </div>
      </form>`;
      document.body.appendChild(d);
      d.addEventListener('close', () => {
        resolve(d.returnValue === 'ok');
        d.remove();
      });
      d.showModal();
      d.querySelector('[value=cancel]').focus();
    });

  // Xóa một giao dịch có hỏi lại + cho hoàn tác
  FG.deleteTx = async (id, onDone) => {
    const t = await FG.tx.get(id);
    if (!t) return;
    const yes = await FG.confirm({
      title: 'Xóa giao dịch này?',
      body: `${FG.esc(FG.cat(t.category).name)}, <b>${FG.fmt.signed(t.amount, t.type)}</b>, ngày ${FG.date.short(t.date)}. Số dư sẽ được tính lại.`,
      ok: 'Xóa giao dịch',
      danger: true,
    });
    if (!yes) return;
    await FG.tx.remove(id);
    onDone && onDone();
    FG.toast('Đã xóa giao dịch', {
      label: 'Hoàn tác',
      fn: async () => {
        await FG.tx.restore(t);
        onDone && onDone();
        FG.toast('Đã khôi phục giao dịch');
      },
    });
  };
})(window.FG);
