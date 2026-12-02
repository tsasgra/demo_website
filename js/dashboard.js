// Trang Tổng quan: tờ tiền số dư, thống kê tháng, biểu đồ số dư 30 ngày, giao dịch gần đây, ngăn nhập nhanh
(function (FG) {
  const user = FG.requireAuth();
  if (!user) return;
  FG.mountShell('dashboard', user, { quickAdd: true });

  const $ = (id) => document.getElementById(id);
  const num = FG.fmt.num;
  const signed = (v) => (v < 0 ? '−' : '') + num(Math.abs(v));
  const monthName = (ym) => {
    const [y, m] = ym.split('-').map(Number);
    return 'Tháng ' + m + (y !== new Date().getFullYear() ? '/' + y : '');
  };

  const hour = new Date().getHours();
  const hello = hour < 11 ? 'Chào buổi sáng' : hour < 13 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  $('greeting').textContent = hello + ', ' + FG.firstName(user.name);
  $('today').textContent = FG.date.long(FG.date.today()) + ' năm ' + new Date().getFullYear();
  $('prevMonth').innerHTML = FG.icon('chevL', 18);
  $('nextMonth').innerHTML = FG.icon('chevR', 18);

  let txs = [];
  let month = FG.month.current();
  const chart = FG.charts.mount($('chart'), $('tip'));

  // ---------- Tờ tiền ----------
  function drawNote() {
    const svg = $('noteArt');
    const mobile = svg.clientWidth < 600;
    FG.guilloche(svg, {
      cx: (w) => (mobile ? w - 40 : w - 210),
      cy: (w, h) => (mobile ? 70 : h * 0.42),
      waveY: (w, h) => (mobile ? h * 0.42 : h * 0.62),
      scale: mobile ? 0.62 : 1,
    });
  }

  let shownBal = 0;
  function countTo(el, from, to, ms) {
    if (FG.reduceMotion || from === to) {
      el.textContent = signed(to);
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = signed(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function renderBalance() {
    const b = FG.calc.balances(user, txs);
    countTo($('balTotal'), shownBal, b.total, shownBal ? 600 : 1100);
    shownBal = b.total;
    $('balance').classList.toggle('is-negative', b.total < 0);
    $('accounts').innerHTML = FG.ACCOUNTS.map(
      (a) => `<div class="acc"><span class="acc-name">${FG.icon(a.icon, 15)}${a.name}</span><span class="acc-val num${b[a.id] < 0 ? ' is-negative' : ''}">${signed(b[a.id])}<small>đ</small></span></div>`
    ).join('');

    // Dòng phụ: tháng trước dư / hụt bao nhiêu
    const prev = FG.month.shift(FG.month.current(), -1);
    const p = FG.calc.totals(FG.calc.inMonth(txs, prev));
    const sub = $('noteSub');
    sub.hidden = !p.count;
    if (p.count)
      sub.innerHTML =
        p.net >= 0
          ? `${monthName(prev)} bạn dư <strong class="num">${num(p.net)} đ</strong> sau khi trừ mọi khoản chi`
          : `${monthName(prev)} bạn chi nhiều hơn thu <strong class="num">${num(-p.net)} đ</strong>`;
  }

  // ---------- Tháng ----------
  function renderMonth() {
    const cur = FG.calc.inMonth(txs, month);
    const t = FG.calc.totals(cur);
    $('monthTitle').textContent = month === FG.month.current() ? monthName(month) + ' (tháng này)' : monthName(month);
    $('nextMonth').disabled = month >= FG.month.current();
    const pct = t.income ? Math.round((t.expense / t.income) * 100) : null;
    $('stats').innerHTML = `
      <div class="stat"><dt>Đã thu</dt><dd class="num is-income">${t.income ? '+' : ''}${num(t.income)}<small>đ</small>${t.income ? '' : '<span class="hint">Chưa ghi khoản thu nào</span>'}</dd></div>
      <div class="stat"><dt>Đã chi</dt><dd class="num">${t.expense ? '−' : ''}${num(t.expense)}<small>đ</small>${pct !== null ? `<span class="hint">${pct}% số đã thu</span>` : ''}</dd></div>
      <div class="stat"><dt>Còn lại</dt><dd class="num${t.net < 0 ? ' is-negative' : ''}">${signed(t.net)}<small>đ</small>${t.net < 0 ? '<span class="hint">Đang chi nhiều hơn số đã thu</span>' : ''}</dd></div>`;

    const cats = FG.calc.byCategory(cur, 'expense');
    $('spendTotal').textContent = t.expense ? num(t.expense) + ' đ' : '';
    $('stack').hidden = !cats.length;
    $('stack').innerHTML = cats.map((c) => `<span style="flex-grow:${c.amount};background:${c.cat.color}" title="${c.cat.name}"></span>`).join('');
    $('stack').setAttribute('aria-label', cats.map((c) => `${c.cat.name} ${Math.round(c.share * 100)}%`).join(', '));
    $('legend').innerHTML = cats.length
      ? cats
          .map((c) => {
            const p = c.share * 100;
            return `<li><i style="background:${c.cat.color}"></i><span class="nm">${c.cat.name}</span><span class="amt num">${num(c.amount)} đ</span><span class="pct num">${p < 1 ? '<1' : Math.round(p)}%</span></li>`;
          })
          .join('')
      : `<li class="empty">Chưa có khoản chi nào trong ${monthName(month).toLowerCase()}.</li>`;
  }

  // ---------- Biểu đồ ----------
  function renderChart() {
    const series = FG.calc.daily(user, txs, 30);
    const tot = series.reduce((a, d) => ({ i: a.i + d.income, e: a.e + d.expense }), { i: 0, e: 0 });
    $('flowNote').textContent = `Thu +${num(tot.i)} đ, chi −${num(tot.e)} đ trong 30 ngày`;
    chart.draw(series);
  }

  // ---------- Giao dịch gần đây ----------
  function renderRecent(newId) {
    const box = $('recent');
    if (!txs.length) {
      box.innerHTML = `<div class="empty"><strong>Sổ của bạn đang trống</strong>Ghi khoản thu hoặc chi đầu tiên để bắt đầu theo dõi.<br><button class="btn btn-primary" type="button" data-open-add>${FG.icon('plus', 18)}Ghi khoản đầu tiên</button></div>`;
      box.querySelector('[data-open-add]').addEventListener('click', openSheet);
      return;
    }
    const groups = {};
    txs.slice(0, 12).forEach((t) => (groups[t.date] = groups[t.date] || []).push(t));
    box.innerHTML = Object.keys(groups)
      .slice(0, 4)
      .map((d) => {
        const out = groups[d].reduce((a, t) => a + (t.type === 'expense' ? t.amount : 0), 0);
        const lab = FG.date.label(d);
        const head = lab.includes(',') ? `<strong>${lab.split(',')[0]}</strong>,${lab.split(',').slice(1).join(',')}` : `<strong>${lab}</strong>, ${FG.date.short(d)}`;
        return `<div class="recent-day"><div class="recent-day-h"><span>${head}</span><span class="num">${out ? 'chi ' + num(out) + ' đ' : ''}</span></div>
          <ul class="rows">${groups[d].map((t) => FG.txRow(t, { link: true, isNew: t.id === newId })).join('')}</ul></div>`;
      })
      .join('');
  }
  $('recent').addEventListener('click', (e) => {
    const row = e.target.closest('.row');
    if (row) location.href = 'record.html?id=' + encodeURIComponent(row.dataset.id);
  });

  // ---------- Điều hướng tháng ----------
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

  // ---------- Ngăn nhập nhanh ----------
  const LAST_KEY = 'fg_last_choice';
  const sheet = $('sheet');
  const form = $('addForm');
  const amt = $('amt');
  let lastFocus = null;
  $('sheetClose').innerHTML = FG.icon('x', 18);
  $('pad').querySelector('[data-k=del]').innerHTML = FG.icon('backspace', 22);
  $('sheetAccs').innerHTML = FG.ACCOUNTS.map(
    (a) => `<label class="chip"><input type="radio" name="acc" value="${a.id}"><span>${a.name}</span></label>`
  ).join('');

  const last = () => {
    try {
      return JSON.parse(localStorage.getItem(LAST_KEY)) || {};
    } catch (e) {
      return {};
    }
  };
  const curType = () => form.elements.type.value;
  const digits = () => amt.value.replace(/\D/g, '');

  function renderChips() {
    const type = curType();
    const pref = (last().category || {})[type];
    const cats = FG.CATEGORIES[type];
    const sel = cats.some((c) => c.id === pref) ? pref : cats[0].id;
    $('sheetCats').innerHTML = cats
      .map((c) => `<label class="chip"><input type="radio" name="cat" value="${c.id}"${c.id === sel ? ' checked' : ''}><span><span style="color:${c.color};display:flex">${FG.icon(c.icon, 15)}</span>${c.name}</span></label>`)
      .join('');
    sheet.dataset.type = type;
    $('sheetAccLegend').textContent = type === 'expense' ? 'Trả từ tài khoản' : 'Nhận vào tài khoản';
    $('sheetSave').textContent = type === 'expense' ? 'Lưu khoản chi' : 'Lưu khoản thu';
  }
  function setAmt(raw) {
    raw = String(raw).replace(/^0+/, '').slice(0, 12);
    amt.value = raw ? num(Number(raw)) : '';
    $('sheetSave').disabled = !raw;
    $('amtErr').textContent = '';
  }
  function openSheet() {
    lastFocus = document.activeElement;
    form.reset();
    const l = last();
    if (l.type === 'income') form.elements.type.value = 'income';
    const acc = form.querySelector(`input[name=acc][value="${l.account || 'cash'}"]`) || form.querySelector('input[name=acc]');
    acc.checked = true;
    const t = FG.date.today();
    $('sheetDay').innerHTML = [0, -1, -2]
      .map((n) => FG.date.addDays(t, n))
      .map((d) => `<option value="${d}">${FG.date.label(d)}</option>`)
      .join('');
    setAmt('');
    renderChips();
    sheet.showModal();
    if (matchMedia('(min-width: 761px)').matches) amt.focus();
    else $('sheetClose').focus();
  }
  const closeSheet = () => sheet.close();

  amt.addEventListener('input', () => setAmt(digits()));
  $('pad').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    setAmt(b.dataset.k === 'del' ? digits().slice(0, -1) : digits() + b.textContent.trim());
  });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'type') renderChips();
  });
  sheet.addEventListener('close', () => lastFocus && lastFocus.focus && lastFocus.focus());
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) closeSheet();
  });
  $('sheetClose').addEventListener('click', closeSheet);
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-add]') && !e.target.closest('#recent')) openSheet();
  });
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement.tagName;
    if (sheet.open) {
      if (/^[0-9]$/.test(e.key) && tag !== 'INPUT') {
        setAmt(digits() + e.key);
        e.preventDefault();
      }
      if (e.key === 'Backspace' && tag !== 'INPUT') {
        setAmt(digits().slice(0, -1));
        e.preventDefault();
      }
      return;
    }
    if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(tag) && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      openSheet();
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = Number(digits());
    if (!v) {
      $('amtErr').textContent = 'Nhập số tiền lớn hơn 0 đ';
      amt.focus();
      return;
    }
    const type = curType();
    const data = {
      type,
      amount: v,
      category: form.elements.cat.value,
      account: form.elements.acc.value,
      date: $('sheetDay').value,
      note: $('sheetNote').value.trim(),
    };
    $('sheetSave').disabled = true;
    try {
      const t = await FG.tx.add(data);
      const l = last();
      localStorage.setItem(
        LAST_KEY,
        JSON.stringify({ type, category: Object.assign({ expense: 'food', income: 'salary' }, l.category, { [type]: data.category }), account: data.account })
      );
      closeSheet();
      month = FG.month.current();
      await reload(t.id);
      FG.toast(`Đã lưu ${type === 'expense' ? 'khoản chi' : 'khoản thu'} ${num(v)} đ`, {
        label: 'Hoàn tác',
        fn: async () => {
          await FG.tx.remove(t.id);
          await reload();
          FG.toast('Đã bỏ giao dịch vừa ghi');
        },
      });
    } catch (err) {
      $('amtErr').textContent = err.message;
      $('sheetSave').disabled = false;
    }
  });

  // ---------- Khởi động ----------
  async function reload(newId) {
    txs = await FG.tx.list();
    renderBalance();
    renderMonth();
    renderChart();
    renderRecent(newId);
  }
  FG.onLayout(drawNote);
  reload();
})(window.FG);
