/* FinGuard — phần dùng chung của bản thử Mực & vàng: biểu tượng, dữ liệu mẫu, thanh điều hướng, hoa văn tờ tiền. */
(() => {
  const FG = window.FG = {};
  const $ = FG.$ = s => document.querySelector(s);
  FG.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  FG.fmt = n => Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  FG.short = n => { const a = Math.abs(n); return a >= 1e6 ? (a/1e6).toFixed(a%1e6 ? 1 : 0).replace('.', ',') + 'tr' : Math.round(a/1e3) + 'k'; };
  FG.WD = ['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
  FG.TODAY = '2026-12-03';

  /* ---------- Biểu tượng ---------- */
  const g = (d, w = 1.8) => `<g stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none">${d}</g>`;
  const ICONS = {
    'i-plus': g('<path d="M12 5v14M5 12h14"/>', 2),
    'i-left': g('<path d="m15 18-6-6 6-6"/>', 2),
    'i-right': g('<path d="m9 18 6-6-6-6"/>', 2),
    'i-x': g('<path d="M18 6 6 18M6 6l12 12"/>', 2),
    'i-check': g('<path d="M20 6 9 17l-5-5"/>', 2.2),
    'i-del': g('<path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z"/><path d="m18 9-6 6M12 9l6 6"/>'),
    'i-home': g('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>'),
    'i-book': g('<path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5A2.5 2.5 0 0 0 4 21.5Z"/><path d="M9 7h7M9 11h7"/>'),
    'i-pen': g('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    'i-trash': g('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>'),
    'i-search': g('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
    'i-download': g('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
    'i-logout': g('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
    'i-eye': g('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'),
    'i-eye-off': g('<path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20"/>'),
    'i-shield': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" stroke="#FBF6EA" stroke-width="1.9" stroke-linejoin="round" fill="none"/>',
    // tài khoản
    'a-cash': g('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'),
    'a-bank': g('<path d="M3 21h18M5 21V10M19 21V10M9.5 21V10M14.5 21V10M2 10l10-7 10 7Z"/>'),
    'a-ewallet': g('<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>'),
    // danh mục
    'c-an': g('<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>'),
    'c-xe': g('<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h4l3-6h4l1 6M13 11l-2-4H8"/>'),
    'c-mua': g('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0"/>'),
    'c-hd': g('<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/>'),
    'c-nha': g('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M9 21v-7h6v7"/>'),
    'c-gt': g('<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>'),
    'c-sk': g('<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>'),
    'c-hoc': g('<path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>'),
    'c-khac': g('<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>'),
    'c-luong': g('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'),
    'c-thuong': g('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>'),
    'c-them': g('<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>'),
    'c-tang': g('<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9M2 15l6 6"/>'),
    'c-lai': g('<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>'),
  };
  document.body.insertAdjacentHTML('afterbegin',
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(ICONS).map(([k, v]) => `<symbol id="${k}" viewBox="0 0 24 24">${v}</symbol>`).join('')}</defs></svg>`);
  FG.icon = (id, s = 18, style = '') => `<svg width="${s}" height="${s}" aria-hidden="true"${style ? ` style="${style}"` : ''}><use href="#${id}"/></svg>`;

  /* ---------- Danh mục & tài khoản ---------- */
  FG.CATS = {
    an:{n:'Ăn uống', c:'#F08A97'}, xe:{n:'Di chuyển', c:'#8FB3D9'}, mua:{n:'Mua sắm', c:'#C9A7E8'},
    hd:{n:'Hóa đơn', c:'#D9C7A8'}, nha:{n:'Nhà ở', c:'#E9E2D6'}, gt:{n:'Giải trí', c:'#9FD3D0'},
    sk:{n:'Sức khỏe', c:'#E8B4A0'}, hoc:{n:'Học tập', c:'#B8CF8E'}, khac:{n:'Khác', c:'#9A9FA8'},
    luong:{n:'Lương', c:'#7FC8A9'}, thuong:{n:'Thưởng', c:'#7FC8A9'}, them:{n:'Việc làm thêm', c:'#7FC8A9'},
    tang:{n:'Được cho, tặng', c:'#7FC8A9'}, lai:{n:'Lãi tiết kiệm', c:'#7FC8A9'}
  };
  FG.EXP = ['an','xe','mua','hd','nha','gt','sk','hoc','khac'];
  FG.INC = ['luong','thuong','them','tang','lai'];
  FG.ACC = { cash:'Tiền mặt', bank:'Ngân hàng', ewallet:'Ví điện tử' };
  FG.BAL = { cash:955000, bank:30399000, ewallet:1531000 };

  /* ---------- Dữ liệu mẫu: tháng 11 (khớp trang Tổng quan) và đầu tháng 12 ---------- */
  FG.sampleTx = () => {
    let id = 1;
    const tx = [];
    const add = (d, t, cat, note, acc, amt) => tx.push({ id: id++, d, t, cat, note, acc, amt });
    const nov = n => `2026-11-${String(n).padStart(2, '0')}`;
    // Tháng 11: thu 18.000.000 đ, chi 14.104.000 đ, dư 3.896.000 đ
    add(nov(5), 'income', 'luong', 'Lương tháng 11', 'bank', 18000000);
    add(nov(1), 'expense', 'nha', 'Tiền nhà tháng 11', 'bank', 4500000);
    const food = [
      [2,'Phở','cash',45000],[3,'Cơm tấm','cash',40000],[4,'Bún chả','cash',45000],[6,'Đi chợ cả tuần','bank',620000],
      [7,'Cà phê','ewallet',39000],[8,'Ăn tối với bạn','bank',385000],[10,'Bánh mì','cash',25000],[11,'Bún bò','cash',50000],
      [13,'Đi chợ cả tuần','bank',585000],[14,'Trà sữa','ewallet',55000],[15,'Lẩu cuối tuần','bank',540000],[17,'Cơm trưa','cash',45000],
      [19,'Cà phê','ewallet',42000],[20,'Đi chợ cả tuần','bank',610000],[22,'Bún riêu','cash',40000],[24,'Cơm trưa','cash',45000],
      [26,'Đi chợ cả tuần','bank',598000],[28,'Ăn tối với bạn','bank',360000]
    ];
    food.forEach(([d, n, a, v]) => add(nov(d), 'expense', 'an', n, a, v));
    const foodSum = food.reduce((s, f) => s + f[3], 0);
    add(nov(29), 'expense', 'an', 'Đi chợ', 'cash', 4380000 - foodSum);
    [[9,'Quần áo mùa đông','bank',1260000],[18,'Đồ dùng nhà','bank',578000],[30,'Siêu thị','bank',312000]].forEach(([d,n,a,v]) => add(nov(d),'expense','mua',n,a,v));
    [[3,'Tiền điện','bank',612000],[3,'Tiền nước','bank',148000],[12,'Internet','bank',260000],[21,'Điện thoại','ewallet',300000]].forEach(([d,n,a,v]) => add(nov(d),'expense','hd',n,a,v));
    [[2,'Đổ xăng','cash',76000],[9,'Grab đi làm','ewallet',62000],[12,'Đổ xăng','cash',80000],[16,'Xe khách về quê','bank',420000],[23,'Đổ xăng','cash',78000],[25,'Grab đi làm','ewallet',58000],[27,'Gửi xe tháng','cash',152000],[30,'Grab đi làm','ewallet',38000]].forEach(([d,n,a,v]) => add(nov(d),'expense','xe',n,a,v));
    [[8,'Xem phim','ewallet',180000],[15,'Karaoke','bank',320000],[29,'Vé ca nhạc','bank',290000]].forEach(([d,n,a,v]) => add(nov(d),'expense','gt',n,a,v));
    // Tháng 12
    add('2026-12-01', 'expense', 'nha', 'Tiền nhà tháng 12', 'bank', 4500000);
    add('2026-12-02', 'expense', 'an', 'Phở', 'cash', 47000);
    add('2026-12-02', 'expense', 'an', 'Cà phê', 'ewallet', 42000);
    add('2026-12-03', 'expense', 'an', 'Bánh mì', 'cash', 24000);
    add('2026-12-03', 'expense', 'an', 'Cơm trưa', 'cash', 45000);
    add('2026-12-03', 'expense', 'an', 'Bún bò', 'bank', 67000);
    return tx;
  };

  FG.dayLabel = k => {
    const [yy, mm, dd] = k.split('-').map(Number);
    const base = `${String(dd).padStart(2,'0')}/${String(mm).padStart(2,'0')}`;
    if (k === FG.TODAY) return { name: 'Hôm nay', date: base };
    if (k === '2026-12-02') return { name: 'Hôm qua', date: base };
    return { name: FG.WD[new Date(yy, mm - 1, dd).getDay()], date: base };
  };

  FG.rowHTML = (x, opts = {}) => {
    const c = FG.CATS[x.cat], inc = x.t === 'income';
    return `<li class="row${opts.isNew ? ' is-new' : ''}${opts.actions ? ' has-actions' : ''}" data-id="${x.id}">
      <span class="cat-dot" style="color:${c.c}">${FG.icon('c-' + x.cat)}</span>
      <div class="row-main"><div class="row-line"><span class="row-name">${x.note || c.n}</span><span class="leader" aria-hidden="true"></span></div>
        <div class="row-meta">${c.n}, ${FG.ACC[x.acc]}</div></div>
      <span class="row-amt num ${inc ? 'is-income' : ''}">${inc ? '+' : '−'}${FG.fmt(x.amt)}</span>
      ${opts.actions ? `<span class="row-act"><button class="icon-btn" type="button" data-edit aria-label="Sửa ${x.note || c.n}">${FG.icon('i-pen', 16)}</button><button class="icon-btn" type="button" data-del aria-label="Xóa ${x.note || c.n}">${FG.icon('i-trash', 16)}</button></span>` : ''}
    </li>`;
  };

  /* ---------- Thanh trên & thanh tab ---------- */
  const PAGES = [
    { k:'home', href:'index.html', n:'Tổng quan', i:'i-home' },
    { k:'record', href:'ghi.html', n:'Ghi thu chi' },
    { k:'ledger', href:'so.html', n:'Sổ giao dịch', i:'i-book' },
  ];
  FG.chrome = (page, opt = {}) => {
    const top = $('header.topbar');
    if (top) top.innerHTML = `<div class="topbar-in">
      <a class="brand" href="index.html" aria-label="FinGuard, trang tổng quan"><span class="brand-mark">${FG.icon('i-shield', 17)}</span>FinGuard</a>
      <nav class="nav" aria-label="Điều hướng chính">${PAGES.map(p => `<a href="${p.href}"${p.k === page ? ' aria-current="page"' : ''}>${p.n}</a>`).join('')}</nav>
      <div class="topbar-end">
        ${page === 'record' ? '' : opt.quickAdd
          ? `<button class="btn btn-primary" type="button" data-open-add>${FG.icon('i-plus')} Ghi khoản mới <span class="kbd" aria-hidden="true">N</span></button>`
          : `<a class="btn btn-primary" href="ghi.html">${FG.icon('i-plus')} Ghi khoản mới <span class="kbd" aria-hidden="true">N</span></a>`}
        <a class="avatar" href="dang-nhap.html" title="Minh Anh, bấm để đăng xuất" aria-label="Tài khoản Minh Anh, đăng xuất">MA</a>
      </div></div>`;
    const tab = $('nav.tabbar');
    if (tab) tab.innerHTML = `
      <a href="index.html"${page === 'home' ? ' aria-current="page"' : ''}>${FG.icon('i-home', 22)}Tổng quan</a>
      ${opt.quickAdd ? `<button class="tab-add" type="button" data-open-add aria-label="Ghi khoản mới">${FG.icon('i-plus', 26)}</button>`
        : `<a class="tab-add" href="ghi.html" aria-label="Ghi thu chi"${page === 'record' ? ' aria-current="page"' : ''}>${FG.icon('i-plus', 26)}</a>`}
      <a href="so.html"${page === 'ledger' ? ' aria-current="page"' : ''}>${FG.icon('i-book', 22)}Sổ giao dịch</a>`;
    if (page !== 'record' && !opt.quickAdd) document.addEventListener('keydown', e => {
      if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); location.href = 'ghi.html'; }
    });
  };

  /* ---------- Toast ---------- */
  let toastT;
  FG.toast = msg => {
    let t = $('#toast');
    if (!t) { document.body.insertAdjacentHTML('beforeend', `<div class="toast" id="toast" role="status" aria-live="polite">${FG.icon('i-check')}<span></span></div>`); t = $('#toast'); }
    t.querySelector('span').textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  };

  /* ---------- Hoa văn tờ tiền (hoa thị guilloche + sóng) ---------- */
  FG.guilloche = (svg, o = {}) => {
    const w = svg.clientWidth, h = svg.clientHeight;
    if (!w || !h) return;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const cx = o.cx != null ? o.cx(w, h) : w - 210, cy = o.cy != null ? o.cy(w, h) : h * 0.42;
    const s = o.scale || 1;
    const ring = (R, A, n, copies, op) => {
      let out = '';
      for (let k = 0; k < copies; k++) {
        const rot = (k / copies) * Math.PI * 2 / n;
        let d = '';
        for (let i = 0; i <= 240; i++) {
          const t = (i / 240) * Math.PI * 2;
          const r = R + A * Math.sin(n * t + rot * n) * Math.cos(t * 2 + k * 0.08);
          d += (i ? 'L' : 'M') + (cx + r * Math.cos(t)).toFixed(1) + ' ' + (cy + r * Math.sin(t)).toFixed(1);
        }
        out += `<path d="${d}Z" style="opacity:${op};stroke-width:.7"/>`;
      }
      return out;
    };
    let waves = '';
    const y0 = o.waveY != null ? o.waveY(w, h) : h * 0.62, lines = o.waves ?? 16;
    for (let i = 0; i < lines; i++) {
      let d = '';
      for (let x = 0; x <= w; x += 8) {
        const y = y0 + i * 3.2 + 14 * Math.sin(x / 90 + i * 0.22) + 6 * Math.sin(x / 31 - i * 0.4);
        d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1);
      }
      waves += `<path d="${d}" style="opacity:${0.05 + (i % 4 === 0 ? 0.06 : 0)};stroke-width:.8"/>`;
    }
    svg.innerHTML = `${waves}${ring(150*s, 22*s, 9, 28, .16)}${ring(96*s, 14*s, 7, 22, .22)}${ring(44*s, 8*s, 5, 14, .3)}`;
  };
})();
