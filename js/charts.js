// Biểu đồ SVG tự vẽ (không cần thư viện): đường số dư hoặc cột chi mỗi ngày.
window.FG = window.FG || {};
(function (FG) {
  const NS = 'http://www.w3.org/2000/svg';
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  // Làm tròn lên bước "đẹp": 1, 2, 2.5, 5, 10 × 10^k
  function niceStep(x) {
    if (x <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(x)));
    const n = x / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }

  function domain(values, mode) {
    const max = Math.max(...values, 0);
    if (mode === 'expense') {
      const step = niceStep((max || 100000) / 4);
      return { lo: 0, hi: Math.max(step, Math.ceil(max / step) * step), step };
    }
    const min = Math.min(...values);
    const range = max - min || Math.abs(max) || 1000000;
    const step = niceStep((range * 1.25) / 4);
    let lo = Math.floor((min - range * 0.12) / step) * step;
    if (min >= 0 && lo < 0) lo = 0;
    let hi = lo + step * 4;
    while (hi < max) hi += step;
    return { lo, hi, step };
  }

  function render(host, series, mode) {
    host.innerHTML = '';
    const W = host.clientWidth || 600;
    const H = host.clientHeight || 260;
    const pad = { t: 10, r: 6, b: 26, l: 46 };
    const iw = W - pad.l - pad.r;
    const ih = H - pad.t - pad.b;
    const values = series.map((d) => (mode === 'expense' ? d.expense : d.balance));
    const { lo, hi, step } = domain(values, mode);
    const n = series.length;
    const sx = (i) => pad.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
    const bw = iw / n;
    const bx = (i) => pad.l + i * bw + bw / 2;
    const xOf = mode === 'expense' ? bx : sx;
    const sy = (v) => pad.t + ih - ((v - lo) / (hi - lo || 1)) * ih;

    const lime = css('--lime');
    const limeText = css('--lime-text');
    const rose = css('--rose');

    let svg = `<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${mode === 'expense' ? 'Biểu đồ chi tiêu mỗi ngày' : 'Biểu đồ số dư'} trong ${n} ngày">`;
    svg += `<defs><linearGradient id="fgArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lime}" stop-opacity=".55"/><stop offset="1" stop-color="${lime}" stop-opacity="0"/></linearGradient></defs>`;

    // lưới + nhãn trục y
    svg += '<g class="grid">';
    for (let v = lo; v <= hi + 1; v += step) svg += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${sy(v)}" y2="${sy(v)}"/>`;
    svg += '</g><g class="axis">';
    for (let v = lo; v <= hi + 1; v += step) svg += `<text x="${pad.l - 10}" y="${sy(v) + 4}" text-anchor="end">${FG.fmt.short(v)}</text>`;
    // nhãn trục x mỗi 7 ngày, luôn có ngày cuối
    series.forEach((d, i) => {
      if ((n - 1 - i) % 7 === 0) {
        const label = i === n - 1 ? 'Hôm nay' : FG.date.short(d.date);
        svg += `<text x="${xOf(i)}" y="${H - 6}" text-anchor="${i === n - 1 ? 'end' : 'middle'}">${label}</text>`;
      }
    });
    svg += '</g>';

    if (mode === 'expense') {
      const w = Math.max(3, Math.min(18, bw * 0.62));
      series.forEach((d, i) => {
        if (!d.expense) return;
        const y = sy(d.expense);
        const h = Math.max(2, sy(0) - y);
        svg += `<rect x="${bx(i) - w / 2}" y="${sy(0) - h}" width="${w}" height="${h}" rx="${Math.min(4, w / 2)}" fill="${rose}" opacity="${i === n - 1 ? 1 : 0.82}"/>`;
      });
    } else {
      const pts = series.map((d, i) => [sx(i), sy(d.balance)]);
      // đường cong mượt (Catmull-Rom → Bezier)
      let path = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] || p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        path += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
      }
      const base = sy(lo);
      svg += `<path d="${path} L${pts[pts.length - 1][0]},${base} L${pts[0][0]},${base} Z" fill="url(#fgArea)"/>`;
      svg += `<path d="${path}" fill="none" stroke="${limeText}" stroke-width="2.25" stroke-linejoin="round"/>`;
      const last = pts[pts.length - 1];
      svg += `<circle cx="${last[0]}" cy="${last[1]}" r="4.5" fill="${limeText}" stroke="#fff" stroke-width="2"/>`;
    }

    svg += `<g class="hover" style="display:none"><line class="guide" y1="${pad.t}" y2="${pad.t + ih}" stroke="${css('--line-strong')}" stroke-dasharray="3 3"/><circle class="hdot" r="5" fill="#fff" stroke-width="2.5"/></g>`;
    svg += `<rect class="hit" x="${pad.l}" y="${pad.t}" width="${iw}" height="${ih}" fill="transparent"/>`;
    svg += '</svg>';
    host.insertAdjacentHTML('beforeend', svg);

    // Chú thích khi rê chuột / chạm
    const tip = document.createElement('div');
    tip.className = 'chart-tip';
    host.appendChild(tip);
    const g = host.querySelector('.hover');
    const guide = g.querySelector('.guide');
    const dot = g.querySelector('.hdot');
    const hit = host.querySelector('.hit');

    function showAt(clientX) {
      const r = host.getBoundingClientRect();
      const x = ((clientX - r.left) / r.width) * W;
      let i = mode === 'expense' ? Math.floor((x - pad.l) / bw) : Math.round(((x - pad.l) / iw) * (n - 1));
      i = Math.max(0, Math.min(n - 1, i));
      const d = series[i];
      const cx = xOf(i);
      const v = mode === 'expense' ? d.expense : d.balance;
      g.style.display = '';
      guide.setAttribute('x1', cx);
      guide.setAttribute('x2', cx);
      dot.setAttribute('cx', cx);
      dot.setAttribute('cy', sy(v));
      dot.setAttribute('stroke', mode === 'expense' ? rose : limeText);
      tip.innerHTML = `<b>${FG.date.label(d.date)}</b>
        <div class="r"><span>Số dư</span><span>${FG.fmt.money(d.balance)}</span></div>
        <div class="r"><span>Thu</span><span>${d.income ? '+' + FG.fmt.money(d.income) : '0 đ'}</span></div>
        <div class="r"><span>Chi</span><span>${d.expense ? '−' + FG.fmt.money(d.expense) : '0 đ'}</span></div>`;
      const px = (cx / W) * r.width;
      const tw = tip.offsetWidth;
      tip.style.left = Math.max(tw / 2, Math.min(r.width - tw / 2, px)) + 'px';
      tip.classList.add('show');
    }
    function hide() {
      g.style.display = 'none';
      tip.classList.remove('show');
    }
    hit.addEventListener('pointermove', (e) => showAt(e.clientX));
    hit.addEventListener('pointerdown', (e) => showAt(e.clientX));
    hit.addEventListener('pointerleave', hide);
  }

  FG.charts = {
    // Vẽ và tự vẽ lại khi đổi kích thước khung
    mount(host) {
      let state = null;
      let w = 0;
      const ro = new ResizeObserver(() => {
        if (state && host.clientWidth !== w) {
          w = host.clientWidth;
          render(host, state.series, state.mode);
        }
      });
      ro.observe(host);
      return {
        draw(series, mode) {
          state = { series, mode };
          w = host.clientWidth;
          render(host, series, mode);
        },
      };
    },
  };
})(window.FG);
