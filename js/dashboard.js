// Trang Tổng quan
(function (FG) {
  const user = FG.requireAuth();
  if (!user) return;
  FG.mountShell('dashboard', user);

  const $ = (id) => document.getElementById(id);
  const hour = new Date().getHours();
  const hello = hour < 11 ? 'Chào buổi sáng' : hour < 13 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  $('greeting').textContent = hello + ', ' + FG.firstName(user.name);
  $('today').textContent = FG.date.long(FG.date.today());
  $('newBtn').innerHTML = FG.icon('plus', 18) + 'Ghi khoản mới';
  $('prevMonth').innerHTML = FG.icon('chevL');
  $('nextMonth').innerHTML = FG.icon('chevR');

  let txs = [];
  let month = FG.month.current();
  let mode = 'balance';
  const chart = FG.charts.mount($('chart'));

  function renderBalance() {
    const b = FG.calc.balances(user, txs);
    const big = $('balTotal');
    big.innerHTML = (b.total < 0 ? '−' : '') + FG.fmt.num(Math.abs(b.total)) + ' <small>đ</small>';
    big.classList.toggle('negative', b.total < 0);
    $('accts').innerHTML = FG.ACCOUNTS.map(
      (a) => `<div class="acct"><span class="name">${FG.icon(a.icon, 15)}${a.name}</span><b class="${b[a.id] < 0 ? 'neg' : ''}">${(b[a.id] < 0 ? '−' : '') + FG.fmt.money(Math.abs(b[a.id]))}</b></div>`
    ).join('');
  }

  function renderMonth() {
    const cur = FG.calc.inMonth(txs, month);
    const prevYm = FG.month.shift(month, -1);
    const t = FG.calc.totals(cur);
    const p = FG.calc.totals(FG.calc.inMonth(txs, prevYm));
    $('monthLabel').textContent = FG.month.label(month);
    $('nextMonth').disabled = month >= FG.month.current();
    $('mIncome').textContent = FG.fmt.money(t.income);
    $('mExpense').textContent = FG.fmt.money(t.expense);
    $('mNet').textContent = (t.net < 0 ? '−' : '') + FG.fmt.money(Math.abs(t.net));
    $('mNet').style.color = t.net < 0 ? 'var(--rose)' : '';
    $('mIncomeCmp').textContent = 'Tháng trước ' + FG.fmt.money(p.income);
    $('mExpenseCmp').textContent = 'Tháng trước ' + FG.fmt.money(p.expense);
    $('mCount').textContent = t.count + ' giao dịch';

    const meter = $('meter');
    if (!t.income && !t.expense) {
      $('meterFill').style.width = '0';
      meter.classList.remove('over');
      $('meterText').textContent = 'Chưa có giao dịch nào trong tháng này.';
    } else if (!t.income) {
      $('meterFill').style.width = '100%';
      meter.classList.add('over');
      $('meterText').innerHTML = 'Tháng này chưa ghi khoản thu nào, mới có khoản chi.';
    } else {
      const ratio = t.expense / t.income;
      $('meterFill').style.width = Math.min(100, ratio * 100) + '%';
      meter.classList.toggle('over', ratio > 1);
      $('meterText').innerHTML =
        ratio > 1
          ? `Đã chi <b>vượt ${Math.round((ratio - 1) * 100)}%</b> so với số đã thu trong tháng.`
          : `Đã chi <b>${Math.round(ratio * 100)}%</b> số tiền thu được trong tháng.`;
    }

    // Chi theo danh mục
    $('catsMonth').textContent = FG.month.label(month);
    const cats = FG.calc.byCategory(cur, 'expense');
    $('catBars').innerHTML = cats.length
      ? cats
          .slice(0, 6)
          .map(
            (c) => `<li class="cat-bar" style="--c:${c.cat.color}">
              <span class="cat-ic">${FG.icon(c.cat.icon, 16)}</span>
              <span class="n">${c.cat.name}<span class="pct">${Math.round(c.share * 100)}%</span></span>
              <span class="v">${FG.fmt.money(c.amount)}</span>
              <span class="bar"><i style="width:${Math.max(2, c.share * 100)}%"></i></span>
            </li>`
          )
          .join('')
      : `<li class="empty">Chưa có khoản chi nào trong ${FG.month.label(month).toLowerCase()}.</li>`;
  }

  function renderChart() {
    const series = FG.calc.daily(user, txs, 30);
    const tot = series.reduce((a, d) => ({ i: a.i + d.income, e: a.e + d.expense }), { i: 0, e: 0 });
    $('flowNote').textContent = `Thu ${FG.fmt.money(tot.i)}, chi ${FG.fmt.money(tot.e)}`;
    chart.draw(series, mode);
  }

  function renderRecent() {
    const list = $('recentList');
    if (!txs.length) {
      list.innerHTML = `<li class="empty"><b>Sổ của bạn đang trống</b>Ghi khoản thu hoặc chi đầu tiên để bắt đầu theo dõi.<br><a class="btn btn-primary" href="record.html">${FG.icon('plus', 18)}Ghi khoản đầu tiên</a></li>`;
      return;
    }
    list.innerHTML = txs.slice(0, 6).map((t) => FG.txRow(t, { sub: 'date' })).join('');
  }

  $('recentList').addEventListener('click', (e) => {
    const li = e.target.closest('.tx');
    if (li) location.href = 'record.html?id=' + li.dataset.id;
  });

  $('prevMonth').addEventListener('click', () => {
    month = FG.month.shift(month, -1);
    renderMonth();
  });
  $('nextMonth').addEventListener('click', () => {
    if (month < FG.month.current()) {
      month = FG.month.shift(month, 1);
      renderMonth();
    }
  });
  document.querySelectorAll('.flow .seg button').forEach((b) =>
    b.addEventListener('click', () => {
      mode = b.dataset.mode;
      document.querySelectorAll('.flow .seg button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      renderChart();
    })
  );

  FG.tx.list().then((list) => {
    txs = list;
    renderBalance();
    renderMonth();
    renderChart();
    renderRecent();
  });
})(window.FG);
