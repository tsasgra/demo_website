// Trang Kết quả kiểm tra: dự báo 60 ngày nếu mua / nếu không mua, lý do, và 3 hướng xử lý
(function (FG) {
  const user = FG.requireAuth();
  if (!user) return;
  FG.mountShell('guard', user);

  const $ = (id) => document.getElementById(id);
  const num = FG.fmt.num;
  const money = (v) => (v < 0 ? '−' : '') + num(Math.abs(v)) + ' đ';
  const DAYS = 60;
  const VARIABLE = [
    { id: 'food', label: 'Ăn uống, trà sữa, cà phê' },
    { id: 'entertainment', label: 'Giải trí, đi chơi' },
    { id: 'shopping', label: 'Mua sắm lặt vặt' },
    { id: 'transport', label: 'Xe ôm công nghệ' },
  ];
  $('backLink').innerHTML = FG.icon('chevL', 16) + 'Kiểm tra món khác';
  $('emptyBtn').innerHTML = FG.icon('shield', 18) + 'Kiểm tra giỏ hàng';

  const chk = FG.check.get();
  if (!chk || !chk.item) {
    $('empty').hidden = false;
    return;
  }
  const it = chk.item;
  const extra = { item: it.name, platform: it.platform, amount: it.amount, count: it.count, firstDue: it.firstDue };
  let ctx = null;

  // Kế hoạch bù đắp: bớt bao nhiêu mỗi ngày, đến ngày nào, để số dư không xuống dưới mức tối thiểu
  function compensation(fc, buffer) {
    let perDay = 0;
    let until = null;
    fc.series.forEach((s, i) => {
      if (i === 0 || s.balance >= buffer) return;
      perDay = Math.max(perDay, (buffer - s.balance) / i);
      until = s.date;
    });
    if (!until) return null;
    perDay = Math.ceil(perDay / 1000) * 1000;
    // chia cho các nhóm chi linh hoạt theo mức chi 30 ngày qua (mỗi nhóm bớt tối đa một nửa)
    const from = FG.date.addDays(FG.date.today(), -30);
    const avg = VARIABLE.map((v) => ({
      ...v,
      daily: ctx.txs.filter((t) => t.type === 'expense' && t.category === v.id && t.date > from).reduce((a, t) => a + t.amount, 0) / 30,
    })).filter((v) => v.daily >= 1000);
    const pool = avg.reduce((a, v) => a + v.daily, 0);
    let left = perDay;
    const cuts = avg
      .sort((a, b) => b.daily - a.daily)
      .map((v) => {
        const c = Math.min(Math.ceil(((perDay * v.daily) / (pool || 1)) / 1000) * 1000, Math.floor(v.daily / 2 / 1000) * 1000, left);
        left -= c;
        return { id: v.id, label: v.label, now: Math.round(v.daily / 1000) * 1000, cut: c };
      })
      .filter((c) => c.cut > 0);
    if (left > 0 && cuts.length) cuts[0].cut += left;
    return { perDay, until, cuts, hard: pool && perDay > pool / 2 };
  }

  function render() {
    const { start, profile, debts, txs } = ctx;
    const buffer = profile.buffer || 0;
    const base = FG.cashflow.forecast({ start, profile, debts, days: DAYS, txs });
    const buy = FG.cashflow.forecast({ start, profile, debts, days: DAYS, txs, extra });
    const st = buy.status;
    const focus = st === 'danger' ? buy.firstNegative : st === 'warning' ? buy.firstBelow : buy.min;
    const S = FG.STATUS[st];
    const verdict = $('verdict');
    verdict.className = 'verdict ' + S.cls;

    // Kết luận
    $('vdTop').innerHTML = `${FG.statusPill(st)}<span>${FG.esc(it.name)}, ${FG.esc(it.platform)} ${it.count} × ${num(it.amount)} đ</span>`;
    const d = FG.date.short(focus.date);
    if (st === 'danger') {
      $('vdTitle').innerHTML = `Nếu chốt đơn này, ngày ${d} bạn sẽ bị âm`;
      $('vdNum').innerHTML = `−${num(-focus.balance)}<span>đ</span>`;
      $('vdSub').textContent = base.status === 'danger' ? `Kể cả không mua, ngày ${FG.date.short(base.firstNegative.date)} bạn đã có nguy cơ âm tiền. Món này làm tình hình nặng hơn.` : `Nếu không mua, ngày đó bạn vẫn còn ${money(base.series.find((s) => s.date === focus.date).balance)}.`;
    } else if (st === 'warning') {
      $('vdTitle').innerHTML = `Nếu chốt đơn này, ngày ${d} số dư chỉ còn`;
      $('vdNum').innerHTML = `${num(focus.balance)}<span>đ</span>`;
      $('vdSub').textContent = `Thấp hơn mức tối thiểu ${money(buffer)} bạn muốn giữ lại. Chưa âm tiền, nhưng không còn khoảng đệm cho việc bất ngờ.`;
    } else {
      $('vdTitle').innerHTML = `Mua được. Số dư thấp nhất 60 ngày tới vẫn còn`;
      $('vdNum').innerHTML = `${num(focus.balance)}<span>đ</span>`;
      $('vdSub').textContent = `Vào ngày ${d}, vẫn trên mức tối thiểu ${money(buffer)} bạn muốn giữ lại.`;
    }
    const causes = st === 'safe' ? [] : FG.cashflow.causes(buy, focus.date, 3);
    $('vdCauses').hidden = !causes.length;
    $('vdCauses').innerHTML = causes.length
      ? `<span class="vd-c-h">${FG.icon('calendar', 16)}Trùng lịch quanh ngày ${d}</span><ul>${causes
          .map((c) => `<li class="${c.kind === 'new' ? 'is-new' : ''}"><span>${FG.esc(c.label)}${c.index ? ` <small>kỳ ${c.index}/${c.total}</small>` : ''}${c.kind === 'new' ? ' <em>món đang xét</em>' : ''}</span><b class="num">−${num(-c.amount)}</b><small>${FG.date.short(c.date)}</small></li>`)
          .join('')}</ul>`
      : '';

    // Biểu đồ
    const cls = st === 'danger' ? 'is-danger' : st === 'warning' ? 'is-warn' : 'is-safe';
    $('legend').innerHTML = `<li class="${cls}"><i></i>Nếu mua</li><li class="is-base"><i></i>Nếu không mua</li>${buffer ? '<li class="is-buf"><i></i>Dưới mức tối thiểu</li>' : ''}`;
    $('chartSub').textContent = `Tính từ số dư khả dụng hôm nay ${money(start)}, cộng thu nhập ngày ${profile.payday} hàng tháng, trừ chi cố định, trả góp và khoảng ${num(buy.daily)} đ chi sinh hoạt mỗi ngày.`;
    $('chart').classList.remove('is-danger', 'is-warn', 'is-safe');
    $('chart').classList.add(cls);
    chart.draw({
      lines: [
        { series: buy.series, cls: 'fc-main', label: 'Nếu mua' },
        { series: base.series, cls: 'fc-base', label: 'Nếu không mua' },
      ],
      buffer,
      mark: st === 'safe' ? null : { date: focus.date, label: `${d}: ${focus.balance < 0 ? '−' : ''}${FG.fmt.short(Math.abs(focus.balance))}` },
    });

    // Thẻ món hàng + lịch trả
    const dues = FG.cashflow.dues({ ...extra, paid: 0 });
    $('itemCard').innerHTML = `
      ${chk.image ? `<img src="${chk.image}" alt="Ảnh giỏ hàng">` : `<span class="ic-ph">${FG.icon('cart', 26)}</span>`}
      <div class="ic-main">
        <b>${FG.esc(it.name)}</b>
        <span>${FG.esc(it.platform)}${it.merchant ? ', ' + FG.esc(it.merchant) : ''}. Giá ${num(it.total)} đ, trả ${it.count} kỳ.</span>
        <ol class="ic-dues">${dues.map((x) => `<li><span>Kỳ ${x.index}</span><b class="num">${num(x.amount)} đ</b><small>${FG.date.short(x.date)}</small></li>`).join('')}</ol>
      </div>
      <a class="link" href="guard.html" id="editItem">Sửa</a>`;
    $('editItem').addEventListener('click', (e) => {
      e.preventDefault();
      sessionStorage.setItem('fg_guard_edit', '1');
      location.href = 'guard.html';
    });

    // Các hướng xử lý
    const plan = compensation(buy, buffer);
    ctx.plan = plan;
    ctx.buy = buy;
    const jarDays = 30;
    const perDayJar = Math.ceil(it.total / jarDays / 1000) * 1000;
    const acts = [
      {
        id: 'wait',
        icon: 'clock',
        title: 'Trì hoãn mua 48 giờ',
        body: 'Đưa món này vào hàng chờ. Hết 48 giờ, nếu vẫn muốn, FinGuard kiểm tra lại với số dư lúc đó.',
        primary: st !== 'safe',
      },
      {
        id: 'jar',
        icon: 'jar',
        title: 'Lập hũ tích lũy, mua thẳng',
        body: `Để riêng <b class="num">${num(perDayJar)} đ</b> mỗi ngày, sau ${jarDays} ngày đủ <b class="num">${num(it.total)} đ</b> mua đứt, không lo lịch trả góp.`,
      },
      st === 'safe'
        ? { id: 'buy', icon: 'check', title: 'Mua và thêm vào lịch trả góp', body: `FinGuard nhắc bạn trước mỗi kỳ, kỳ đầu ngày ${FG.date.short(it.firstDue)}.`, primary: true }
        : { id: 'buy', icon: 'alert', title: 'Vẫn mua (bỏ qua cảnh báo)', body: plan ? `Kèm kế hoạch bù đắp: bớt <b class="num">${num(plan.perDay)} đ</b> chi sinh hoạt mỗi ngày đến ${FG.date.short(plan.until)}.` : 'Thêm vào lịch trả góp.', warn: true },
    ];
    $('acts').innerHTML = acts
      .map(
        (a) => `<button type="button" class="act${a.primary ? ' is-primary' : ''}${a.warn ? ' is-warn' : ''}" data-act="${a.id}">
          <span class="act-ic">${FG.icon(a.icon, 20)}</span><span class="act-t"><b>${a.title}</b><span>${a.body}</span></span>${FG.icon('chevR', 18)}</button>`
      )
      .join('');
    if (chk.cooldownId) $('acts').insertAdjacentHTML('afterbegin', `<p class="act-note">${FG.icon('clock', 15)}Món này vừa hết 48 giờ chờ. Quyết định của bạn sẽ được ghi lại.</p>`);
  }

  // ---------- Hành động ----------
  const done = (msg, href) => {
    FG.check.clear();
    sessionStorage.setItem('fg_flash', msg);
    location.href = href;
  };
  const markCool = (status) => (chk.cooldownId ? FG.cooldowns.setStatus(chk.cooldownId, status) : Promise.resolve());

  $('acts').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'wait') {
      b.disabled = true;
      if (chk.cooldownId) await FG.cooldowns.setStatus(chk.cooldownId, 'dropped');
      await FG.cooldowns.add(it);
      return done(`Đã đưa ${it.name} vào hàng chờ 48 giờ`, 'goals.html#cool');
    }
    if (act === 'jar') {
      b.disabled = true;
      await FG.goals.add({ name: it.name, target: it.total, days: 30, perDay: Math.ceil(it.total / 30 / 1000) * 1000, source: 'bnpl', link: { platform: it.platform } });
      await markCool('jar');
      return done(`Đã lập hũ "${it.name}". Mỗi ngày để riêng một ít, đủ tiền thì mua thẳng.`, 'goals.html#jars');
    }
    if (act === 'buy') {
      if (ctx.buy.status === 'safe' || !ctx.plan) return buy(null);
      openPlan();
    }
  });

  async function buy(plan) {
    await FG.debts.add({ platform: it.platform, item: it.name, amount: it.amount, count: it.count, firstDue: it.firstDue, paid: 0, source: 'bnpl-check' });
    if (plan) await FG.profile.setPlan({ perDay: plan.perDay, until: plan.until, item: it.name, cuts: plan.cuts });
    await markCool('bought');
    done(plan ? `Đã thêm ${it.name} vào lịch trả góp và bật kế hoạch bù đắp` : `Đã thêm ${it.name} vào lịch trả góp`, 'index.html');
  }

  function openPlan() {
    const p = ctx.plan;
    const box = $('plan');
    const after = FG.cashflow.forecast({ start: ctx.start, profile: { ...ctx.profile, plan: { perDay: p.perDay, until: p.until } }, debts: ctx.debts, days: DAYS, txs: ctx.txs, extra });
    box.hidden = false;
    box.innerHTML = `
      <h3 id="planTitle">Kế hoạch bù đắp dòng tiền</h3>
      <p>Để số dư không xuống dưới ${money(ctx.profile.buffer || 0)}, từ mai đến <b>${FG.date.short(p.until)}</b> bạn cần bớt khoảng <b class="num">${num(p.perDay)} đ</b> mỗi ngày:</p>
      <ul class="cuts">${p.cuts.map((c) => `<li><span>${c.label}<small>Đang chi khoảng ${num(c.now)} đ/ngày</small></span><b class="num">−${num(c.cut)} đ/ngày</b></li>`).join('')}</ul>
      ${p.hard ? `<p class="plan-warn">${FG.icon('alert', 16)}Mức cắt này hơn một nửa chi sinh hoạt hằng ngày của bạn, khó giữ trong thời gian dài.</p>` : ''}
      <p class="plan-after">Nếu giữ đúng kế hoạch, số dư thấp nhất là <b class="num">${money(after.min.balance)}</b> vào ngày ${FG.date.short(after.min.date)}.</p>
      <div class="plan-foot">
        <button class="btn btn-ghost" type="button" id="planCancel">Để tôi nghĩ thêm</button>
        <button class="btn btn-primary" type="button" id="planOk">Vẫn mua và áp dụng kế hoạch</button>
      </div>`;
    box.focus({ preventScroll: true });
    box.scrollIntoView({ behavior: FG.reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
    $('planCancel').onclick = () => {
      box.hidden = true;
      $('acts').querySelector('[data-act=buy]').focus();
    };
    $('planOk').onclick = (e) => {
      e.target.disabled = true;
      buy(p);
    };
  }

  // ---------- Khởi động ----------
  const chart = FG.charts.forecast($('chart'), $('tip'));
  async function init() {
    const [txs, goals, profile, debts] = await Promise.all([FG.tx.list(), FG.goals.list(), FG.profile.get(), FG.debts.list()]);
    ctx = { txs, goals, profile, debts, start: FG.calc.available(user, txs, goals) };
    $('res').hidden = false;
    document.title = it.name + ' · Kết quả kiểm tra · FinGuard';
    render();
  }
  init();
})(window.FG);
