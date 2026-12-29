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
        ${b.more ? `<a class="more" href="${b.more}">내가 대상인지 확인</a>` : ''}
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
        ? '각 지원금을 최대로 받을 때의 합입니다. 매달 받는 것은 지급 기간, 기초연금·아동수당은 1년 기준입니다.'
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
  const flagOf = { due: ['preg'], job: ['job'], low: ['low'], rent: ['home', 'single'] };

  const fitsAge = (it, age) => {
    const [lo, hi] = it.age;
    if (lo == null && hi == null) return true;
    const a = AGE[age];
    return (lo == null || a >= lo) && (hi == null || a <= hi);
  };
  const narrowAge = it => it.age[0] != null && it.age[1] != null && it.age[1] - it.age[0] <= 25;

  const extraPick = () => {
    if (!gov) return [];
    const sits = [...state.sit].filter(k => flagOf[k]);
    if (!sits.length && !state.age) return [];
    return gov.items.filter(it => {
      if (curatedNames.some(n => it.name.replace(/\s/g, '').includes(n))) return false;
      if (state.age && !fitsAge(it, state.age)) return false;
      if (sits.length) return sits.some(k => flagOf[k].some(f => it.f[f]));
      return narrowAge(it);
    }).sort((a, b) => (b.amt?.v ?? -1) - (a.amt?.v ?? -1) || b.views - a.views);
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
    $('extra-t').textContent = `그 밖에 받을 수 있는 지원 ${list.length.toLocaleString('ko-KR')}개`;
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

  $('all-cards').innerHTML = [...data].sort(byAmount).map(b => card(b, 0)).join('');
  render();
}
