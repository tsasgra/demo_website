// Trang Đăng nhập / Đăng ký. Hàm FG.auth (đăng nhập, đăng ký, đăng xuất, lưu token) nằm trong store.js.
(function (FG) {
  if (FG.auth.currentUser()) {
    location.replace('index.html');
    return;
  }

  document.querySelector('.auth-side .brand-mark').innerHTML = FG.icon('shield', 18);

  const tabs = {
    login: document.getElementById('tab-login'),
    register: document.getElementById('tab-register'),
  };
  const forms = {
    login: document.getElementById('loginForm'),
    register: document.getElementById('registerForm'),
  };

  function show(which) {
    Object.keys(tabs).forEach((k) => {
      const on = k === which;
      tabs[k].setAttribute('aria-selected', on);
      tabs[k].setAttribute('aria-pressed', on);
      forms[k].hidden = !on;
    });
    document.title = (which === 'login' ? 'Đăng nhập' : 'Tạo tài khoản') + ' · FinGuard';
    forms[which].querySelector('input').focus();
  }
  tabs.login.addEventListener('click', () => show('login'));
  tabs.register.addEventListener('click', () => show('register'));
  if (location.hash === '#register') show('register');

  // Định dạng ô tiền 1.000.000 khi gõ
  const digits = (s) => String(s || '').replace(/\D/g, '');
  document.querySelectorAll('input.money').forEach((inp) => {
    inp.addEventListener('input', () => {
      const d = digits(inp.value).slice(0, 12);
      inp.value = d ? FG.fmt.num(Number(d)) : '';
    });
  });

  function setError(form, msg, field) {
    const p = form.querySelector('.field-error');
    form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
    if (!msg) {
      p.hidden = true;
      return;
    }
    p.textContent = msg;
    p.hidden = false;
    if (field) {
      const inp = form.elements[field];
      inp.setAttribute('aria-invalid', 'true');
      inp.focus();
    }
  }
  const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

  async function busy(btn, fn) {
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Đang xử lý…';
    try {
      await fn();
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  }

  forms.login.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = forms.login;
    const email = f.elements.email.value;
    const password = f.elements.password.value;
    if (!validEmail(email)) return setError(f, 'Nhập email đúng dạng, ví dụ ban@email.com.', 'email');
    if (!password) return setError(f, 'Nhập mật khẩu để đăng nhập.', 'password');
    setError(f, '');
    busy(f.querySelector('[type=submit]'), async () => {
      try {
        await FG.auth.login({ email, password });
        location.replace('index.html');
      } catch (err) {
        setError(f, err.message, 'password');
      }
    });
  });

  forms.register.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = forms.register;
    const name = f.elements.name.value.trim();
    const email = f.elements.email.value;
    const password = f.elements.password.value;
    if (name.length < 2) return setError(f, 'Nhập họ tên để FinGuard biết cách gọi bạn.', 'name');
    if (!validEmail(email)) return setError(f, 'Nhập email đúng dạng, ví dụ ban@email.com.', 'email');
    if (password.length < 6) return setError(f, 'Mật khẩu cần ít nhất 6 ký tự.', 'password');
    setError(f, '');
    const opening = {
      cash: Number(digits(f.elements.cash.value)) || 0,
      bank: Number(digits(f.elements.bank.value)) || 0,
      ewallet: Number(digits(f.elements.ewallet.value)) || 0,
    };
    busy(f.querySelector('[type=submit]'), async () => {
      try {
        await FG.auth.register({ name, email, password, opening });
        location.replace('index.html');
      } catch (err) {
        setError(f, err.message, 'email');
      }
    });
  });

  const demoBtn = document.getElementById('demoBtn');
  demoBtn.addEventListener('click', () =>
    busy(demoBtn, async () => {
      await FG.auth.loginDemo();
      location.replace('index.html');
    })
  );
})(window.FG);
