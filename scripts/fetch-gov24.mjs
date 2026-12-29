// 행정안전부_대한민국 공공서비스(혜택) 정보 → site/data/gov24.json
// 실행: DATA_GO_KR_KEY=<디코딩 인증키> node scripts/fetch-gov24.mjs
// 키가 없으면 아무것도 하지 않고 끝냄(사이트는 직접 확인한 지원금만 보여 줌).
import { mkdir, writeFile } from 'node:fs/promises';

const KEY = process.env.DATA_GO_KR_KEY?.trim();
if (!KEY) {
  console.log('DATA_GO_KR_KEY 없음: 수집을 건너뜁니다.');
  process.exit(0);
}

const BASE = 'https://api.odcloud.kr/api/gov24/v3';
const PER = 1000;

async function all(path) {
  const rows = [];
  for (let page = 1; page <= 30; page++) {
    const url = `${BASE}/${path}?page=${page}&perPage=${PER}&returnType=JSON&serviceKey=${encodeURIComponent(KEY)}`;
    let res;
    for (let tryNo = 1; tryNo <= 3; tryNo++) {
      res = await fetch(url);
      if (res.ok) break;
      await new Promise(r => setTimeout(r, 1500 * tryNo));
    }
    if (!res.ok) throw new Error(`${path} ${page}쪽 실패: HTTP ${res.status}`);
    const j = await res.json();
    const data = j.data || [];
    rows.push(...data);
    if (data.length < PER || rows.length >= (j.totalCount || Infinity)) break;
  }
  return rows;
}

// 문장에서 현금성 금액(만 원 단위) 뽑기
const UNIT = { '억': 10000, '천만': 1000, '백만': 100, '만': 1 };
function amountOf(text = '') {
  const t = text.replace(/\s+/g, ' ');
  const re = /(월|연|1인당|가구당|최대|최고|한도)?\s*(최대|최고)?\s*([\d,]+(?:\.\d+)?)\s*(억|천만|백만|만)\s*원/g;
  let best = null, m;
  while ((m = re.exec(t))) {
    const before = t.slice(Math.max(0, m.index - 8), m.index);
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 6);
    if (/대출|융자|보증|이자|보험료|부담|소득|재산/.test(before) || /이하|미만|초과|이상|대출|한도의/.test(after)) continue;
    const v = parseFloat(m[3].replace(/,/g, '')) * UNIT[m[4]];
    if (!isFinite(v) || v <= 0 || v > 5000) continue;
    const monthly = /월/.test(m[1] || '') || /매월|월 /.test(t.slice(Math.max(0, m.index - 6), m.index));
    const score = monthly ? v * 12 : v;
    if (!best || score > best.score) best = { score, value: v, monthly, text: m[0].trim() };
  }
  return best;
}

const yes = v => v === 'Y' || v === 'y' || v === true;
const num = v => (v === null || v === undefined || v === '' ? null : Number(v));

const [list, conds] = await Promise.all([all('serviceList'), all('supportConditions')]);
const condById = new Map(conds.map(c => [c['서비스ID'], c]));

const out = [];
for (const s of list) {
  const who = s['사용자구분'] || '';
  if (who && !/개인|가구/.test(who)) continue;
  const c = condById.get(s['서비스ID']) || {};
  const amt = amountOf(s['지원내용']);
  const loan = /융자|대출/.test(s['지원유형'] || '');
  out.push({
    id: s['서비스ID'],
    name: (s['서비스명'] || '').trim(),
    org: s['소관기관명'] || '',
    what: (s['서비스목적요약'] || '').trim().slice(0, 90),
    url: s['상세조회URL'] || '',
    deadline: (s['신청기한'] || '').trim().slice(0, 40),
    views: Number(s['조회수']) || 0,
    amt: !loan && amt ? { v: Math.round(amt.score * 10) / 10, t: amt.text } : null,
    age: [num(c.JA0110), num(c.JA0111)],
    f: {
      preg: yes(c.JA0301) || yes(c.JA0302) || yes(c.JA0303),
      job: yes(c.JA0327),
      work: yes(c.JA0326),
      single: yes(c.JA0404),
      home: yes(c.JA0412),
      low: (yes(c.JA0201) || yes(c.JA0202) || yes(c.JA0203)) && !yes(c.JA0204) && !yes(c.JA0205),
    },
  });
}

out.sort((a, b) => b.views - a.views);
const keep = out.slice(0, 3000);
await mkdir('site/data', { recursive: true });
await writeFile('site/data/gov24.json', JSON.stringify({ at: new Date().toISOString(), n: keep.length, items: keep }));
console.log(`목록 ${list.length}건, 조건 ${conds.length}건 → 개인·가구 ${out.length}건 중 ${keep.length}건 저장`);
