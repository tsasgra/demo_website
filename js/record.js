// Trang Ghi thu chi (thêm mới hoặc sửa khi có ?id=)
(function (FG) {
  const user = FG.requireAuth();
  if (!user) return;
  FG.mountShell('record', user);

  const $ = (id) => document.getElementById(id);
  const form = $('entryForm');
  const amountInput = $('amount');
  const editId = new URLSearchParams(location.search).get('id');
  const QUICK = [20000, 50000, 100000, 200000, 500000, 1000000];
  const LAST_KEY = 'fg_last_choice';

  const state = {
    type: 'expense',
    category: { expense: 'food', income: 'salary' },
    account: 'cash',
  };
  try {
    Object.assign(state, JSON.parse(localStorage.getItem(LAST_KEY)) || {});
  } catch (e) {}

  const digits = (s) => String(s || '').replace(/\D/g, '');
  const amountValue = () => Number(digits(amountInput.value)) || 0;

  // ----- Vẽ các lựa chọn -----
  $('quick').innerHTML = QUICK.map((v) => `<button type="button" data-v="${v}">${FG.fmt.num(v)}</button>`).join('');
  $('accRow').innerHTML = FG.ACCOUNTS.map(
    (a) => `<label class="choice"><input type="radio" name="account" value="${a.id}"><span class="box">${FG.icon(a.icon, 18)}${a.name}</span></label>`
  ).join('');

  function renderCategories() {
    const cats = FG.CATEGORIES[state.type];
    if (!cats.some((c) => c.id === state.category[state.type])) state.category[state.type] = cats[0].id;
    $('catGrid').innerHTML = cats
      .map(
        (c) => `<label class="choice"><input type="radio" name="category" value="${c.id}"${c.id === state.category[state.type] ? ' checked' : ''}>
          <span class="box"><span class="cat-ic" style="--c:${c.color}">${FG.icon(c.icon, 18)}</span>${c.name}</span></label>`
      )
      .join('');
  }

  function setType(type) {
    state.type = type;
    form.dataset.type = type;
    form.querySelectorAll('[role=radio]').forEach((b) => b.setAttribute('aria-checked', b.dataset.type === type));
    const inc = type === 'income';
    $('amountSign').textContent = inc ? '+' : '−';
    $('amountLabel').textContent = inc ? 'Số tiền thu' : 'Số tiền chi';
    $('accLegend').textContent = inc ? 'Nhận vào' : 'Trả từ';
    if (!editId) $('saveBtn').textContent = inc ? 'Lưu khoản thu' : 'Lưu khoản chi';
    renderCategories();
  }

  function setAccount(id) {
    state.account = id;
    const r = form.querySelector(`input[name=account][value="${id}"]`);
    if (r) r.checked = true;
  }

  function setAmount(n) {
    amountInput.value = n ? FG.fmt.num(n) : '';
    showError('');
  }

  function showError(msg) {
    $('amountErr').textContent = msg;
    $('amountErr').hidden = !msg;
    if (msg) amountInput.setAttribute('aria-invalid', 'true');
    else amountInput.removeAttribute('aria-invalid');
  }

  // ----- Sự kiện -----
  form.querySelectorAll('[role=radio]').forEach((b) => b.addEventListener('click', () => setType(b.dataset.type)));
  // Phím mũi tên trong nhóm Khoản chi / Khoản thu
  form.querySelector('[role=radiogroup]').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const next = state.type === 'expense' ? 'income' : 'expense';
    setType(next);
    form.querySelector(`[role=radio][data-type=${next}]`).focus();
  });

  amountInput.addEventListener('input', () => {
    const d = digits(amountInput.value).replace(/^0+/, '').slice(0, 12);
    amountInput.value = d ? FG.fmt.num(Number(d)) : '';
    showError('');
  });
  $('quick').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    setAmount(Number(b.dataset.v));
    amountInput.focus();
  });
  $('catGrid').addEventListener('change', (e) => (state.category[state.type] = e.target.value));
  $('accRow').addEventListener('change', (e) => (state.account = e.target.value));
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const amount = amountValue();
    if (!amount) {
      showError('Nhập số tiền lớn hơn 0.');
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
      note: $('note').value,
    };
    const btn = $('saveBtn');
    btn.disabled = true;
    try {
      if (editId) {
        await FG.tx.update(editId, data);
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
      FG.toast(`Đã lưu ${state.type === 'income' ? 'khoản thu' : 'khoản chi'} ${FG.fmt.money(amount)}`, {
        label: 'Hoàn tác',
        fn: async () => {
          await FG.tx.remove(t.id);
          renderToday();
          FG.toast('Đã bỏ giao dịch vừa ghi');
        },
      });
      renderToday(t.id);
    } catch (err) {
      FG.toast(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  // ----- Danh sách hôm nay -----
  async function renderToday(flashId) {
    const today = FG.date.today();
    const list = (await FG.tx.list()).filter((t) => t.date === today);
    const tot = FG.calc.totals(list);
    $('todayIn').textContent = '+' + FG.fmt.money(tot.income);
    $('todayOut').textContent = '−' + FG.fmt.money(tot.expense);
    $('todayList').innerHTML = list.length
      ? list.map((t) => FG.txRow(t, { actions: true })).join('')
      : '<li class="empty">Hôm nay chưa ghi khoản nào. Khoản bạn lưu sẽ hiện ở đây.</li>';
    if (flashId) {
      const li = $('todayList').querySelector(`[data-id="${flashId}"]`);
      if (li) li.classList.add('flash');
    }
  }
  $('todayList').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) FG.deleteTx(del.dataset.del, () => renderToday());
  });

  // ----- Khởi tạo -----
  async function init() {
    $('date').value = FG.date.today();
    $('date').max = FG.date.addDays(FG.date.today(), 365);

    if (editId) {
      const t = await FG.tx.get(editId);
      if (!t) {
        FG.toast('Không tìm thấy giao dịch này. Có thể nó đã bị xóa.');
        history.replaceState(null, '', 'record.html');
        location.reload();
        return;
      }
      document.title = 'Sửa giao dịch · FinGuard';
      $('pageTitle').textContent = 'Sửa giao dịch';
      $('pageSub').textContent = 'Thay đổi sẽ được tính lại vào số dư và thống kê.';
      $('saveBtn').textContent = 'Lưu thay đổi';
      $('deleteBtn').hidden = false;
      $('cancelBtn').hidden = false;
      $('cancelBtn').href = 'transactions.html?month=' + t.date.slice(0, 7);
      state.category[t.type] = t.category;
      setType(t.type);
      setAccount(t.account);
      setAmount(t.amount);
      $('date').value = t.date;
      $('note').value = t.note || '';
      $('deleteBtn').addEventListener('click', () =>
        FG.deleteTx(editId, () => {
          sessionStorage.setItem('fg_flash', 'Đã xóa giao dịch');
          location.href = 'transactions.html?month=' + t.date.slice(0, 7);
        })
      );
    } else {
      setType(state.type);
      setAccount(state.account);
    }
    renderToday();
    amountInput.focus();
  }
  init();
})(window.FG);
