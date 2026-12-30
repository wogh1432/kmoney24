{
  const data = window.BENEFITS;
  const $ = id => document.getElementById(id);
  const state = { age: null, sit: new Set() };

  // 만 원 → 읽기 쉬운 금액
  const won = man => {
    const m = Math.round(man);
    if (m >= 10000) {
      const eok = Math.floor(m / 10000), rest = m % 10000;
      return rest ? `${eok}억 ${rest.toLocaleString('ko-KR')}만 원` : `${eok}억 원`;
    }
    return `${m.toLocaleString('ko-KR')}만 원`;
  };

  const arrow = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';

  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const card = (b, rank) => `
    <li class="card" data-id="${b.id}">
      <div class="card-main">
        <p class="card-name">${rank ? `<span class="rank num">${rank}</span>` : ''}${esc(b.name)}</p>
        <p class="card-big num">${esc(b.big)}</p>
        <p class="card-detail">${esc(b.detail)}${b.total ? ` · <b>최대 ${won(b.total)}</b><small>(${esc(b.per)})</small>` : ''}</p>
        <p class="card-who">${esc(b.who)}</p>
        <p class="card-note">${esc(b.note)}</p>
      </div>
      <div class="card-go">
        <a class="ts-button" href="${b.go.url}" target="_blank" rel="noopener"><span>${esc(b.go.label)} ${arrow}</span></a>
        ${b.more ? `<a class="more" href="${b.more}">${b.moreLabel || '내가 대상인지 확인'}</a>` : ''}
      </div>
    </li>`;

  const peek = $('peek');
  let peekOn = false, sumSeen = true;
  const syncPeek = () => { peek.hidden = !peekOn || sumSeen; };
  new IntersectionObserver(([e]) => { sumSeen = e.isIntersecting || e.boundingClientRect.top < 0; syncPeek(); }).observe($('sum-big'));

  const byAmount = (a, b) => (b.total ?? -1) - (a.total ?? -1);

  let render = () => {
    const picked = data.filter(b => b.when(state.sit, state.age)).sort(byAmount);
    const sum = picked.reduce((n, b) => n + (b.total || 0), 0);
    const touched = state.age || state.sit.size;

    $('sum-big').innerHTML = touched
      ? `<span class="num">${picked.length}</span>개 · 최대 <span class="won num">${won(sum)}</span>`
      : '나이나 상황을 눌러 보세요';
    $('sum-big').classList.toggle('is-empty', !touched);
    $('peek-text').textContent = `${picked.length}개 · 최대 ${won(sum)}`;
    peekOn = touched && picked.length > 0;
    syncPeek();
    $('sum-note').textContent = !touched
      ? '누르는 즉시 받을 수 있는 지원금과 금액이 이곳에 나옵니다.'
      : picked.length
        ? '각 지원금을 최대로 받을 때의 합입니다. 매달 받는 것은 지급 기간, 기초연금·아동수당·아동기본수당은 1년 기준입니다.'
        : '고른 조건에 맞는 지원금이 아직 없습니다. 상황을 더 눌러 보세요.';
    $('cards').innerHTML = picked.map((b, i) => card(b, i + 1)).join('');
    document.body.classList.toggle('has-result', picked.length > 0);
  };

  // 칩
  for (const group of document.querySelectorAll('.chips')) {
    group.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (group.dataset.group === 'age') {
        const on = btn.getAttribute('aria-checked') !== 'true';
        group.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', 'false'));
        btn.setAttribute('aria-checked', String(on));
        state.age = on ? btn.dataset.v : null;
      } else {
        const on = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', String(on));
        on ? state.sit.add(btn.dataset.v) : state.sit.delete(btn.dataset.v);
      }
      render();
    });
  }

  // 나이 라디오: 화살표 키로 이동
  const ageGroup = document.querySelector('[data-group="age"]');
  ageGroup.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const btns = [...ageGroup.querySelectorAll('button')];
    const i = btns.indexOf(document.activeElement);
    const next = btns[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length];
    next.focus();
    e.preventDefault();
  });

  // ---- 정부24 공공서비스 정보 (매일 자동 갱신, 없으면 건너뜀) ----
  let gov = null, shown = 20;
  const AGE = { young: 27, mid: 45, senior: 70 };
  const curatedNames = data.map(b => b.name.replace(/\s|\(.*\)/g, ''));
  // 정부24 조건 값은 "해당 없음"도 넓게 표시돼 있어 이름으로 고른다
  const TOPIC = {
    rent: /월세|임차료|임대료|전세|주거비|주거급여|주거안정|임대주택|이사비|중개보수|중개수수료/,
    job: /구직|취업|면접|실업|직업훈련|내일배움|자격증|일자리/,
    due: /임신|임산부|임부|출산|산모|산후|난임|신생아|출생/,
    low: /저소득|차상위|수급자|기초생활|생계|긴급복지|취약계층/,
  };
  const AGE_TOPIC = { young: /청년/, senior: /노인|어르신|경로|고령/ };
  const SPECIAL = /농업|농가|농지|어업|어촌|어선|수산|축산|가축|임업|귀농|귀촌|소상공인|중소기업|창업|사업자|사업주|기업|시설물|건축물|위안부|사할린|북한이탈|보훈|참전|유공자|대출|융자|대부|신용보증|자금보증|폭력|장애/;
  const isLocal = org => /(특별시|광역시|특별자치시|도|시|군|구)$/.test(org.trim());

  const fitsAge = (it, age) => {
    const [lo, hi] = it.age;
    if (lo == null && hi == null) return true;
    const a = AGE[age];
    return (lo == null || a >= lo) && (hi == null || a <= hi);
  };
  const extraPick = () => {
    if (!gov) return [];
    const topics = [...state.sit].map(k => TOPIC[k]).filter(Boolean);
    if (!topics.length && AGE_TOPIC[state.age]) topics.push(AGE_TOPIC[state.age]);
    if (!topics.length) return [];
    return gov.items.filter(it => {
      if (SPECIAL.test(it.name + it.what)) return false;
      if (curatedNames.some(n => it.name.replace(/\s/g, '') === n)) return false;
      if (state.age && !fitsAge(it, state.age)) return false;
      return topics.some(t => t.test(it.name));
    }).sort((a, b) => isLocal(a.org) - isLocal(b.org) || b.views - a.views);
  };

  const row = it => `
    <li class="row-item">
      <div>
        <p class="row-name">${esc(it.name)}</p>
        <p class="row-what">${esc(it.what)}</p>
        <p class="row-org">${esc(it.org)}${it.deadline ? ' · ' + esc(it.deadline) : ''}</p>
      </div>
      <div class="row-side">
        <p class="row-amt num${it.amt ? '' : ' none'}">${it.amt ? esc(it.amt.t) : '금액은 안내 확인'}</p>
        ${/^https:\/\//.test(it.url) ? `<a href="${esc(it.url)}" target="_blank" rel="noopener">상세 안내 ${arrow}</a>` : ''}
      </div>
    </li>`;

  const renderExtra = () => {
    const box = $('extra');
    const list = extraPick();
    box.hidden = !list.length;
    if (!list.length) return;
    $('extra-t').textContent = `함께 확인해 볼 지원 ${list.length.toLocaleString('ko-KR')}개`;
    $('extra-list').innerHTML = list.slice(0, shown).map(row).join('');
    $('extra-more').hidden = list.length <= shown;
  };
  $('extra-more').addEventListener('click', () => { shown += 20; renderExtra(); });

  fetch('data/gov24.json').then(r => (r.ok ? r.json() : null)).then(j => {
    if (!j || !Array.isArray(j.items)) return;
    gov = j;
    const d = new Date(j.at);
    $('extra-at').textContent = `기준 ${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일.`;
    renderExtra();
  }).catch(() => {});

  const baseRender = render;
  render = () => { baseRender(); shown = 20; renderExtra(); };

  // 전체 목록은 index.html에도 같은 내용이 들어 있음. data.js를 고치면 여기서 새로 그린다
  for (const ol of document.querySelectorAll('[data-cat]')) {
    ol.innerHTML = data.filter(b => b.cat === ol.dataset.cat).sort(byAmount).map(b => card(b, 0)).join('');
  }
  render();
}
