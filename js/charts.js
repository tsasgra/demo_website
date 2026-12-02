// Biểu đồ số dư (SVG tự vẽ, không cần thư viện): đường số dư cuối ngày, ghi chú ngày thu lớn nhất và chi lớn nhất.
window.FG = window.FG || {};
(function (FG) {
  // Làm tròn lên bước "đẹp": 1, 2, 2.5, 5, 10 × 10^k
  function niceStep(x) {
    if (x <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(x)));
    const n = x / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }

  function render(svg, tip, series) {
    const W = svg.clientWidth || 600;
    const H = svg.clientHeight || 260;
    const n = series.length;
    const pad = { l: 46, r: 12, t: 26, b: 28 };
    const bal = series.map((d) => d.balance);
    const lo = Math.min(...bal);
    const hi = Math.max(...bal);
    const step = niceStep(((hi - lo) || Math.abs(hi) || 1e6) / 3);
    let y0 = Math.floor(lo / step) * step;
    let y1 = Math.ceil(hi / step) * step;
    if (y0 === y1) y1 = y0 + step;
    if (lo >= 0 && y0 < 0) y0 = 0;
    const x = (i) => pad.l + ((W - pad.l - pad.r) * i) / Math.max(1, n - 1);
    const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - (v - y0) / (y1 - y0));

    let g = '';
    for (let v = y0; v <= y1 + 1; v += step)
      g += `<line class="grid-l" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${pad.l - 10}" y="${y(v) + 4}" text-anchor="end">${v ? FG.fmt.short(v) : '0'}</text>`;
    if (y0 < 0) g += `<line class="zero" x1="${pad.l}" x2="${W - pad.r}" y1="${y(0)}" y2="${y(0)}"/>`;
    // nhãn trục x mỗi 7 ngày, tính lùi từ hôm nay
    for (let i = n - 1; i >= 0; i -= 7) {
      const anchor = i === n - 1 ? 'end' : i < 3 ? 'start' : 'middle';
      g += `<text class="ax" x="${x(i)}" y="${H - 6}" text-anchor="${anchor}">${i === n - 1 ? 'Hôm nay' : FG.date.short(series[i].date)}</text>`;
    }

    // đường cong mượt
    const pts = bal.map((v, i) => [x(i), y(v)]);
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < n; i++) {
      const [xa, ya] = pts[i - 1];
      const [xb, yb] = pts[i];
      const mx = (xa + xb) / 2;
      d += ` C${mx} ${ya} ${mx} ${yb} ${xb} ${yb}`;
    }
    const base = H - pad.b;
    const area = `${d} L${pts[n - 1][0]} ${base} L${pts[0][0]} ${base}Z`;

    // ghi chú: ngày thu nhiều nhất và ngày chi nhiều nhất
    const ann = (i, label, col) => {
      const px = x(i);
      const py = y(bal[i]);
      const right = px > W * 0.6;
      return `<line class="ann-line" x1="${px}" x2="${px}" y1="${pad.t - 4}" y2="${base}"/><circle cx="${px}" cy="${py}" r="4" style="fill:${col};stroke:var(--bg)" stroke-width="2"/><text class="ann" x="${right ? px - 6 : px + 6}" y="${pad.t - 10}" style="fill:${col}" text-anchor="${right ? 'end' : 'start'}">${label}</text>`;
    };
    const maxBy = (k) => series.reduce((best, s, i) => (s[k] > (best < 0 ? 0 : series[best][k]) ? i : best), -1);
    const iIn = maxBy('income');
    const iOut = maxBy('expense');
    let notes = '';
    if (iIn >= 0) notes += ann(iIn, 'Thu +' + FG.fmt.short(series[iIn].income), '#7FC8A9');
    // tránh hai ghi chú đè lên nhau
    if (iOut >= 0 && (iIn < 0 || Math.abs(x(iOut) - x(iIn)) > 120)) notes += ann(iOut, 'Chi −' + FG.fmt.short(series[iOut].expense), 'var(--accent)');

    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `
      <defs><linearGradient id="fgArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9E2D6" stop-opacity=".16"/><stop offset="1" stop-color="#E9E2D6" stop-opacity="0"/></linearGradient></defs>
      ${g}
      <path d="${area}" fill="url(#fgArea)"/>
      ${notes}
      <path class="line" d="${d}"/>
      <circle cx="${pts[n - 1][0]}" cy="${pts[n - 1][1]}" r="5" style="fill:#E9E2D6;stroke:var(--bg)" stroke-width="2"/>
      <g class="hover" style="display:none"><line class="cross" y1="${pad.t}" y2="${base}"/><circle class="hdot" r="5" style="fill:var(--bg)" stroke="#E9E2D6" stroke-width="2"/></g>`;

    const hv = svg.querySelector('.hover');
    const cross = hv.querySelector('.cross');
    const dot = hv.querySelector('.hdot');
    svg.onpointermove = svg.onpointerdown = (e) => {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(n - 1, Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1))));
      const s = series[i];
      hv.style.display = '';
      cross.setAttribute('x1', x(i));
      cross.setAttribute('x2', x(i));
      dot.setAttribute('cx', x(i));
      dot.setAttribute('cy', y(s.balance));
      const flow = [s.income ? '+' + FG.fmt.num(s.income) : '', s.expense ? '−' + FG.fmt.num(s.expense) : ''].filter(Boolean).join(', ');
      tip.innerHTML = `<span>${FG.date.label(s.date)}</span><b class="num">${s.balance < 0 ? '−' : ''}${FG.fmt.money(Math.abs(s.balance))}</b>${flow ? `<em class="num">${flow} đ</em>` : ''}`;
      tip.hidden = false;
      tip.style.left = Math.max(80, Math.min(W - 80, x(i))) + 'px';
      tip.style.top = y(s.balance) + 'px';
    };
    svg.onpointerleave = () => {
      tip.hidden = true;
      hv.style.display = 'none';
    };
  }

  FG.charts = {
    // svg: phần tử <svg class="chart">, tip: khung chú thích; tự vẽ lại khi đổi cỡ
    mount(svg, tip) {
      let series = null;
      let w = 0;
      new ResizeObserver(() => {
        if (series && svg.clientWidth !== w) {
          w = svg.clientWidth;
          render(svg, tip, series);
        }
      }).observe(svg);
      return {
        draw(s) {
          series = s;
          w = svg.clientWidth;
          render(svg, tip, series);
        },
      };
    },
  };
})(window.FG);
