// 구직급여 (고용보험법 제45조·제46조·제50조, 시행령 제68조). 금액 단위: 원
(() => {
  const RULE = {
    2026: { min: 10320, top: 68100 },
    2027: { min: 10700, top: 70568 }, // 최저임금 8시간분 × 1.374 × 60%, 2026-12-29 국무회의 의결
  };
  const DAYS = { u: [120, 150, 180, 210, 240], o: [120, 180, 210, 240, 270] };
  const NAMES = ['1년 미만', '1~3년', '3~5년', '5~10년', '10년~'];
  const NEXT = ['1년', '3년', '5년', '10년'];

  const el = id => document.getElementById(id);
  const f = el('f'), v = el('v'), peek = el('peek');
  const val = n => (f.querySelector(`input[name="${n}"]:checked`) || {}).value;
  const man = n => Math.round(n / 10000).toLocaleString('ko-KR') + '만 원';
  const won = n => n.toLocaleString('ko-KR') + '원';
  const svg = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const icon = { ok: svg('m5 12.5 4.5 4.5L19 7.5'), warn: svg('M12 7v6M12 17.2v.1') };

  function calc() {
    const { min, top } = RULE[val('when')];
    const low = min * Number(val('hour')) * .8;
    const raw = el('wage').value.replace(/[^\d.]/g, '');
    const wage = raw === '' ? 0 : Number(raw) * 10000;
    const term = val('term') === undefined ? null : Number(val('term'));
    const table = DAYS[val('age')], self = val('why') === 'self';

    let state = 'pending', result = '월급을 넣어 주세요', sum = '가입 기간까지 고르면 총액이 나옵니다.';
    const rows = [];
    const on = wage > 0;
    if (on) {
      // 평균임금은 3개월 임금 ÷ 그 기간 날수라서 연 365일로 환산한 근삿값
      const base = wage * 12 / 365 * .6;
      const day = Math.floor(Math.max(low, Math.min(top, base)));
      el('v-day').textContent = won(day);
      el('v-four').textContent = man(day * 28);
      if (term === null) {
        result = `하루 ${won(day)}`; sum = '가입 기간을 고르면 총액이 나옵니다.'; state = 'maybe';
      } else {
        const days = table[term];
        result = `약 ${man(day * days)}`; sum = `${days}일 동안 받는 금액입니다.`; state = 'yes';
        if (term < 4) rows.push(['ok', `가입 기간이 ${NEXT[term]}을 채우면 <b>${table[term + 1] - days}일</b> 더 받습니다.`]);
        if (term === 0) { state = 'maybe'; rows.push(['warn', '고용보험에 든 유급일이 180일이 안 되면 받을 수 없습니다. 주 5일 근무라면 보통 7~8개월이 필요합니다.']); }
      }
      if (day === Math.floor(low)) rows.push(['ok', '평균임금의 60%가 하한액보다 적어 하한액으로 받습니다.']);
      else if (day === top) rows.push(['ok', '평균임금의 60%가 상한액보다 많아 상한액으로 받습니다.']);
      if (self) { state = 'maybe'; rows.unshift(['warn', '스스로 그만두면 원칙적으로 받을 수 없습니다. 임금 체불, 괴롭힘, 왕복 3시간 이상 통근, 질병 같은 사유가 있으면 고용센터에서 확인해 보세요.']); }
      if (val('when') === '2026') rows.push(['warn', '2026년에 그만두면 2027년에 신청해도 2026년 금액으로 받습니다.']);
      if (term !== null) {
        el('v-terms').innerHTML = table.map((d, i) => `<li${i === term ? ' class="me"' : ''}>${d}일<i style="height:${d / 270 * 4.5}rem"></i>${NAMES[i]}</li>`).join('');
      }
    }
    v.dataset.state = peek.dataset.state = state;
    el('v-label').hidden = !on || term === null;
    el('v-result').textContent = el('peek-text').textContent = result;
    el('v-sum').textContent = sum;
    el('v-pay').hidden = el('v-next').hidden = !on;
    el('v-terms').hidden = !on || term === null;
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
