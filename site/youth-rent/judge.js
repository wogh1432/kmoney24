// 청년월세 2027 판정 (2026-12-02 국회 의결 예산 기준, 공고 전)
(() => {
  // 2027 기준 중위소득 100% (월, 만 원) — 보건복지부 고시
  const MEDIAN = { 1: 273.6042, 2: 448.0645, 3: 571.8091, 4: 692.9885, 5: 806.3019 };
  const MAX_MONTH = 20, MONTHS = 24;

  const f = document.getElementById('f');
  const v = document.getElementById('v');
  const el = id => document.getElementById(id);
  const val = name => (f.querySelector(`input[name="${name}"]:checked`) || {}).value;
  const num = id => {
    const raw = el(id).value.replace(/[^\d.]/g, '');
    return raw === '' ? null : Number(raw);
  };
  const won = n => {
    const r = Math.round(n * 10) / 10;
    return (Number.isInteger(r) ? r.toLocaleString('ko-KR') : r.toFixed(1)) + '만 원';
  };

  const icon = {
    ok: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    warn: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 7v6"/><path d="M12 17.2v.1"/></svg>',
    bad: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>',
  };

  function judge() {
    const age = val('age'), mil = val('mil'), live = val('live'), ex = val('ex');
    const hh = val('hh'), asset = val('asset'), indep = val('indep');
    const inc = num('inc'), rent = num('rent');

    el('q-mil').hidden = age !== '35';

    const limit = hh ? MEDIAN[hh] : null;
    el('inc-limit').innerHTML = limit
      ? `${hh === '5' ? '5명' : hh + '명'} 기준: 월 <b>${won(limit)}</b> 이하${hh === '5' ? ' (6명 이상은 기준이 더 높습니다)' : ''}`
      : '기준은 가족 수를 고르면 보여 드립니다.';

    const bad = [], warn = [], ok = [];

    if (age === 'u19') bad.push('2027년에는 만 18세부터 신청할 수 있습니다.');
    if (age === '40') bad.push('지원 나이(만 18~34세, 군 복무 시 최대 만 37세)를 넘었습니다.');
    if (age === '35' && mil === 'no') bad.push('만 35세 이상은 군 복무를 한 경우에만 복무 기간만큼 상한이 늘어납니다.');
    if (age === '35' && mil === 'yes') warn.push('군 복무 기간만큼 나이 상한이 늘어납니다. 복무 기간이 나이를 덮는지는 공고에서 확정됩니다.');
    if (age === 'ok') ok.push('나이 조건을 충족합니다.');

    if (live === 'parents') bad.push('부모님과 따로 살아야 합니다.');
    if (live === 'jeonse') bad.push('월세를 내는 경우만 지원합니다. 보증금이 있는 월세는 포함됩니다.');
    if (live === 'rent') ok.push('부모님과 따로 월세로 살고 있습니다.');

    if (ex === 'own') bad.push('집을 가지고 있으면 받을 수 없습니다.');
    if (ex === 'public') bad.push('공공임대주택에 살면 받을 수 없습니다.');
    if (ex === 'parent') bad.push('부모님 소유 집을 빌린 경우는 제외됩니다.');
    if (ex === 'other') bad.push('지금 받는 월세 지원이 끝난 뒤에 신청할 수 있습니다.');
    if (ex === 'none') ok.push('제외 대상에 해당하지 않습니다.');

    if (limit && inc !== null) {
      if (inc <= limit) ok.push(`소득이 기준(월 ${won(limit)}) 안에 있습니다.`);
      else bad.push(`소득이 기준(월 ${won(limit)})을 ${won(inc - limit)} 넘습니다.`);
    }

    if (asset === 'no') bad.push('재산이 1억 2,200만 원(2026년 기준)을 넘습니다.');
    if (asset === 'unknown') warn.push('재산은 신청할 때 자동으로 조회됩니다. 보증금, 예금, 자동차를 합쳐 1억 2,200만 원 이하인지 미리 확인해 보세요.');
    if (asset === 'yes') ok.push('재산 기준 안에 있습니다.');

    if (indep === 'no') warn.push('부모님 포함 소득·재산도 봅니다. 2026년 기준으로는 중위소득 100%, 재산 4억 7천만 원 이하였습니다.');
    if (indep === 'yes') ok.push('부모님 소득은 보지 않습니다.');

    const required = [age, live, ex, hh, inc, asset, indep];
    if (age === '35') required.push(mil);
    const answered = required.filter(x => x !== undefined && x !== null).length;
    const total = required.length;

    let state, result, sum;
    if (bad.length) {
      state = 'no';
      result = '지금은 받기 어려워요';
      sum = '아래 조건 때문에 대상이 아닙니다.';
    } else if (answered < total) {
      state = 'pending';
      result = answered ? `${total - answered}개만 더 답해 주세요` : '질문에 답해 주세요';
      sum = '답할 때마다 결과가 바로 바뀝니다.';
    } else if (warn.length) {
      state = 'maybe';
      result = '조건을 더 확인해야 해요';
      sum = '대부분 충족하지만, 아래 항목은 공고나 심사에서 확인됩니다.';
    } else {
      state = 'yes';
      result = '받을 가능성이 높아요';
      sum = '2027년 예산 기준으로 모든 조건을 충족합니다.';
    }

    const month = rent !== null && rent > 0 ? Math.min(rent, MAX_MONTH) : MAX_MONTH;
    const showPay = state === 'yes' || state === 'maybe';

    const render = () => {
      v.dataset.state = state;
      el('v-result').textContent = result;
      el('v-sum').textContent = sum;
      el('v-pay').hidden = !showPay;
      el('v-month').textContent = won(month);
      el('v-total').textContent = won(month * MONTHS);
      const rows = [...bad.map(t => ['bad', t]), ...warn.map(t => ['warn', t]), ...(state === 'no' ? [] : ok.map(t => ['ok', t]))];
      el('v-why').innerHTML = rows.map(([k, t]) => `<li class="${k}">${icon[k]}<span>${t}</span></li>`).join('');
      el('v-next').hidden = !showPay;
      peek.dataset.state = state;
      el('peek-text').textContent = result;
    };

    const changed = v.dataset.state !== state || el('v-result').textContent !== result;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (changed && !still) {
      v.classList.add('is-changing');
      setTimeout(() => { render(); v.classList.remove('is-changing'); }, 90);
    } else {
      render();
    }
  }

  const peek = el('peek');
  let touched = false, verdictSeen = false;
  const syncPeek = () => { peek.hidden = !touched || verdictSeen; };
  new IntersectionObserver(([e]) => { verdictSeen = e.isIntersecting; syncPeek(); }, { threshold: .25 }).observe(v);
  f.addEventListener('input', () => { touched = true; syncPeek(); });

  f.addEventListener('input', judge);
  f.addEventListener('change', judge);
  f.addEventListener('submit', e => e.preventDefault());
  judge();
})();
