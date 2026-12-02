// Trang Sổ giao dịch: lọc theo tháng / loại / danh mục / từ khóa, sửa, xóa, xuất CSV
(function (FG) {
  const user = FG.requireAuth();
  if (!user) return;
  FG.mountShell('transactions', user);

  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const f = {
    month: /^\d{4}-\d{2}$/.test(params.get('month') || '') ? params.get('month') : FG.month.current(),
    type: 'all',
    category: 'all',
    q: '',
  };
  let txs = [];

  $('newBtn').innerHTML = FG.icon('plus', 18) + 'Ghi khoản mới';
  $('csvBtn').innerHTML = FG.icon('download', 18) + 'Xuất CSV';
  $('prevMonth').innerHTML = FG.icon('chevL');
  $('nextMonth').innerHTML = FG.icon('chevR');
  $('searchIc').innerHTML = FG.icon('search', 18);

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

  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

  function filtered() {
    const q = norm(f.q.trim());
    return txs.filter(
      (t) =>
        t.date.startsWith(f.month) &&
        (f.type === 'all' || t.type === f.type) &&
        (f.category === 'all' || t.category === f.category) &&
        (!q || norm((t.note || '') + ' ' + FG.cat(t.category).name).includes(q))
    );
  }

  function render() {
    $('monthLabel').textContent = FG.month.label(f.month);
    $('nextMonth').disabled = f.month >= FG.month.current();
    const list = filtered();
    const t = FG.calc.totals(list);

    $('summary').innerHTML = `
      <span class="pos">Thu<b>+${FG.fmt.money(t.income)}</b></span>
      <span>Chi<b>−${FG.fmt.money(t.expense)}</b></span>
      <span>Chênh lệch<b style="color:${t.net < 0 ? 'var(--rose)' : 'inherit'}">${t.net < 0 ? '−' : ''}${FG.fmt.money(Math.abs(t.net))}</b></span>
      <span class="count">${t.count} giao dịch</span>`;

    if (!list.length) {
      const filtering = f.type !== 'all' || f.category !== 'all' || f.q.trim();
      $('ledger').innerHTML = filtering
        ? `<div class="panel empty"><b>Không có giao dịch khớp bộ lọc</b>Thử đổi loại, danh mục hoặc từ khóa tìm kiếm.<br><button class="btn btn-ghost" id="clearFilter" type="button">Bỏ lọc</button></div>`
        : `<div class="panel empty"><b>Chưa có giao dịch trong ${FG.month.label(f.month).toLowerCase()}</b>Ghi khoản thu hoặc chi để chúng xuất hiện ở đây.<br><a class="btn btn-primary" href="record.html">${FG.icon('plus', 18)}Ghi khoản mới</a></div>`;
      const c = $('clearFilter');
      if (c) c.addEventListener('click', clearFilters);
      return;
    }

    const days = {};
    list.forEach((t) => (days[t.date] = days[t.date] || []).push(t));
    $('ledger').innerHTML = Object.keys(days)
      .sort((a, b) => b.localeCompare(a))
      .map((d) => {
        const dt = FG.calc.totals(days[d]);
        const net = dt.net;
        return `<section class="day-group">
          <div class="day-head"><b>${FG.date.label(d)}</b><span>${net >= 0 ? '+' : '−'}${FG.fmt.money(Math.abs(net))}</span></div>
          <div class="panel"><ul class="tx-list">${days[d].map((t) => FG.txRow(t, { actions: true })).join('')}</ul></div>
        </section>`;
      })
      .join('');
  }

  function clearFilters() {
    f.type = 'all';
    f.category = 'all';
    f.q = '';
    $('q').value = '';
    document.querySelectorAll('#typeSeg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.type === 'all'));
    fillCategories();
    render();
  }

  async function reload() {
    txs = await FG.tx.list();
    render();
  }

  // ----- Sự kiện -----
  $('prevMonth').addEventListener('click', () => {
    f.month = FG.month.shift(f.month, -1);
    history.replaceState(null, '', '?month=' + f.month);
    render();
  });
  $('nextMonth').addEventListener('click', () => {
    if (f.month >= FG.month.current()) return;
    f.month = FG.month.shift(f.month, 1);
    history.replaceState(null, '', '?month=' + f.month);
    render();
  });
  document.querySelectorAll('#typeSeg button').forEach((b) =>
    b.addEventListener('click', () => {
      f.type = b.dataset.type;
      document.querySelectorAll('#typeSeg button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      fillCategories();
      render();
    })
  );
  $('catFilter').addEventListener('change', (e) => {
    f.category = e.target.value;
    render();
  });
  $('q').addEventListener('input', (e) => {
    f.q = e.target.value;
    render();
  });

  $('ledger').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) {
      e.stopPropagation();
      FG.deleteTx(del.dataset.del, reload);
      return;
    }
    if (e.target.closest('a')) return;
    const li = e.target.closest('.tx');
    if (li) location.href = 'record.html?id=' + li.dataset.id;
  });

  $('csvBtn').addEventListener('click', () => {
    const list = filtered();
    if (!list.length) {
      FG.toast('Không có giao dịch nào để xuất trong bộ lọc hiện tại.');
      return;
    }
    const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
    const rows = [['Ngày', 'Loại', 'Danh mục', 'Tài khoản', 'Số tiền', 'Ghi chú']].concat(
      list.map((t) => [t.date, t.type === 'income' ? 'Thu' : 'Chi', FG.cat(t.category).name, FG.account(t.account).name, (t.type === 'income' ? '' : '-') + t.amount, t.note || ''])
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
