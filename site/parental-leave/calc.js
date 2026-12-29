// 육아휴직 급여 (고용보험법 시행령 제95조, 제95조의3). 단위: 만 원
(() => {
  const TWIN = [250, 250, 300, 350, 400, 450]; // 6+6: 부모가 함께 채운 개월 수까지만
  const FLOOR = 70;
  const cap = (how, m, twin) => (m < twin ? TWIN[m] : m < 3 ? (how === 'single' ? 300 : 250) : m < 6 ? 200 : 160);
  const pay = (w, how, m, twin) => Math.max(FLOOR, Math.min(cap(how, m, twin), w * (m < 6 ? 1 : .8)));

  const el = id => document.getElementById(id);
  const f = el('f'), v = el('v'), peek = el('peek');
  const val = n => (f.querySelector(`input[name="${n}"]:checked`) || {}).value;
  const won = n => (Math.round(n * 10) / 10).toLocaleString('ko-KR') + '만 원';
  const svg = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const icon = { ok: svg('m5 12.5 4.5 4.5L19 7.5'), warn: svg('M12 7v6M12 17.2v.1') };

  function calc() {
    const how = val('how'), baby = val('baby') === 'yes', both = how === 'both';
    const mon = Number(el('mon').value), sp = Number(el('sp').value);
    el('q-baby').hidden = el('q-sp').hidden = !both;
    el('mon-o').textContent = `${mon}개월`;
    el('sp-o').textContent = `${sp}개월`;
    const raw = el('wage').value.replace(/[^\d.]/g, '');
    const w = raw === '' ? 0 : Number(raw);
    const twin = both && baby ? Math.min(mon, sp, 6) : 0;

    let state = 'pending', result = '통상임금을 넣어 주세요', sum = '넣자마자 월별 금액이 나옵니다.';
    const rows = [];
    if (w > 0) {
      const list = Array.from({ length: mon }, (_, m) => pay(w, how, m, twin));
      const total = list.reduce((a, b) => a + b, 0);
      state = 'yes'; result = won(total); sum = `${mon}개월 동안 나 한 사람이 받는 금액입니다.`;

      const top = Math.max(...list);
      el('v-bars').innerHTML = list.map(p => `<i style="height:${p / top * 100}%"></i>`).join('');
      const groups = [];
      list.forEach((p, m) => { const g = groups.at(-1); g && g.p === p ? (g.to = m + 1) : groups.push({ p, from: m + 1, to: m + 1 }); });
      el('v-steps').innerHTML = groups.map(g => `<div><dt>${g.from === g.to ? g.from : `${g.from}~${g.to}`}개월째</dt><dd>월 ${won(g.p)}</dd></div>`).join('');

      if (twin) {
        const plain = Array.from({ length: mon }, (_, m) => pay(w, how, m, 0)).reduce((a, b) => a + b, 0);
        rows.push(['ok', total > plain ? `6+6 특례로 <b>${won(total - plain)}</b> 더 받습니다.` : '6+6 특례 대상이지만, 통상임금이 일반 상한보다 낮아 금액은 같습니다.']);
        if (sp < Math.min(mon, 6)) rows.push(['warn', `배우자가 ${sp}개월만 써서 특례도 첫 ${sp}개월까지만 적용했습니다.`]);
        rows.push(['warn', '배우자가 받는 금액은 배우자 통상임금으로 따로 계산해 보세요.']);
      }
      if (how === 'single') rows.push(['ok', '한부모 특례로 첫 3개월 상한이 월 300만 원입니다.']);
      if (mon > 12 && how === 'solo') { state = 'maybe'; rows.push(['warn', '12개월을 넘게 쓰려면 배우자도 3개월 이상 써야 합니다. 한부모이거나 중증 장애아의 부모면 그대로 가능합니다.']); }
      if (mon > 12 && both && sp < 3) { state = 'maybe'; rows.push(['warn', '12개월을 넘게 쓰려면 배우자도 3개월 이상 써야 합니다.']); }
      if (w * .8 < FLOOR) rows.push(['ok', '계산액이 적어도 월 70만 원은 받습니다.']);
      rows.push(['ok', '나중에 떼어 주는 금액 없이 휴직 중에 모두 받습니다.']);
    }
    const on = w > 0;
    v.dataset.state = peek.dataset.state = state;
    el('v-result').textContent = result;
    el('peek-text').textContent = on ? `모두 ${result}` : result;
    el('v-label').hidden = !on;
    el('v-sum').textContent = sum;
    el('v-bars').hidden = el('v-steps').hidden = el('v-next').hidden = !on;
    el('v-why').innerHTML = rows.map(([k, s]) => `<li class="${k}">${icon[k]}<span>${s}</span></li>`).join('');
  }

  let touched = false, seen = false;
  const sync = () => { peek.hidden = !touched || seen; };
  new IntersectionObserver(([en]) => { seen = en.isIntersecting; sync(); }, { threshold: .25 }).observe(v);
  f.addEventListener('input', () => { touched = true; sync(); calc(); });
  f.addEventListener('change', calc);
  f.addEventListener('submit', ev => ev.preventDefault());
  calc();
})();
