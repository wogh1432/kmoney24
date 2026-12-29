// 2027년 5월 정기 신청(2026년 귀속) 근로·자녀장려금. 단위: 만 원
(() => {
  // [최대액, 최대 구간 시작, 최대 구간 끝, 소득 상한(미만)] — 조세특례제한법 제100조의3·제100조의5
  const EITC = { single: [165, 400, 900, 2200], one: [285, 700, 1400, 3200], two: [330, 800, 1700, 4400] };
  const CTC_FLAT = { one: 2100, two: 2500 }, CTC_LIMIT = 7000;
  const TYPE = { single: '단독', one: '홑벌이', two: '맞벌이' };

  const eitcRaw = (t, x) => {
    const [max, a, b, c] = EITC[t];
    if (x <= 0 || x >= c) return 0;
    return x < a ? x * max / a : x < b ? max : max - (x - b) * max / (c - b);
  };
  // 계산액 1만 5천 원 미만은 지급하지 않고, 3만 원 미만은 3만 원으로 지급
  const floor = v => (v < 1.5 ? 0 : v < 3 ? 3 : v);
  const ctcRaw = (t, x, kids) => {
    if (t === 'single' || !kids || x <= 0 || x >= CTC_LIMIT) return 0;
    const flat = CTC_FLAT[t];
    return kids * (x < flat ? 100 : 100 - (x - flat) * 50 / (CTC_LIMIT - flat));
  };

  const el = id => document.getElementById(id);
  const f = el('f'), v = el('v'), peek = el('peek');
  const val = n => (f.querySelector(`input[name="${n}"]:checked`) || {}).value;
  const won = n => Math.round(n).toLocaleString('ko-KR') + '만 원';
  const svg = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const icon = { ok: svg('m5 12.5 4.5 4.5L19 7.5'), warn: svg('M12 7v6M12 17.2v.1'), bad: svg('m7 7 10 10M17 7 7 17') };

  const drawCurve = (t, x) => {
    const [max, a, b, c] = EITC[t];
    const X = n => (n / c) * 320, Y = n => 96 - (n / max) * 80;
    const line = `M0 96L${X(a)} 16L${X(b)} 16L320 96`;
    el('c-line').setAttribute('d', line);
    el('c-area').setAttribute('d', line + 'Z');
    el('c-dot').style.transform = `translate(${X(Math.min(x, c))}px, ${Y(eitcRaw(t, x))}px)`;
    el('c-peak').textContent = `${a.toLocaleString('ko-KR')}만~${b.toLocaleString('ko-KR')}만 원일 때 최대`;
    el('c-end').textContent = `${c.toLocaleString('ko-KR')}만 원`;
  };

  function calc() {
    const home = val('home'), job = val('job'), asset = val('asset');
    const t = home === 'solo' ? 'one' : home;
    el('q-kids').hidden = !home || home === 'single';
    el('q-biz').hidden = job !== 'biz';
    const kidsV = home === 'single' ? '0' : val('kids');
    const kids = Number(kidsV || 0);

    const raw = el('inc').value.replace(/[^\d.]/g, '');
    const gross = raw === '' ? null : Number(raw);
    const biz = el('biz').value;
    const rate = job === 'free' ? 90 : job === 'biz' ? (biz && biz !== 'etc' ? Number(biz) : null) : 100;
    const x = gross === null || rate === null ? null : gross * rate / 100;

    el('inc-hint').textContent = job === 'biz' || job === 'free'
      ? '경비를 빼기 전 1년 수입입니다. 배우자가 있으면 합쳐 주세요.'
      : '세금 떼기 전 1년 금액입니다. 배우자가 있으면 합쳐 주세요.';
    el('inc-limit').innerHTML = x !== null && rate !== 100
      ? `수입의 ${rate}%인 <b>${won(x)}</b>을 소득으로 봅니다.`
      : t ? `${TYPE[t]} 기준: 1년 <b>${won(EITC[t][3])}</b> 미만` : '월급이 150만 원이면 1년에 1,800만 원입니다.';

    const bad = [], warn = [], ok = [];
    let e = 0, c = 0, state = 'pending', label = '예상 금액', result = '질문에 답해 주세요', sum = '가구와 소득만 넣어도 금액이 먼저 나옵니다.';
    const ready = t && x !== null;

    if (asset === 'over') bad.push('재산이 2억 4천만 원 이상이면 받을 수 없습니다. 대출이 있어도 빼지 않습니다.');
    if (job === 'biz' && biz === 'etc') warn.push('업종별 비율이 달라 여기서는 계산하지 못합니다. 홈택스 장려금 미리보기에서 확인해 주세요.');

    if (ready) {
      if (x <= 0) bad.push('2026년에 일해서 번 소득이 있어야 받을 수 있습니다.');
      else if (t === 'two' && x < 600) bad.push('둘 다 연 300만 원 이상이면 합계가 600만 원을 넘어야 합니다. 가구나 소득을 다시 확인해 주세요.');
      else {
        e = floor(eitcRaw(t, x)); c = ctcRaw(t, x, kids);
        if (asset === 'half') { e /= 2; c /= 2; }
        const lim = EITC[t][3];
        if (e) ok.push(`${TYPE[t]} 가구 소득 기준(${won(lim)} 미만) 안에 있습니다.`);
        else if (c) warn.push(`근로장려금 기준(${won(lim)} 미만)은 넘지만, 자녀장려금은 받을 수 있습니다.`);
        else if (x < lim) bad.push('계산한 금액이 1만 5천 원보다 적으면 지급하지 않습니다.');
        else bad.push(`소득이 ${TYPE[t]} 기준(${won(lim)} 미만)을 넘습니다.`);
      }
      if (asset === 'half') warn.push('재산이 1억 7천만 원 이상이라 절반만 계산했습니다.');
      if (asset === 'low') ok.push('재산 기준 안에 있습니다.');
      if (asset === 'unknown') warn.push('재산이 1억 7천만 원 이상이면 절반, 2억 4천만 원 이상이면 받을 수 없습니다.');
      if (c) warn.push('연말정산 때 자녀세액공제를 받았다면 그만큼 자녀장려금에서 빠집니다.');
      if (job !== 'wage' && job) warn.push('월급과 사업 수입이 섞여 있으면 실제 금액이 달라집니다.');
    }
    const total = e + c;

    if (bad.length) {
      state = 'no'; label = '계산 결과'; result = '받기 어려워요'; sum = '아래 조건 때문에 대상이 아닙니다.';
    } else if (ready && total) {
      const left = [!asset, !job, home !== 'single' && kidsV === undefined].filter(Boolean).length;
      state = left || asset === 'unknown' ? 'maybe' : 'yes';
      result = `약 ${won(total)}`;
      sum = left ? `${left}개만 더 답하면 정확해집니다.` : '2027년 5월에 신청하면 9월 말까지 받습니다.';
    } else if (job === 'biz' && biz === 'etc') {
      result = '업종 확인이 필요해요'; sum = '';
    } else if (home || gross !== null || job || asset) {
      result = !home ? '가구를 골라 주세요' : job === 'biz' && !biz ? '업종을 골라 주세요' : '소득을 넣어 주세요';
    }

    const paid = state === 'yes' || state === 'maybe';
    v.dataset.state = peek.dataset.state = state;
    el('v-label').textContent = label;
    el('v-result').textContent = el('peek-text').textContent = result;
    el('v-sum').textContent = sum;
    el('v-pay').hidden = !(paid && kids);
    el('v-eitc').textContent = e ? won(e) : '대상 아님';
    el('v-ctc').textContent = won(c);
    el('v-curve').hidden = !(paid && e);
    if (paid && e) drawCurve(t, x);
    const rows = [...bad.map(s => ['bad', s]), ...(state === 'no' ? [] : [...ok.map(s => ['ok', s]), ...warn.map(s => ['warn', s])])];
    el('v-why').innerHTML = rows.map(([k, s]) => `<li class="${k}">${icon[k]}<span>${s}</span></li>`).join('');
    el('v-next').hidden = !paid;
  }

  let touched = false, seen = false;
  const sync = () => { peek.hidden = !touched || seen; };
  new IntersectionObserver(([en]) => { seen = en.isIntersecting; sync(); }, { threshold: .25 }).observe(v);
  f.addEventListener('input', () => { touched = true; sync(); calc(); });
  f.addEventListener('change', calc);
  f.addEventListener('submit', ev => ev.preventDefault());
  calc();
})();
