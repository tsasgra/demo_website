// Trang Ghi thu chi (thêm mới, hoặc sửa khi có ?id=)
(function (FG) {
  const user = FG.requireAuth();
  if (!user) return;
  FG.mountShell('record', user);

  const $ = (id) => document.getElementById(id);
  const num = FG.fmt.num;
  const form = $('entryForm');
  const amountInput = $('amount');
  const editId = new URLSearchParams(location.search).get('id');
  const QUICK = {
    expense: [20000, 50000, 100000, 200000, 500000, 1000000],
    income: [500000, 1000000, 2000000, 5000000, 10000000],
  };
  const LAST_KEY = 'fg_last_choice';

  const state = {
    type: 'expense',
    category: { expense: 'food', income: 'salary' },
    account: 'cash',
  };
  try {
    const l = JSON.parse(localStorage.getItem(LAST_KEY)) || {};
    if (l.type === 'income' || l.type === 'expense') state.type = l.type;
    if (l.category) Object.assign(state.category, l.category);
    if (FG.ACCOUNTS.some((a) => a.id === l.account)) state.account = l.account;
  } catch (e) {}

  let txs = [];
  let editing = null;
  const digits = (s) => String(s || '').replace(/\D/g, '');
  const amountValue = () => Number(digits(amountInput.value)) || 0;

  // ----- Tài khoản (kèm số dư hiện tại) -----
  function renderAccounts() {
    const b = FG.calc.balances(user, txs);
    $('accRow').innerHTML = FG.ACCOUNTS.map(
      (a) => `<label class="tile"><input type="radio" name="account" value="${a.id}"${a.id === state.account ? ' checked' : ''}>
        <span><span class="a-name">${FG.icon(a.icon, 16)}${a.name}</span><span class="a-bal num${b[a.id] < 0 ? ' is-negative' : ''}">Còn ${b[a.id] < 0 ? '−' : ''}${num(Math.abs(b[a.id]))} đ</span></span></label>`
    ).join('');
  }

  // ----- Danh mục -----
  function renderCategories() {
    const cats = FG.CATEGORIES[state.type];
    if (!cats.some((c) => c.id === state.category[state.type])) state.category[state.type] = cats[0].id;
    $('catGrid').innerHTML = cats
      .map(
        (c) => `<label class="tile"><input type="radio" name="category" value="${c.id}"${c.id === state.category[state.type] ? ' checked' : ''}>
          <span><i style="background:color-mix(in srgb,${c.color} 16%,transparent);color:${c.color}">${FG.icon(c.icon, 17)}</i>${c.name}</span></label>`
      )
      .join('');
  }

  function renderQuick() {
    $('quick').innerHTML = QUICK[state.type].map((v) => `<button type="button" class="num" data-v="${v}">${num(v)}</button>`).join('');
  }

  function setType(type) {
    state.type = type;
    form.dataset.type = type;
    form.querySelectorAll('[role=radio]').forEach((b) => {
      const on = b.dataset.type === type;
      b.setAttribute('aria-checked', on);
      b.tabIndex = on ? 0 : -1;
    });
    const inc = type === 'income';
    $('amountSign').textContent = inc ? '+' : '−';
    $('amountLabel').textContent = inc ? 'Số tiền thu' : 'Số tiền chi';
    $('accLegend').textContent = inc ? 'Nhận vào' : 'Trả từ';
    $('saveBtn').textContent = editing ? 'Lưu thay đổi' : inc ? 'Lưu khoản thu' : 'Lưu khoản chi';
    renderCategories();
    renderQuick();
    showError('');
  }

  // ----- Số tiền: tự thu nhỏ cỡ chữ khi số dài -----
  const meas = document.createElement('canvas').getContext('2d');
  function fitAmount() {
    amountInput.style.fontSize = '';
    const cs = getComputedStyle(amountInput);
    const base = parseFloat(cs.fontSize);
    const row = amountInput.parentElement;
    const avail = row.clientWidth - $('amountSign').offsetWidth - row.querySelector('.e-cur').offsetWidth - 20;
    meas.font = `${cs.fontWeight} ${base}px ${cs.fontFamily}`;
    let w = meas.measureText(amountInput.value || amountInput.placeholder).width;
    if (avail > 0 && w > avail) {
      const size = Math.max(30, (base * avail) / w);
      amountInput.style.fontSize = size + 'px';
      w = (w * size) / base;
    }
    amountInput.style.width = Math.ceil(w + 6) + 'px';
  }
  function setAmount(n) {
    amountInput.value = n ? num(n) : '';
    fitAmount();
    showError('');
  }
  function showError(msg) {
    $('amountErr').textContent = msg;
    if (msg) amountInput.setAttribute('aria-invalid', 'true');
    else amountInput.removeAttribute('aria-invalid');
  }

  // ----- Ngày -----
  function renderDateLabel() {
    const d = $('date').value || FG.date.today();
    const dt = FG.date.parse(d);
    const dd = String(dt.getDate()).padStart(2, '0') + '/' + String(dt.getMonth() + 1).padStart(2, '0') + '/' + dt.getFullYear();
    const lab = FG.date.label(d);
    $('eDate').textContent = (lab.includes(',') ? lab.split(',')[0] : lab) + ', ' + dd;
  }

  // ----- Sự kiện -----
  form.querySelectorAll('[role=radio]').forEach((b) => b.addEventListener('click', () => setType(b.dataset.type)));
  form.querySelector('[role=radiogroup]').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const next = state.type === 'expense' ? 'income' : 'expense';
    setType(next);
    form.querySelector(`[role=radio][data-type=${next}]`).focus();
  });
  amountInput.addEventListener('input', () => {
    const d = digits(amountInput.value).replace(/^0+/, '').slice(0, 12);
    setAmount(Number(d));
  });
  $('quick').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    setAmount(Number(b.dataset.v));
    amountInput.focus();
  });
  $('catGrid').addEventListener('change', (e) => {
    state.category[state.type] = e.target.value;
    $('catGrid').querySelectorAll('.is-ai').forEach((t) => t.classList.remove('is-ai'));
    $('catField').classList.remove('need-pick');
  });

  // ----- Quét ảnh hóa đơn / biến động số dư bằng AI -----
  $('scanIc').innerHTML = FG.icon('scan', 22);
  let scanning = false;
  FG.dropzone(
    $('scanStrip'),
    async (file, err) => {
      $('scanErr').textContent = '';
      if (err) return ($('scanErr').textContent = err.message);
      if (scanning) return;
      scanning = true;
      const strip = $('scanStrip');
      strip.classList.add('is-busy');
      $('scanTitle').textContent = 'AI đang đọc ảnh…';
      $('scanIc').innerHTML = '<i class="spin" aria-hidden="true"></i>';
      try {
        const img = await FG.image.compress(file);
        const r = await FG.ai.extract('receipt', img.blob, { type: state.type });
        if (!r || !r.amount) throw new Error('Không thấy số tiền trong ảnh này. Thử ảnh rõ hơn hoặc nhập tay.');
        setAmount(r.amount);
        if (r.note) $('note').value = r.note.slice(0, 80);
        const ok = FG.CATEGORIES[state.type].some((c) => c.id === r.category);
        if (ok) {
          state.category[state.type] = r.category;
          renderCategories();
          const tile = $('catGrid').querySelector(`input[value="${r.category}"]`).closest('.tile');
          tile.classList.add('is-ai');
          FG.toast('AI đã điền sẵn. Kiểm tra lại rồi lưu.');
        } else {
          $('catField').classList.add('need-pick');
          FG.toast('AI đã điền số tiền. Chọn giúp danh mục phù hợp.');
          $('catGrid').querySelector('input').focus();
        }
      } catch (e) {
        $('scanErr').textContent = e.message;
      } finally {
        scanning = false;
        strip.classList.remove('is-busy');
        $('scanTitle').textContent = 'Quét ảnh hóa đơn hoặc biến động số dư';
        $('scanIc').innerHTML = FG.icon('scan', 22);
      }
    },
    { enabled: () => !document.querySelector('dialog[open]') }
  );
  $('accRow').addEventListener('change', (e) => (state.account = e.target.value));
  $('date').addEventListener('change', renderDateLabel);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      form.requestSubmit();
    }
    if (e.key === 'Escape' && editing && !document.querySelector('dialog[open]')) location.href = $('cancelBtn').href;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const amount = amountValue();
    if (!amount) {
      showError('Nhập số tiền lớn hơn 0 đ.');
      amountInput.focus();
      return;
    }
    const date = $('date').value || FG.date.today();
    const data = {
      type: state.type,
      amount,
      category: state.category[state.type],
      account: state.account,
      date,
      note: $('note').value.trim(),
    };
    const btn = $('saveBtn');
    btn.disabled = true;
    try {
      if (editing) {
        await FG.tx.update(editing.id, data);
        sessionStorage.setItem('fg_flash', 'Đã lưu thay đổi');
        location.href = 'transactions.html?month=' + date.slice(0, 7);
        return;
      }
      const t = await FG.tx.add(data);
      localStorage.setItem(LAST_KEY, JSON.stringify({ type: state.type, category: state.category, account: state.account }));
      // Giữ loại, danh mục, tài khoản, ngày để ghi tiếp khoản sau cho nhanh
      setAmount(0);
      $('note').value = '';
      amountInput.focus();
      const kind = state.type === 'income' ? 'khoản thu' : 'khoản chi';
      FG.toast(`Đã lưu ${kind} ${num(amount)} đ${date === FG.date.today() ? '' : ' vào ngày ' + FG.date.short(date)}`, {
        label: 'Hoàn tác',
        fn: async () => {
          await FG.tx.remove(t.id);
          await refresh();
          FG.toast('Đã bỏ giao dịch vừa ghi');
        },
      });
      await refresh(t.id);
    } catch (err) {
      showError(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  // ----- Đã ghi hôm nay -----
  function renderToday(flashId) {
    const today = FG.date.today();
    const list = txs.filter((t) => t.date === today);
    const tot = FG.calc.totals(list);
    $('todayIn').textContent = (tot.income ? '+' : '') + num(tot.income) + ' đ';
    $('todayOut').textContent = (tot.expense ? '−' : '') + num(tot.expense) + ' đ';
    $('todayList').innerHTML = list.length
      ? list.map((t) => FG.txRow(t, { actions: true, isNew: t.id === flashId, editing: editing && t.id === editing.id })).join('')
      : '<li class="empty"><strong>Hôm nay chưa ghi khoản nào</strong>Khoản bạn lưu ở phiếu bên cạnh sẽ hiện ở đây.</li>';
  }
  $('todayList').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (!del) return;
    const id = del.dataset.del;
    FG.deleteTx(id, () => {
      if (editing && editing.id === id) {
        sessionStorage.setItem('fg_flash', 'Đã xóa giao dịch');
        location.href = 'record.html';
        return;
      }
      refresh();
    });
  });

  async function refresh(flashId) {
    txs = await FG.tx.list();
    renderAccounts();
    renderToday(flashId);
  }

  // ----- Khởi tạo -----
  async function init() {
    $('date').value = FG.date.today();
    $('date').max = FG.date.addDays(FG.date.today(), 365);
    txs = await FG.tx.list();
    // record.html?type=income|expense (nút "Nạp / Nhận tiền", "Ghi khoản chi" ở Tổng quan)
    const qType = new URLSearchParams(location.search).get('type');
    if (!editId && (qType === 'income' || qType === 'expense')) state.type = qType;

    if (editId) {
      const t = txs.find((x) => String(x.id) === editId);
      if (!t) {
        history.replaceState(null, '', 'record.html');
        FG.toast('Không tìm thấy giao dịch này. Có thể nó đã bị xóa.');
      } else {
        editing = t;
        document.title = 'Sửa giao dịch · FinGuard';
        $('pageTitle').textContent = 'Sửa giao dịch';
        $('pageSub').textContent = `${t.note || FG.cat(t.category).name}, ${num(t.amount)} đ, ngày ${FG.date.short(t.date)}. Số dư sẽ được tính lại khi bạn lưu.`;
        $('deleteBtn').hidden = false;
        $('cancelBtn').hidden = false;
        $('cancelBtn').href = 'transactions.html?month=' + t.date.slice(0, 7);
        state.category[t.type] = t.category;
        state.account = t.account;
        state.type = t.type;
        $('date').value = t.date;
        $('note').value = t.note || '';
        $('deleteBtn').addEventListener('click', () =>
          FG.deleteTx(t.id, () => {
            sessionStorage.setItem('fg_flash', 'Đã xóa giao dịch');
            location.href = 'transactions.html?month=' + t.date.slice(0, 7);
          })
        );
      }
    }
    setType(state.type);
    renderAccounts();
    renderToday();
    renderDateLabel();
    if (editing) setAmount(editing.amount);
    else setAmount(0);

    const flash = sessionStorage.getItem('fg_flash');
    if (flash) {
      sessionStorage.removeItem('fg_flash');
      FG.toast(flash);
    }
    if (matchMedia('(min-width: 761px)').matches || editing) amountInput.focus();
  }

  FG.onLayout(() => {
    const svg = $('noteArt');
    const small = svg.clientWidth < 520;
    FG.guilloche(svg, {
      cx: (w) => (small ? w - 30 : w - 120),
      cy: (w, h) => (small ? 60 : h * 0.36),
      scale: innerWidth < 760 ? 0.55 : 0.8,
      waveY: (w, h) => h * 0.5,
      waves: 12,
    });
    fitAmount();
  });
  init();
})(window.FG);
