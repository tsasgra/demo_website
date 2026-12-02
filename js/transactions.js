// Trang Sổ giao dịch: lọc theo tháng / loại / danh mục / từ khóa, sửa, xóa, xuất CSV
(function (FG) {
  const user = FG.requireAuth();
  if (!user) return;
  FG.mountShell('transactions', user);

  const $ = (id) => document.getElementById(id);
  const num = FG.fmt.num;
  const params = new URLSearchParams(location.search);
  const f = {
    month: /^\d{4}-\d{2}$/.test(params.get('month') || '') ? params.get('month') : FG.month.current(),
    type: 'all',
    category: 'all',
    q: '',
  };
  let txs = [];

  $('csvBtn').innerHTML = FG.icon('download', 18) + 'Xuất CSV';
  $('prevMonth').innerHTML = FG.icon('chevL', 18);
  $('nextMonth').innerHTML = FG.icon('chevR', 18);
  $('searchIc').innerHTML = FG.icon('search', 17);

  function fillCategories() {
    const groups = f.type === 'all' ? ['expense', 'income'] : [f.type];
    const label = { expense: 'Khoản chi', income: 'Khoản thu' };
    let html = '<option value="all">Mọi danh mục</option>';
    groups.forEach((g) => {
      html += `<optgroup label="${label[g]}">` + FG.CATEGORIES[g].map((c) => `<option value="${c.id}">${c.name}</option>`).join('') + '</optgroup>';
    });
    $('catFilter').innerHTML = html;
    if (![...$('catFilter').options].some((o) => o.value === f.category)) f.category = 'all';
    $('catFilter').value = f.category;
  }

  // Bỏ dấu để tìm "pho" vẫn ra "Phở"
  const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  function mark(text) {
    const q = fold(f.q.trim());
    if (!q) return FG.esc(text);
    const i = fold(text).indexOf(q);
    if (i < 0) return FG.esc(text);
    return FG.esc(text.slice(0, i)) + `<mark class="mark">${FG.esc(text.slice(i, i + q.length))}</mark>` + FG.esc(text.slice(i + q.length));
  }

  function filtered() {
    const q = fold(f.q.trim());
    return txs.filter(
      (t) =>
        t.date.startsWith(f.month) &&
        (f.type === 'all' || t.type === f.type) &&
        (f.category === 'all' || t.category === f.category) &&
        (!q || fold((t.note || '') + ' ' + FG.cat(t.category).name).includes(q))
    );
  }

  function render() {
    const monthWord = FG.month.label(f.month);
    $('monthLabel').textContent = monthWord;
    $('nextMonth').disabled = f.month >= FG.month.current();
    document.querySelectorAll('#typeSeg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.type === f.type));
    const list = filtered();
    const t = FG.calc.totals(list);

    $('summary').innerHTML = `
      <div><dt>Thu</dt><dd class="num is-income">${t.income ? '+' : ''}${num(t.income)}<small>đ</small></dd></div>
      <div><dt>Chi</dt><dd class="num">${t.expense ? '−' : ''}${num(t.expense)}<small>đ</small></dd></div>
      <div><dt>Chênh lệch</dt><dd class="num${t.net < 0 ? ' is-negative' : ''}">${t.net < 0 ? '−' : ''}${num(Math.abs(t.net))}<small>đ</small></dd></div>
      <div class="count"><dt>Số giao dịch</dt><dd class="num">${t.count}</dd></div>`;

    if (!list.length) {
      const filtering = f.type !== 'all' || f.category !== 'all' || f.q.trim();
      $('ledger').innerHTML = filtering
        ? `<div class="empty"><strong>Không có giao dịch nào khớp bộ lọc</strong>${
            f.q.trim() ? `Không tìm thấy “${FG.esc(f.q.trim())}” trong ${monthWord.toLowerCase()}.` : 'Thử chọn loại hoặc danh mục khác.'
          }<br><button class="btn btn-ghost" type="button" id="clearFilter">Xóa bộ lọc</button></div>`
        : `<div class="empty"><strong>${monthWord} chưa có giao dịch nào</strong>Ghi khoản thu hoặc chi để sổ bắt đầu có dòng.<br><a class="btn btn-primary" href="record.html">${FG.icon('plus', 18)}Ghi khoản mới</a></div>`;
      const c = $('clearFilter');
      if (c) c.addEventListener('click', clearFilters);
      return;
    }

    const days = {};
    list.forEach((x) => (days[x.date] = days[x.date] || []).push(x));
    $('ledger').innerHTML = Object.keys(days)
      .sort((a, b) => b.localeCompare(a))
      .map((d) => {
        const net = FG.calc.totals(days[d]).net;
        const dt = FG.date.parse(d);
        const lab = FG.date.label(d);
        const name = lab.includes(',') ? lab.split(',')[0] : lab;
        return `<section class="book-day" aria-label="${name}, ${FG.date.short(d)}">
          <div class="day-side"><div class="day-num num">${String(dt.getDate()).padStart(2, '0')}</div><div class="day-name">${name}, tháng ${dt.getMonth() + 1}</div><div class="day-net num">${net >= 0 ? '+' : '−'}${num(Math.abs(net))} đ</div></div>
          <ul class="rows">${days[d].map((x) => FG.txRow(x, { actions: true, link: true, mark })).join('')}</ul>
        </section>`;
      })
      .join('');
  }

  function clearFilters() {
    f.type = 'all';
    f.category = 'all';
    f.q = '';
    $('q').value = '';
    fillCategories();
    render();
    $('q').focus();
  }

  async function reload() {
    txs = await FG.tx.list();
    render();
  }

  // ----- Sự kiện -----
  const goMonth = (n) => {
    const next = FG.month.shift(f.month, n);
    if (next > FG.month.current()) return;
    f.month = next;
    history.replaceState(null, '', '?month=' + f.month);
    render();
  };
  $('prevMonth').addEventListener('click', () => goMonth(-1));
  $('nextMonth').addEventListener('click', () => goMonth(1));
  $('typeSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    f.type = b.dataset.type;
    fillCategories();
    render();
  });
  $('catFilter').addEventListener('change', (e) => {
    f.category = e.target.value;
    render();
  });
  let qt;
  $('q').addEventListener('input', (e) => {
    clearTimeout(qt);
    qt = setTimeout(() => {
      f.q = e.target.value;
      render();
    }, 120);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      $('q').focus();
    }
  });

  $('ledger').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) {
      FG.deleteTx(del.dataset.del, reload);
      return;
    }
    if (e.target.closest('a,button')) return;
    const row = e.target.closest('.row');
    if (row) location.href = 'record.html?id=' + encodeURIComponent(row.dataset.id);
  });

  $('csvBtn').addEventListener('click', () => {
    const list = filtered().sort((a, b) => a.date.localeCompare(b.date));
    if (!list.length) {
      FG.toast('Không có giao dịch nào để xuất trong bộ lọc hiện tại.');
      return;
    }
    const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
    const rows = [['Ngày', 'Loại', 'Danh mục', 'Tài khoản', 'Ghi chú', 'Số tiền']].concat(
      list.map((t) => [t.date, t.type === 'income' ? 'Thu' : 'Chi', FG.cat(t.category).name, FG.account(t.account).name, t.note || '', (t.type === 'income' ? '' : '-') + t.amount])
    );
    const csv = '﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'finguard-' + f.month + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    FG.toast('Đã xuất ' + list.length + ' giao dịch ra tệp CSV');
  });

  fillCategories();
  reload();
  const flash = sessionStorage.getItem('fg_flash');
  if (flash) {
    sessionStorage.removeItem('fg_flash');
    FG.toast(flash);
  }
})(window.FG);
