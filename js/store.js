// Lớp dữ liệu: tài khoản người dùng + giao dịch thu chi.
// Mọi hàm đều trả về Promise để sau này đổi sang Backend thật mà không phải sửa các trang.
window.FG = window.FG || {};
(function (FG) {
  const K = {
    users: 'fg_users',
    session: 'fg_session',
    tx: (uid) => 'fg_tx_' + uid,
  };
  const read = (k, d) => {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      return v == null ? d : v;
    } catch (e) {
      return d;
    }
  };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const mock = () => FG.config.USE_MOCK;

  async function hash(text) {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return 'plain:' + text;
  }

  const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, opening: u.opening || {} });

  // ---------- Tài khoản ----------
  const DEMO_EMAIL = 'demo@finguard.vn';

  FG.auth = {
    currentUser() {
      const s = read(K.session, null);
      return s && s.user ? s.user : null;
    },

    async register({ name, email, password, opening }) {
      email = email.trim().toLowerCase();
      if (!mock()) {
        const data = await FG.api.post('/auth/register', { name, email, password, opening });
        write(K.session, { token: data.token, user: data.user });
        return data.user;
      }
      const users = read(K.users, []);
      if (users.some((u) => u.email === email)) {
        throw new Error('Email này đã có tài khoản. Hãy đăng nhập.');
      }
      const user = {
        id: newId(),
        name: name.trim(),
        email,
        passHash: await hash(password),
        opening: opening || {},
        createdAt: new Date().toISOString(),
      };
      users.push(user);
      write(K.users, users);
      write(K.session, { token: 'mock-' + newId(), user: publicUser(user) });
      return publicUser(user);
    },

    async login({ email, password }) {
      email = email.trim().toLowerCase();
      if (!mock()) {
        const data = await FG.api.post('/auth/login', { email, password });
        write(K.session, { token: data.token, user: data.user });
        return data.user;
      }
      const users = read(K.users, []);
      const user = users.find((u) => u.email === email);
      if (!user || user.passHash !== (await hash(password))) {
        throw new Error('Email hoặc mật khẩu chưa đúng.');
      }
      write(K.session, { token: 'mock-' + newId(), user: publicUser(user) });
      return publicUser(user);
    },

    async loginDemo() {
      if (!mock()) {
        const data = await FG.api.post('/auth/demo');
        write(K.session, { token: data.token, user: data.user });
        return data.user;
      }
      const users = read(K.users, []);
      let user = users.find((u) => u.email === DEMO_EMAIL);
      if (!user) {
        user = {
          id: 'demo',
          name: 'Nguyễn Văn An',
          email: DEMO_EMAIL,
          passHash: await hash('demo1234'),
          opening: { cash: 3500000, bank: 2500000, ewallet: 4000000 },
          createdAt: new Date().toISOString(),
        };
        users.push(user);
        write(K.users, users);
      }
      if (!localStorage.getItem(K.tx(user.id))) write(K.tx(user.id), FG.seed.demoTransactions());
      write(K.session, { token: 'mock-demo', user: publicUser(user) });
      return publicUser(user);
    },

    logout() {
      localStorage.removeItem(K.session);
      location.replace('auth.html');
    },
  };

  // ---------- Giao dịch ----------
  const sortTx = (a, b) => (a.date === b.date ? (b.createdAt || '').localeCompare(a.createdAt || '') : b.date.localeCompare(a.date));
  const myKey = () => {
    const u = FG.auth.currentUser();
    if (!u) throw new Error('Bạn chưa đăng nhập.');
    return K.tx(u.id);
  };
  const clean = (t) => ({
    type: t.type === 'income' ? 'income' : 'expense',
    amount: Math.round(Number(t.amount) || 0),
    category: t.category,
    account: t.account || 'cash',
    date: t.date,
    note: (t.note || '').trim().slice(0, 80),
  });

  FG.tx = {
    async list() {
      if (!mock()) return (await FG.api.get('/transactions')).sort(sortTx);
      return read(myKey(), []).sort(sortTx);
    },
    async get(id) {
      if (!mock()) return FG.api.get('/transactions/' + id);
      return read(myKey(), []).find((t) => t.id === id) || null;
    },
    async add(data) {
      if (!mock()) return FG.api.post('/transactions', clean(data));
      const all = read(myKey(), []);
      const t = { id: newId(), ...clean(data), createdAt: new Date().toISOString() };
      all.push(t);
      write(myKey(), all);
      return t;
    },
    async update(id, data) {
      if (!mock()) return FG.api.put('/transactions/' + id, clean(data));
      const all = read(myKey(), []);
      const i = all.findIndex((t) => t.id === id);
      if (i < 0) throw new Error('Không tìm thấy giao dịch này. Có thể nó đã bị xóa.');
      all[i] = { ...all[i], ...clean(data) };
      write(myKey(), all);
      return all[i];
    },
    async remove(id) {
      if (!mock()) return FG.api.del('/transactions/' + id);
      const all = read(myKey(), []);
      const t = all.find((x) => x.id === id);
      write(myKey(), all.filter((x) => x.id !== id));
      return t;
    },
    // Dùng cho nút "Hoàn tác" sau khi xóa
    async restore(t) {
      if (!mock()) return FG.api.post('/transactions', clean(t));
      const all = read(myKey(), []);
      all.push(t);
      write(myKey(), all);
      return t;
    },
  };

  // ---------- Tính toán ----------
  FG.calc = {
    balances(user, txs) {
      const o = (user && user.opening) || {};
      const acc = { cash: o.cash || 0, bank: o.bank || 0, ewallet: o.ewallet || 0 };
      txs.forEach((t) => {
        acc[t.account] = (acc[t.account] || 0) + (t.type === 'income' ? t.amount : -t.amount);
      });
      return { ...acc, total: Object.values(acc).reduce((a, b) => a + b, 0) };
    },
    totals(txs) {
      let income = 0;
      let expense = 0;
      txs.forEach((t) => (t.type === 'income' ? (income += t.amount) : (expense += t.amount)));
      return { income, expense, net: income - expense, count: txs.length };
    },
    inMonth: (txs, ym) => txs.filter((t) => t.date.startsWith(ym)),
    byCategory(txs, type) {
      const map = {};
      let sum = 0;
      txs.filter((t) => t.type === type).forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
        sum += t.amount;
      });
      return Object.entries(map)
        .map(([id, amount]) => ({ cat: FG.cat(id), amount, share: sum ? amount / sum : 0 }))
        .sort((a, b) => b.amount - a.amount);
    },
    // Chuỗi theo ngày cho biểu đồ: số dư cuối ngày, tổng thu, tổng chi
    daily(user, txs, days) {
      const end = FG.date.today();
      const start = FG.date.addDays(end, -(days - 1));
      const o = (user && user.opening) || {};
      let bal = (o.cash || 0) + (o.bank || 0) + (o.ewallet || 0);
      const byDay = {};
      txs.forEach((t) => {
        const v = t.type === 'income' ? t.amount : -t.amount;
        if (t.date < start) bal += v;
        else (byDay[t.date] = byDay[t.date] || []).push(t);
      });
      const out = [];
      for (let i = 0; i < days; i++) {
        const d = FG.date.addDays(start, i);
        let inc = 0;
        let exp = 0;
        (byDay[d] || []).forEach((t) => (t.type === 'income' ? (inc += t.amount) : (exp += t.amount)));
        bal += inc - exp;
        out.push({ date: d, income: inc, expense: exp, balance: bal });
      }
      return out;
    },
  };

  // ---------- Dữ liệu demo ----------
  FG.seed = {
    demoTransactions() {
      let s = 20261202;
      const rnd = () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const between = (a, b) => Math.round((a + rnd() * (b - a)) / 1000) * 1000;
      const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
      const out = [];
      const add = (date, type, category, account, amount, note) =>
        out.push({ id: newId() + out.length, type, category, account, amount, date, note, createdAt: date + 'T' + String(8 + (out.length % 12)).padStart(2, '0') + ':00:00' });

      const today = FG.date.today();
      for (let i = 89; i >= 0; i--) {
        const d = FG.date.addDays(today, -i);
        const dt = FG.date.parse(d);
        const day = dt.getDate();
        const dow = dt.getDay();
        const m = dt.getMonth() + 1;

        if (day === 1) add(d, 'expense', 'housing', 'bank', 4500000, 'Tiền nhà tháng ' + m);
        if (day === 5) add(d, 'income', 'salary', 'bank', 18000000, 'Lương tháng ' + (m === 1 ? 12 : m - 1));
        if (day === 10) add(d, 'expense', 'bills', 'bank', between(380000, 540000), 'Tiền điện');
        if (day === 12) add(d, 'expense', 'bills', 'bank', 220000, 'Internet');
        if (day === 15) add(d, 'expense', 'education', 'bank', 650000, 'Học phí tiếng Anh');
        if (day === 20 && rnd() < 0.7) add(d, 'income', 'freelance', 'bank', between(2000000, 4500000), pick(['Thiết kế logo', 'Dự án landing page', 'Chụp ảnh sản phẩm']));
        if (day === 25) add(d, 'income', 'interest', 'bank', between(45000, 62000), 'Lãi tiết kiệm');

        if (rnd() < 0.85) add(d, 'expense', 'food', 'cash', between(20000, 45000), pick(['Bánh mì', 'Phở bò', 'Xôi', 'Bún chả']));
        add(d, 'expense', 'food', 'bank', between(35000, 75000), pick(['Cơm trưa', 'Cơm văn phòng', 'Bún bò', '']));
        if (rnd() < 0.45) add(d, 'expense', 'food', 'ewallet', between(29000, 65000), pick(['Cà phê', 'Trà sữa', 'Cà phê với bạn']));
        if (dow === 1 || dow === 4) add(d, 'expense', 'transport', 'bank', between(65000, 90000), 'Đổ xăng');
        if (rnd() < 0.12) add(d, 'expense', 'transport', 'ewallet', between(35000, 120000), 'Xe ôm công nghệ');
        if (rnd() < 0.11) add(d, 'expense', 'shopping', 'bank', between(150000, 900000), pick(['Đồ dùng nhà', 'Quần áo', 'Mua online', 'Giày']));
        if ((dow === 0 || dow === 6) && rnd() < 0.55) add(d, 'expense', 'entertainment', 'bank', between(120000, 420000), pick(['Xem phim', 'Đi chơi cuối tuần', 'Ăn tối với bạn']));
        if (rnd() < 0.04) add(d, 'expense', 'health', 'cash', between(80000, 320000), 'Thuốc');
        if (rnd() < 0.02) add(d, 'income', 'gift', 'cash', between(200000, 1000000), 'Mẹ cho');
      }
      return out;
    },
  };
})(window.FG);
