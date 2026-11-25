// PROTOTYPE - NOT FOR PRODUCTION
// 게임이 불러오지 않는 개발용 도구. 화면 없는 브라우저(Playwright)는 KW_PLAYWRIGHT 환경 변수로 위치를 줄 수 있다.
// 규칙 확인 (게임 폴더 밖). 기획서의 고리 · 압박 · 엔딩이 적힌 대로 도는지.
const path = require('path'), assert = require('assert');
const dir = require('path').resolve(process.argv[2] || require('path').join(__dirname, '..'));
global.window = {};
require(path.join(dir, 'config.js'));
const R = require(path.join(dir, 'rules.js'));
const C = window.CONFIG, T = new Proxy({}, { get: (_, k) => (C[k] && typeof C[k] === 'object' ? C[k].value : C[k]) });
R.setTune(T);
C.event_p.value = 0; C.tip_p.value = 0; // 아래 확인들은 정확한 금액을 보므로 운에 딸린 것(돌발 사건 · 팁)은 끄고, 그것만 보는 확인에서 켠다
// 2026-11-19 에 들어온 것(컨디션 · 부동산 시세 · 신용등급 · 마이너스 통장 · 보증금)은 그 앞의 확인들이 보는 금액을 흔들지 않게 "예전 바탕"으로 돌려 두고,
// 맨 아래의 새 확인들이 withTune(REAL, …) 로 진짜 값을 켜서 본다. 예전 바탕 = 같은 알바를 하루에 몇 번이든 · 컨디션 없음 · 시세 그대로 · 1등급(값의 80% · 한 주 2%) · 마이너스 통장 없음 · 보증금 0
const BASE = { job_per_day: 0, cond_good_pay: 0, cond_tired_cut: 0, re_sigma: 0, re_boom: 0, re_flat: 0, re_slump: 0, credit_start: 900, cl_rate_1: 0.025, gosiwon_dep: 0, oneroom_dep: 0, jeonse_dep: 0,
  cl_limit_2: 0, cl_limit_3: 0, cl_limit_4: 0, cl_limit_5: 0, cl_limit_6: 0, cl_limit_7: 0, cl_limit_8: 0 };
const REAL = {}; for (const k in BASE) { REAL[k] = C[k].value; C[k].value = BASE[k]; }
// 2026-11-21 에 들어온 것(세상 사건 · 신용의 새 규칙 · 알바마다의 덤)도 그 앞의 확인들이 보는 금액을 흔들지 않게 꺼 두고, 맨 아래의 새 확인들이 now(…) 로 진짜 값을 켜서 본다
const OFF = { world_p: 0, credit_streak: 0, credit_age: 0, credit_use_pen: 0, credit_spend: 0, job_cafe_am: 0, job_tutor_know: 0, job_lecture_suit: 0, job_tv_promo: 0, job_advise_grade: 0 };
const NOW = {}; for (const k in OFF) { NOW[k] = C[k].value; C[k].value = OFF[k]; }
const M = 10000; let n = 0;
const withTune = (over, fn) => { const old = {}; for (const k in over) { old[k] = C[k].value; C[k].value = over[k]; } try { fn(); } finally { for (const k in old) C[k].value = old[k]; } };
const ok = (name, fn) => { try { fn(); n++; console.log('통과', name); } catch (e) { console.log('실패', name, '\n   ', e.message); process.exitCode = 1; } };
const safePerk = s => s.offer.find(id => !R.PERKS.find(p => p.id === id).aug) || s.offer[0]; // 쉬기만 하는 확인들이 일중독(쉬기 못 함)에 막히지 않게
const day = (s, f) => { while (s.slot < 3) f ? f(s) : R.doRest(s); R.endDay(s); R.nextDay(s); };
const qi = id => { const s = R.create(1); for (let i = 0; i < 60; i++) { s.quest = i; const v = R.questView(s); if (!v) return -1; if (v.id === id) return i; } return -1; }; // 그 퀘스트가 몇 번째인지

ok('새 판: 현금 0 · 서울역 · 퀘스트 1개 · 못 하는 알바는 안 보임', () => {
  const s = R.create(1, '');
  assert.equal(s.cash, 0); assert.equal(s.tier, 0); assert.equal(R.questView(s).id, 'first_job'); assert.equal(s.name, '나');
  assert.deepEqual(R.acts(s).map(a => a.id), ['flyer', 'loading', 'rest']);
  assert.equal(R.unlocked(s, 'stock'), false); assert.equal(R.buy(s, 'daejang', 100000), false);
});
ok('알바: 점수에 따라 일당 ×0.6~1.4, 체력 소모, 숙련도', () => {
  const s = R.create(1); R.doJob(s, 'flyer', 0.95); assert.equal(s.cash, Math.round(T.pay_flyer * T.mult_perfect / 1000) * 1000); assert.equal(s.hp, T.start_hp - T.hp_flyer + 10); // 첫 퀘스트 보상(삼각김밥 +10)까지
  const t = R.create(1); R.doJob(t, 'flyer', 0.1); assert.equal(t.cash, Math.round(T.pay_flyer * T.mult_miss / 1000) * 1000);
  const u = R.create(1); R.doJob(u, 'flyer', null); assert.equal(u.cash, Math.round(T.pay_flyer * T.mult_skip / 1000) * 1000);
  const v = R.create(1); v.hp = 100; v.jobs.flyer = T.skill_n1 - 1; R.doJob(v, 'flyer', 0.5); assert.equal(R.skill(v, 'flyer'), 1);
  const w = R.create(1); w.hp = 0; assert.equal(R.doJob(w, 'flyer', 1), false, '체력이 0 이면 못 한다');
  const x = R.create(1); x.hp = 5; assert.ok(R.doJob(x, 'flyer', 1), '체력이 모자라도 조금이라도 있으면 무리해서 한다'); assert.equal(x.ev.find(e => e.t === 'job').hp, 5); assert.ok(x.ev.some(e => e.t === 'collapse' || e.t === 'push_ok'));
});
ok('퀘스트는 늘 하나, 끝내면 바로 다음 것 (첫 알바 → 삼각김밥 → 오늘을 버텨라)', () => {
  const s = R.create(1); R.doJob(s, 'flyer', 0.8);
  assert.equal(R.questView(s).id, 'survive'); assert.equal(s.hp, T.start_hp - T.hp_flyer + 10);
  assert.ok(s.ev.some(e => e.t === 'quest_done') && s.ev.some(e => e.t === 'quest_new'));
});
ok('밤: 끼니 · 잠(서울역 +20) · 굶으면 체력 깎임 · 다음 날 아침', () => {
  const s = R.create(1); R.doJob(s, 'flyer', 0.8); R.doRest(s); R.doRest(s);
  const cash = s.cash, hp = s.hp; R.endDay(s);
  assert.equal(s.cash, cash - T.meal_cost); assert.equal(s.hp, Math.min(100, hp + T.sleep_station)); assert.equal(s.phase, 'night');
  R.nextDay(s); assert.equal(s.day, 2); assert.equal(s.slot, 0); assert.equal(R.questView(s).id, 'roof');
  const t = R.create(1); t.hp = 50; day(t); assert.equal(t.hp, Math.min(100, 50 + 3 * T.rest_hp_station - T.meal_skip_hp + T.sleep_station));
});
ok('주거: 찜질방(하룻밤 요금 · 주식/공부 열림) → 고시원(예치금 · 배달/은행) → 원룸(보증금 · 코인/부동산), 보증금은 돌려받는 돈이라 순자산은 그대로', () => {
  withTune(REAL, () => {
    const s = R.create(1); s.cash = 100 * M;
    assert.equal(R.move(s, 2), false); assert.ok(R.move(s, 1)); assert.ok(R.acts(s).some(a => a.id === 'store')); assert.ok(R.unlocked(s, 'stock') && R.acts(s).some(a => a.id === 'study')); assert.equal(R.unlocked(s, 'bank'), false);
    const c = s.cash, w = R.worth(s); assert.ok(R.move(s, 2)); assert.equal(s.cash, c - T.gosiwon_dep); assert.equal(s.deposit, T.gosiwon_dep); assert.equal(R.worth(s), w, '보증금은 순자산에 그대로'); assert.equal(s.lease, 'rent');
    assert.ok(R.unlocked(s, 'bank') && R.acts(s).some(a => a.id === 'delivery')); assert.equal(R.unlocked(s, 'coin'), false); assert.equal(R.levOpen(s, 1, 10 * M, 3), false);
    s.cash = 600 * M; const w2 = R.worth(s); assert.ok(R.move(s, 3)); assert.equal(s.deposit, T.oneroom_dep); assert.equal(s.cash, 600 * M + T.gosiwon_dep - T.oneroom_dep); assert.equal(R.worth(s), w2); assert.ok(R.unlocked(s, 'coin') && R.unlocked(s, 'realty'));
    assert.deepEqual(Object.keys(R.moveInfo(R.create(1), 1)).sort(), ['have', 'lease', 'need', 'ok', 'pay', 'refund', 'settle', 'week', 'why']);
    const t = R.create(1); t.cash = 100 * M; R.move(t, 1); t.tier = 0; assert.ok(R.unlocked(t, 'stock'), '한 번 연 계좌는 내려가도 그대로'); // 찜질방 요금을 못 내 서울역으로 돌아가도
  });
});
ok('고정비: 7일째 밤 청구, 입주한 날이 청구일이면 건너뜀, 연체 → 연체료, 연속 2회면 한 단계 내려가고 계좌 정리', () => {
  const s = R.create(1); s.cash = 200 * M; R.move(s, 1); R.move(s, 2);
  while (s.day < 7) day(s);
  assert.equal(R.bill(s).inDays, 0); const c = s.cash; while (s.slot < 3) R.doRest(s); R.endDay(s);
  assert.equal(s.cash, c - T.gosiwon_week); assert.equal(s.last.billed.paid, true); R.nextDay(s); // 고시원부터 끼니는 고정비에 들어 있음
  R.buy(s, 'daejang', s.cash); assert.ok(R.holdValue(s, 'daejang') > 0);
  while (s.day < 14) day(s);
  while (s.slot < 3) R.doRest(s); R.endDay(s); assert.equal(s.last.billed.paid, false); assert.equal(s.missed, 1); assert.ok(s.arrears > T.gosiwon_week); assert.equal(s.tier, 2); R.nextDay(s);
  while (s.day < 21) day(s);
  while (s.slot < 3) R.doRest(s); R.endDay(s); assert.equal(s.tier, 1); assert.equal(s.deposit, 0); assert.equal(s.hold.daejang.units, 0); assert.equal(s.arrears, 0);
  const t = R.create(1); t.cash = 200 * M; R.move(t, 1); while (t.day < 7) day(t); R.move(t, 2);
  assert.equal(R.bill(t).inDays, 0); assert.equal(R.bill(t).week, Math.round(T.gosiwon_week / 7 / 1000) * 1000); // 청구일에 입주하면 하루치만
});
ok('고정비: 맞춰 둔 현금으로 딱 내진다 (끼니가 먼저 빠져 연체되는 일 없음)', () => {
  const s = R.create(1); s.cash = 200 * M; R.move(s, 1); R.move(s, 2); while (s.day < 7) day(s);
  while (s.slot < 3) R.doRest(s); s.cash = R.bill(s).amt; R.endDay(s);
  assert.equal(s.last.billed.paid, true); assert.equal(s.cash, 0); assert.equal(s.arrears, 0);
});
ok('청구일에 위로 이사해도 살던 곳 고정비는 산 날만큼 낸다 (공짜 주 없음)', () => {
  const s = R.create(1); s.cash = 2000 * M; R.move(s, 1); R.move(s, 2); while (s.day < 7) day(s);
  const info = R.moveInfo(s, 3); assert.equal(info.settle, Math.round(T.gosiwon_week * 6 / 7 / 1000) * 1000);
  const w = R.worth(s); R.move(s, 3); assert.equal(R.worth(s), w - info.settle);
  assert.equal(R.bill(s).week, Math.round(T.oneroom_week / 7 / 1000) * 1000);
});
ok('정산 장부: 못 낸 밤과 갚은 밤 모두 "투자 손익"에 고정비가 섞이지 않는다', () => {
  const s = R.create(1); s.cash = 200 * M; R.move(s, 1); R.move(s, 2); while (s.day < 7) day(s);
  while (s.slot < 3) R.doRest(s); s.cash = 0; s.today.startWorth = R.worth(s); R.endDay(s); // 현금을 비워 못 내게 함
  assert.equal(s.last.billed.paid, false); assert.equal(s.last.invest, 0); assert.equal(s.last.worthEnd - s.last.worthStart, -s.arrears);
  assert.equal(s.last.spent, s.arrears); R.nextDay(s);
  s.cash = 500 * M; s.today.startWorth = R.worth(s); while (s.day < 14) day(s);
  while (s.slot < 3) R.doRest(s); R.endDay(s);
  assert.equal(s.last.billed.paid, true); assert.equal(s.last.invest, 0); assert.equal(s.last.spent, T.gosiwon_week); assert.equal(s.arrears, 0);
});
ok('쫓겨날 때 빚은 현금 · 주식에서 받는다 (주식에 숨겨 두고 버티기 안 됨)', () => {
  const s = R.create(1); s.cash = 300 * M; R.move(s, 1); R.move(s, 2); R.buy(s, 'daejang', s.cash);
  const w0 = R.worth(s);
  while (s.day < 14) day(s);
  while (s.slot < 3) R.doRest(s); const before = R.worth(s); R.endDay(s);
  assert.equal(s.tier, 1); assert.equal(s.arrears, 0); assert.equal(s.hold.daejang.units, 0);
  assert.ok(R.worth(s) < before - T.gosiwon_week); assert.ok(w0 > 0);
});
ok('공부는 하루 한 번 · 종목을 고르지 않는다 · 체력을 쓴다 — 사흘 안에 날 소식 가운데 하나의 방향을 알아내고, 그 소식이 뜨는 날 옆에 붙는다', () => {
  const s = R.create(4); s.tier = 2; s.hp = 50;
  const card = R.acts(s).find(a => a.id === 'study'); assert.equal(card.hp, T.study_hp); assert.equal(card.ok, true); assert.equal(card.picks, 1); assert.ok(!('assets' in card), '종목 고르기는 없다');
  const pool0 = R.studyPool(s); assert.equal(card.pool, pool0); assert.ok(pool0 > 0);
  assert.ok(R.doStudy(s)); assert.equal(s.hp, 50 - T.study_hp); assert.equal(s.slot, 1); assert.equal(R.doStudy(s), false, '하루 한 번');
  assert.equal(R.acts(s).find(a => a.id === 'study').ok, false);
  const hv = R.hintsView(s); assert.equal(hv.length, 1); assert.ok(hv[0].in >= 1 && hv[0].in <= T.news_ahead, '내일부터 사흘 안'); assert.ok(hv[0].dir === 1 || hv[0].dir === -1);
  assert.ok(['daejang', 'bank', 'buldak', 'battery', 'hantang'].includes(hv[0].asset), '보이는 종목의 것만 (고시원: 코인 · 꿀잼게임즈는 아직)'); assert.ok(hv[0].text.includes(hv[0].name));
  assert.equal(R.studyPool(s), pool0 - 1, '알아낸 것은 다시 나오지 않는다');
  const ev = s.ev.find(e => e.t === 'study'); assert.equal(ev.count, 1); assert.equal(ev.hints[0].asset, hv[0].asset);
  const w = R.create(4); w.tier = 2; w.hp = T.study_hp - 1; const c2 = R.acts(w).find(a => a.id === 'study'); assert.equal(c2.ok, false); assert.ok(c2.why); assert.equal(R.doStudy(w), false);
  let seen = 0;
  for (let seed = 1; seed < 60 && seen < 5; seed++) { // 알아낸 소식이 나는 날: 그 소식 옆에 방향이 붙고, 다른 소식에는 안 붙는다
    const t = R.create(seed); t.tier = 2; t.hp = 100; R.doStudy(t); const h = R.hintsView(t)[0]; if (!h || h.kind !== 'news') continue;
    while (t.day < h.day) { while (t.slot < 3) R.doRest(t); R.endDay(t); R.nextDay(t); }
    const mine = R.todayNews(t).filter(n => n.report !== 0);
    assert.equal(mine.length, 1); assert.equal(mine[0].asset, h.asset); assert.equal(mine[0].report, h.dir); assert.equal(mine[0].by, 'study'); seen++;
    t.hp = 100; R.doStudy(t); assert.equal(R.todayNews(t).filter(n => n.report !== 0).length, 1, '오늘 또 공부해도 오늘 소식에 붙은 것은 그대로 (공부는 내일부터의 것만 알아낸다)');
    while (t.slot < 3) R.doRest(t); R.endDay(t); assert.ok(R.hintsView(t).every(x => x.kind !== 'news' || x.in >= 1), '지난 소식의 것은 밤에 지워진다');
  }
  assert.ok(seen >= 3);
  const none = R.create(4); none.tier = 2; none.hp = 100; none.market.news = none.market.news.filter(n => n.day <= none.day); none.market.ht = { phase: 'quiet', left: 9 }; assert.equal(R.studyPool(none), 0); // 알아낼 소식이 하나도 없는 날
  assert.ok(R.doStudy(none), '알아낼 것이 없어도 공부는 된다'); assert.equal(R.hintsView(none).length, 0); assert.equal(none.know, 1); assert.ok(/새로 알아낼 소식이 없었습니다/.test(none.log[none.log.length - 1].text));
});
ok('대충 하면 숙련도가 안 오른다 (직접 한 횟수만 셈), 첫 퀘스트는 대충으로도 끝난다', () => {
  const s = R.create(1); s.hp = 100; for (let i = 0; i < 3; i++) { R.doJob(s, 'flyer', null); s.hp = 100; s.slot = 0; }
  assert.equal(R.skill(s, 'flyer'), 0); assert.ok(s.quest >= 1);
  for (let i = 0; i < T.skill_n1; i++) { R.doJob(s, 'flyer', 0.5); s.hp = 100; s.slot = 0; }
  assert.equal(R.skill(s, 'flyer'), 1);
});
ok('퀘스트 차례: 찜질방에 들어가면 바로 "첫 주식" → 사 먹기 → 고시원 → 은행(신용 보고서 열어 보기) → 공부 → 수익 실현 → 작전주. 한탕바이오를 이익 내고 팔면 작전주가 끝난다', () => {
  const s = R.create(1); R.doJob(s, 'flyer', 0.8); day(s); s.cash = 200 * M; R.move(s, 1); assert.equal(R.questView(s).id, 'first_stock', '주식 계좌가 열리면 바로 주식 퀘스트');
  R.buy(s, 'daejang', 10 * M); assert.equal(R.questView(s).id, 'meal'); assert.ok(R.eat(s, 'gukbap')); assert.equal(R.questView(s).id, 'address'); R.move(s, 2);
  assert.equal(R.questView(s).id, 'bank'); assert.equal(R.questView(s).go, 'bank'); const c0 = s.cash; assert.ok(R.seeCredit(s)); assert.equal(s.cash, c0 + T.q_bank_cash); assert.equal(R.seeCredit(s), false, '한 번만');
  assert.equal(R.questView(s).id, 'study'); s.hp = 100; R.doStudy(s); assert.equal(R.questView(s).id, 'gain'); s.market.px.daejang *= 1.8; R.sell(s, 'daejang', 1);
  assert.equal(R.questView(s).id, 'pump');
  R.buy(s, 'hantang', 100 * M); s.market.px.hantang *= 1.3; R.sell(s, 'hantang', 1);
  assert.notEqual(R.questView(s).id, 'pump'); assert.ok(s.stats.htGain >= 10 * M);
  assert.ok(!R.QUESTS.includes('credit'), '"신용을 쌓아라"(500점까지 기다리기)는 없다');
});
ok('밤 정산이 떠 있는 동안과 엔딩 뒤에는 매매 · 이사 · 계약이 안 된다, 이상한 금액은 거절', () => {
  const s = R.create(1); s.tier = 4; s.lease = 'jeonse'; s.stats.maxTier = 4; s.cash = 50000 * M; while (s.slot < 3) R.doRest(s); R.endDay(s);
  assert.equal(R.buy(s, 'daejang', 10 * M), false); assert.equal(R.levOpen(s, 1, 10 * M, 2), false); assert.equal(R.buyHouse(s), false); assert.equal(s.ended, null);
  R.nextDay(s); assert.equal(R.buy(s, 'daejang', NaN), false); assert.equal(R.levOpen(s, 1, undefined, 3), false); assert.ok(Number.isFinite(s.cash));
  assert.ok(R.buyHouse(s)); assert.equal(s.tier, R.OWN); assert.equal(s.ended, null, '첫 내 집은 엔딩이 아니다'); assert.ok(R.buy(s, 'daejang', 10 * M));
  s.tier = 8; s.cash = T.top_worth; assert.ok(R.declareTop(s)); assert.equal(R.buy(s, 'daejang', 10 * M), false); assert.equal(R.repay(s, 1), false); assert.equal(R.bizUp(s), false);
});
ok('때를 놓친 퀘스트는 건너뛰어 다음 집 퀘스트가 가려지지 않는다', () => {
  withTune({ jeonse_dep: 800 * M }, () => {
    const s = R.create(1); R.doJob(s, 'flyer', 0.8); day(s); s.cash = 4000 * M; R.move(s, 1); R.move(s, 2); R.move(s, 3);
    assert.equal(R.questView(s).id, 'bank', '은행 퀘스트는 원룸에서도 남는다 (한 번 열어 보면 끝)'); assert.ok(s.ev.some(e => e.t === 'quest_skip')); R.seeCredit(s);
    assert.equal(R.questView(s).id, 'jeonse', '원룸 전의 것(공부 · 수익 실현 · 작전주)과 레버리지(보증금이 이미 됨)를 건너뛰고 전세 퀘스트가 앞에');
    const t = R.create(1); R.doJob(t, 'flyer', 0.8); day(t); t.cash = 300 * M; R.move(t, 1); R.move(t, 2); R.move(t, 3); R.seeCredit(t);
    assert.equal(R.questView(t).id, 'lev'); t.day = 22; R.doRest(t); assert.equal(R.questView(t).id, 'lev', '날짜로는 건너뛰지 않는다 (기한 없음)');
    t.cash += 800 * M; R.doRest(t); assert.equal(R.questView(t).id, 'jeonse', '전세 보증금이 되면 레버리지 퀘스트를 건너뛴다');
  });
});
ok('기한 없음: 28일을 지나도 판이 안 끝나고, 집값은 오르지 않는다', () => {
  const s = R.create(2), p0 = R.housePrice(s); s.quest = 99;
  while (s.day < 40) { day(s); while (s.offer) R.pickPerk(s, safePerk(s)); if (s.event) R.choose(s, 'b'); }
  assert.equal(s.ended, null); assert.equal(s.day, 40); assert.equal(R.housePrice(s), p0); assert.equal(R.riseIn(s), null); assert.equal(p0, T.price_apt);
  assert.ok(!('days' in C) && !('house_growth' in C) && !('house_price' in C));
});
ok('주식: 수수료 · 실현 손익 · 평가, 코인: 배율 · 청산 · 유지비', () => {
  const s = R.create(3); s.tier = 3; s.cash = 1000 * M;
  R.buy(s, 'daejang', 100 * M); assert.ok(Math.abs(R.holdValue(s, 'daejang') - 100 * M * (1 - T.fee)) < 5);
  s.market.px.daejang *= 1.1; const c = s.cash; R.sell(s, 'daejang', 1); assert.ok(s.cash - c > 108 * M && s.stats.gain > 8 * M);
  R.levOpen(s, 1, 100 * M, 5); const e = s.lev.entry; s.market.px.coin = e * 1.1; assert.ok(Math.abs(R.levValue(s) - s.lev.margin * 1.5) < 5);
  assert.equal(R.levOpen(s, 1, 10 * M, 2), false);
  s.market.px.coin = e * 0.75; s.market.chg.coin = 0; C.c_sigma.value = 0; R.doRest(s); C.c_sigma.value = 0.05;
  assert.equal(s.lev, null); assert.equal(s.stats.liq, 1); assert.ok(s.ev.some(x => x.t === 'liq'));
});
ok('소식은 사흘 앞까지 정해져 있고 일부는 며칠 먼저 "예고"로 뜬다 — 값에는 뜬 아침에 한 번만 먼저 들어가고, 그날 오전에 참 · 거짓이 드러난다 (예고를 보고 사서는 남지 않는다)', () => {
  let leads = 0, all = 0;
  for (let seed = 1; seed <= 20; seed++) { const s = R.create(seed); assert.ok(s.market.news.some(n => n.day > 2), '모레 뒤의 소식도 이미 정해져 있다'); assert.equal(s.market.newsTo, 1 + T.news_ahead); for (const n of s.market.news) { assert.ok(n.pub >= 1 && n.pub <= n.day); all++; if (n.pub < n.day) leads++; } }
  assert.ok(leads / all > 0.1 && leads / all < 0.5, '예고의 몫 ' + (leads / all).toFixed(2));
  withTune({ d_sigma: 0, d_drift: 0, news_p_buldak: 0, news_p_daejang: 0, news_p_bank: 0, news_p_battery: 0, news_p_coin: 0, news_p_build: 0, news_p_air: 0, news_p_energy: 0, news_p_insure: 0, news_p_defense: 0, news_p_doge: 0, shock_p: 0 }, () => {
    const s = R.create(9); s.tier = 2; s.quest = 99; s.market.news = []; const pre = 0.03, mag = 0.05;
    s.market.news.push({ id: 9001, day: 3, pub: 2, asset: 'daejang', dir: 1, src: 'official', truth: true, mag, pre, head: '시험용 예고' });
    assert.equal(R.upcomingNews(s).length, 0, '아직 안 뜬 예고는 안 보인다');
    const px1 = s.market.px.daejang; day(s); // 2일째 아침: 예고가 뜬다
    assert.ok(Math.abs(s.market.px.daejang / px1 - Math.exp(pre)) < 1e-9, '뜬 아침에 믿을 만한 만큼 먼저'); assert.ok(Math.abs(s.market.gap.daejang - (Math.exp(pre) - 1)) < 1e-9);
    const up = R.upcomingNews(s); assert.equal(up.length, 1); assert.equal(up[0].in, 1); assert.equal(up[0].when, '내일'); assert.equal(up[0].head, '시험용 예고'); assert.equal(R.todayNews(s).length, 0);
    const px2 = s.market.px.daejang; day(s); // 3일째 아침: 소식의 날 — 더 들어가지 않는다
    assert.ok(Math.abs(s.market.px.daejang - px2) < 1e-6, '그날 아침에는 더 움직이지 않는다'); assert.ok(!s.market.gap.daejang); assert.equal(R.upcomingNews(s).length, 0); assert.equal(R.todayNews(s).length, 1);
    R.doRest(s); assert.ok(Math.abs(Math.log(s.market.px.daejang / px2) - (mag - pre)) < 1e-9, '오전 칸에 남은 몫(참이면 +)');
    assert.ok(Math.abs(Math.log(s.market.px.daejang / px1) - mag) < 1e-9, '이틀을 통틀어 소식의 진짜 효과 그대로');
  });
});
ok('저장 → 불러오기 뒤에도 같은 판이 이어진다 (같은 행동이면 같은 결과)', () => {
  const play = (s, k) => { for (let i = 0; i < k && !s.ended; i++) { if (s.phase === 'night') R.nextDay(s); else if (s.slot >= 3) R.endDay(s); else { const a = R.acts(s).find(x => x.kind === 'job' && x.ok); a ? R.doJob(s, a.id, 0.8) : R.doRest(s); } if (s.tier === 0 && s.cash > 5 * M) R.move(s, 1); if (s.tier === 1 && s.cash > 60 * M) R.move(s, 2); if (s.tier === 2 && s.cash > 80 * M) R.buy(s, 'buldak', 30 * M); } };
  const a = R.create(7); play(a, 40); const b = R.load(R.save(a)); play(a, 60); play(b, 60);
  assert.equal(R.worth(a), R.worth(b)); assert.equal(a.day, b.day); assert.ok(Number.isFinite(R.worth(a)));
});
ok('화면에 나오는 글에 "미래"가 없다 (규칙 · 화면 · 그림 · 미니게임 파일)', () => {
  const fs = require('fs');
  for (const f of ['rules.js', 'ui.js', 'index.html', 'config.js', 'art.js', 'minigames.js']) { const p = path.join(dir, f); if (fs.existsSync(p)) assert.ok(!/미래/.test(fs.readFileSync(p, 'utf8')), f + ' 에 "미래"'); }
});

ok('레벨: 알바 · 퀘스트 · 공부 · 이익이 경험치를 주고, 오르면 특성 셋 중 하나를 고른다 (같은 씨앗이면 같은 후보)', () => {
  const mk = () => { const s = R.create(11); s.hp = 100; R.doJob(s, 'loading', 0.95); R.doJob(s, 'flyer', 0.95); return s; };
  const a = mk(), b = mk();
  assert.ok(a.lv >= 2, 'Lv ' + a.lv); assert.ok(a.offer && a.offer.length === 3 && new Set(a.offer).size === 3);
  assert.deepEqual(a.offer, b.offer); assert.ok(a.ev.some(e => e.t === 'level') && a.ev.some(e => e.t === 'offer'));
  assert.equal(R.offerView(a).length, 3); assert.ok(R.offerView(a).every(p => p.name && p.desc && p.icon));
  const id = a.offer[0]; assert.equal(R.pickPerk(a, 'nope'), false); assert.ok(R.pickPerk(a, id)); assert.equal(R.perk(a, id), 1); assert.equal(a.offer, null);
  const c = R.load(R.save(a)); assert.equal(R.perk(c, id), 1); assert.equal(c.lv, a.lv);
  assert.ok(R.PERKS.length >= 10);
  const x = R.create(1), x0 = x.xp + x.lv * 1000; x.tier = 2; R.doStudy(x, 'buldak'); assert.ok(x.xp + x.lv * 1000 > x0);
});
ok('특성 14개가 저마다 규칙을 바꾼다', () => {
  const P = id => { const s = R.create(3); s.tier = 3; s.cash = 1000 * M; s.perks[id] = 1; return s; }, base = () => { const s = R.create(3); s.tier = 3; s.cash = 1000 * M; return s; };
  assert.equal(R.hpMax(P('iron')), 100 + T.perk_iron);
  assert.equal(R.sleepGain(P('sleep')), R.sleepGain(base()) + T.perk_sleep);
  const pay = s => R.acts(s).find(a => a.id === 'flyer').pay; assert.equal(pay(P('hustle')), Math.round(T.pay_flyer * (1 + T.perk_hustle) / 1000) * 1000);
  { const a = base(), b = P('hands'); const sc = T.grade_good - T.perk_hands / 2; R.doJob(a, 'flyer', sc); R.doJob(b, 'flyer', sc); assert.ok(b.cash > a.cash, '금손'); } // 잘함 기준 바로 아래 점수: 금손이면 넘는다
  { const a = base(), b = P('lazy'); R.doJob(a, 'flyer', null); R.doJob(b, 'flyer', null); assert.equal(b.cash - a.cash, Math.round(T.pay_flyer * T.perk_lazy / 1000) * 1000); }
  { const a = base(), b = P('streak'); for (const s of [a, b]) { s.hp = 100; R.doJob(s, 'flyer', 0.8); s.slot = 0; s.cash = 0; R.doJob(s, 'flyer', 0.8); } assert.ok(b.cash > a.cash, '리듬'); }
  assert.equal(R.mealCost(P('thrift')), Math.round(T.meal_cost * (1 - T.perk_thrift) / 1000) * 1000); assert.ok(R.weekCost(P('thrift')) < R.weekCost(base())); assert.ok(R.saunaCost(P('thrift')) <= R.saunaCost(base()));
  { const s = P('early'); s.hp = 10; while (s.slot < 3) R.doRest(s); R.endDay(s); const h = s.hp; R.nextDay(s); assert.equal(s.hp, Math.min(R.hpMax(s), h + T.perk_early)); }
  { const s = R.create(1); s.perks.quester = 1; R.doJob(s, 'flyer', 0.5); day(s); assert.ok(s.today.income.concat(s.last ? s.last.income : []).some(r => r.label === '퀘스트 보상' && r.amt === Math.round(T.q_survive_cash * (1 + T.perk_quest) / 1000) * 1000)); }
  assert.equal(R.housePrice(P('legs')), Math.round(T.price_apt * (1 - T.perk_legs) / 10000) * 10000); assert.ok(R.homePrice(P('legs'), 7) < R.homePrice(base(), 7)); assert.ok(R.bizView(P('legs')).next.cost < R.bizView(base()).next.cost);
  assert.ok(Math.abs(R.studyAcc(P('sense')) - (T.study_acc + T.perk_sense)) < 1e-9);
  { const a = base(), b = P('vip'); R.buy(a, 'daejang', 100 * M); R.buy(b, 'daejang', 100 * M); assert.ok(R.holdValue(b, 'daejang') > R.holdValue(a, 'daejang')); }
  { let hit = 0; for (let seed = 1; seed < 12; seed++) { const s = R.create(seed); s.tier = 2; s.perks.tipster = 1; while (s.slot < 3) R.doRest(s); R.endDay(s); R.nextDay(s); const news = R.todayNews(s).filter(x => x.asset !== 'coin'); if (news.length) { assert.equal(news.filter(x => x.report !== 0).length, 1); hit++; } } assert.ok(hit > 3); } // 고시원에서는 코인 소식은 귀띔하지 않는다
  { const s = P('guts'); R.levOpen(s, 1, 100 * M, 5); const e = s.lev.entry; s.market.px.coin = e * 0.7; s.market.chg.coin = 0; const c = s.cash; withTune({ c_sigma: 0 }, () => R.doRest(s)); assert.equal(s.lev, null); assert.equal(s.cash, c + Math.round(100 * M * T.perk_guts)); assert.equal(s.gutsUsed, true); }
});
ok('돌발 사건: 16개 모두 두 선택지가 끝까지 돌고, 돈이 음수가 되거나 숫자가 깨지지 않는다', () => {
  assert.ok(R.EVENTS.length >= 14);
  for (const e of R.EVENTS) for (const k of ['a', 'b']) for (let seed = 1; seed <= 6; seed++) {
    const s = R.create(seed); s.tier = e.tier[1]; s.cash = 100 * M * R.scale(s); s.hp = 50; s.day = 3; s.event = e.id; s.ev.length = 0;
    const v = R.eventView(s); assert.ok(v && v.title && v.text && v.icon && v.a.label && v.b.label, e.id); assert.equal(v.b.cost, 0, e.id + ' 의 둘째 선택은 공짜여야 함');
    assert.equal(R.canAct(s), false); assert.equal(R.doRest(s), false);
    assert.ok(R.choose(s, k), e.id + k); assert.equal(s.event, null); assert.ok(s.evSeen.includes(e.id));
    if (s.den) { assert.equal(R.canAct(s), false, '도박장이 열려 있는 동안은 칸을 못 씀'); assert.ok(R.denLeave(s)); }
    const d = s.ev.find(x => x.t === 'event_done'); assert.ok(d && d.text && d.text.length > 3, e.id + k);
    assert.ok(Number.isFinite(s.cash) && s.cash >= 0 && Number.isFinite(s.hp) && s.hp >= 0 && s.hp <= R.hpMax(s) && Number.isFinite(R.worth(s)), e.id + k);
    assert.ok(!/미래/.test(JSON.stringify([v, d])), e.id);
    assert.ok(R.canAct(s));
  }
  const poor = R.create(1); poor.event = 'wrench'; poor.tier = 3; poor.cash = 1000; assert.equal(R.eventView(poor).a.ok, false); assert.equal(R.choose(poor, 'a'), false); assert.ok(R.choose(poor, 'b'));
});
ok('돌발 사건: 3일째부터 하루에 많아야 하나, 주거에 맞는 것만, 한 판에서 되풀이되지 않는다 (친구의 전화만 다시 옴)', () => {
  withTune({ event_p: 1 }, () => {
    const s = R.create(5), seen = []; assert.equal(s.event, null);
    while (s.day < 28) {
      while (s.offer) R.pickPerk(s, safePerk(s)); // 특성을 고르지 않고 두면 그 아침에는 사건이 뜨지 않는다
      if (s.event) { const e = R.EVENTS.find(x => x.id === s.event); assert.ok(s.tier >= e.tier[0] && s.tier <= e.tier[1], e.id + ' @tier ' + s.tier); if (!e.again) assert.ok(!seen.includes(e.id)); seen.push(e.id); assert.ok(s.day >= T.event_from); R.choose(s, 'b'); assert.equal(s.event, null); }
      if (s.day === 4 && s.tier === 0) { s.cash += 150 * M; R.move(s, 1); R.move(s, 2); } if (s.day === 12 && s.tier === 2) { s.cash += 600 * M; R.move(s, 3); }
      while (s.slot < 3) R.doRest(s); R.endDay(s); R.nextDay(s);
    }
    assert.ok(new Set(seen).size >= 10, '본 사건 ' + new Set(seen).size);
  });
});
ok('콤보: 잘함 이상이면 쌓여 일당이 오르고, 보통은 유지, 실수 · 대충은 끊긴다. 완벽이면 팁이 붙기도 한다', () => {
  const s = R.create(2); s.hp = 100;
  R.doJob(s, 'flyer', 0.8); assert.equal(s.combo, 1); const c1 = s.cash; s.slot = 0;
  R.doJob(s, 'flyer', 0.8); assert.equal(s.combo, 2); assert.equal(s.cash - c1, Math.round(T.pay_flyer * T.mult_good * (1 + T.combo_bonus) / 1000) * 1000); s.slot = 0;
  R.doJob(s, 'flyer', 0.5); assert.equal(s.combo, 2); s.slot = 0;
  R.doJob(s, 'flyer', 0.1); assert.equal(s.combo, 0); s.slot = 0; s.hp = 100;
  R.doJob(s, 'flyer', 0.95); assert.equal(s.combo, 1); s.slot = 0; R.doJob(s, 'flyer', null); assert.equal(s.combo, 0);
  const t = R.create(2); for (let i = 0; i < 14; i++) { t.slot = 0; t.hp = 100; R.doJob(t, 'flyer', 0.8); } assert.equal(t.combo, T.combo_max); assert.equal(t.stats.comboBest, T.combo_max);
  withTune({ tip_p: 1 }, () => { const u = R.create(2); R.doJob(u, 'flyer', 0.95); const tip = u.ev.find(e => e.t === 'tip'); assert.ok(tip && tip.amt >= T.tip_min && tip.amt <= T.tip_max); assert.ok(u.today.income.some(r => r.label === '팁')); });
  withTune({ tip_p: 1 }, () => { const u = R.create(2); R.doJob(u, 'flyer', 0.8); assert.ok(!u.ev.some(e => e.t === 'tip')); });
});
ok('일하는 동안: 투자를 들고 칸을 쓰면 그 칸에 움직인 만큼이 사건으로 나온다', () => {
  const s = R.create(4); s.tier = 2; s.cash = 300 * M; R.buy(s, 'buldak', 200 * M); s.ev.length = 0; const v0 = R.invested(s);
  R.doJob(s, 'flyer', 0.8); const w = s.ev.find(e => e.t === 'while'); assert.ok(w); assert.equal(w.delta, Math.round(R.invested(s) - v0));
  const t = R.create(4); R.doJob(t, 'flyer', 0.8); assert.ok(!t.ev.some(e => e.t === 'while'));
});
ok('업적: 24개, 조건이 되면 한 번만 얻는다 (첫 일당 · 수업료 · 내 집 마련)', () => {
  assert.ok(R.achList().length >= 18); assert.ok(R.achList().every(a => a.name && a.hint && a.icon));
  const s = R.create(1); R.doJob(s, 'flyer', 0.8); assert.ok(s.ach.includes('first_pay')); assert.equal(s.ev.filter(e => e.t === 'ach' && e.id === 'first_pay').length, 1);
  s.slot = 0; s.hp = 100; s.ev.length = 0; R.doJob(s, 'flyer', 0.8); assert.ok(!s.ev.some(e => e.t === 'ach' && e.id === 'first_pay'));
  const l = R.create(3); l.tier = 3; l.cash = 500 * M; R.levOpen(l, 1, 100 * M, 5); l.market.px.coin = l.lev.entry * 0.7; l.market.chg.coin = 0; withTune({ c_sigma: 0 }, () => R.doRest(l)); assert.ok(l.ach.includes('liq'));
  const h = R.create(1); h.tier = 4; h.lease = 'jeonse'; h.stats.maxTier = 4; h.cash = 40000 * M; assert.ok(R.buyHouse(h)); assert.ok(h.ach.includes('home') && h.ach.includes('rankS')); assert.ok(!h.ach.includes('apt'), '대출 없이 샀으면 영끌은 아니다');
});
ok('판 코드: 같은 코드면 같은 판이고, 내가 뭘 하든 시세는 같다. 결과 카드에 코드가 들어간다', () => {
  for (const seed of [1, 37, 4821, 1679615]) assert.equal(R.seedOf(R.codeOf(seed)), seed);
  assert.equal(R.seedOf('ss-00a5'), R.seedOf('SS-00A5')); assert.equal(R.seedOf('00A5'), R.seedOf('SS-00A5')); assert.equal(R.seedOf('???'), 0);
  assert.ok(R.dailySeed(2026, 11, 13) > 0); assert.equal(R.dailySeed(2026, 11, 13), R.dailySeed(2026, 11, 13)); assert.notEqual(R.dailySeed(2026, 11, 13), R.dailySeed(2026, 11, 14));
  withTune({ event_p: 1, tip_p: 1 }, () => {
    const a = R.create(R.seedOf('SS-0Z9K')), b = R.create(R.seedOf('SS-0Z9K'));
    assert.deepEqual(a.market.px, b.market.px); assert.deepEqual(a.market.news, b.market.news);
    a.tier = 2; b.tier = 2; a.hp = b.hp = 1000;
    for (let d = 0; d < 6; d++) { // a 는 공부 · 알바 · 사건 선택, b 는 쉬기만
      for (const s of [a, b]) if (s.event) R.choose(s, s === a ? 'a' : 'b');
      R.doStudy(a); R.doJob(a, 'flyer', 0.95); R.doJob(a, 'flyer', null); for (let i = 0; i < 3; i++) R.doRest(b);
      R.endDay(a); R.endDay(b); R.nextDay(a); R.nextDay(b);
    }
    assert.deepEqual(a.market.px, b.market.px, '행동에 따라 시세가 달라짐'); assert.deepEqual(a.market.news.map(n => n.head + n.truth), b.market.news.map(n => n.head + n.truth));
  });
  const h = R.create(R.seedOf('SS-00A5'), '동여'); h.tier = 4; h.lease = 'jeonse'; h.stats.maxTier = 4; h.cash = 40000 * M; assert.ok(R.buyHouse(h)); const card = R.resultCard(h);
  assert.ok(/1막 끝 · 내 집 마련 · S등급/.test(card) && /동여/.test(card) && /판 코드 SS-00A5/.test(card) && card.split('\n').length === 4, card);
  h.tier = 8; h.cash = T.top_worth; R.declareTop(h); const end = R.resultCard(h); assert.ok(/서울역의 전설 · S등급/.test(end) && /판 코드 SS-00A5/.test(end) && end.split('\n').length === 4, end);
  assert.ok(/1막 끝/.test(R.resultCard(h, 'act1'))); assert.equal(R.resultCard(R.create(2)), '');
});
ok('예전 저장(레벨 · 사건이 없던 때)도 불러와서 이어 할 수 있다', () => {
  const s = R.create(9); R.doJob(s, 'flyer', 0.8); const o = JSON.parse(R.save(s));
  for (const k of ['lv', 'xp', 'perks', 'offer', 'picks', 'combo', 'buff', 'event', 'evSeen', 'ach', 'hpBonus', 'gutsUsed', 'rng3']) delete o[k];
  delete o.market.brief; const t = R.load(JSON.stringify(o)); assert.ok(t); assert.equal(t.lv, 1);
  R.doJob(t, 'flyer', 0.8); R.doRest(t); R.endDay(t); R.nextDay(t); assert.equal(t.day, 2); assert.ok(Number.isFinite(R.worth(t)));
});
ok('최대 체력: 쉬기 · 잠 · 보상이 최대 체력(특성 · 검진 포함)을 넘지 않는다', () => {
  const s = R.create(1); s.perks.iron = 1; s.hpBonus = 5; s.hp = 118; R.doRest(s); assert.equal(s.hp, 100 + T.perk_iron + 5);
  const t = R.create(1); t.cash = 10 * M; t.hp = 99; R.doRest(t); assert.equal(t.hp, 100); while (t.slot < 3) R.doRest(t); R.endDay(t); assert.equal(t.hp, 100);
});
ok('사건의 뒷일: 대타는 다음 알바 한 번만 1.5배, 코골이를 참으면 그날 밤 덜 회복, 방송을 믿으면 한탕바이오가 사진다', () => {
  const a = R.create(1); a.tier = 1; a.quest = 99; a.event = 'swap'; R.choose(a, 'a'); a.hp = 100; R.doJob(a, 'flyer', 0.5); assert.equal(a.cash, Math.round(T.pay_flyer * 1.5 / 1000) * 1000); // 퀘스트 보상이 섞이지 않게 퀘스트는 끝난 것으로
  const c0 = a.cash; R.doJob(a, 'flyer', 0.5); assert.equal(a.cash - c0, T.pay_flyer);
  const b = R.create(1); b.tier = 2; b.day = 3; b.movedDay = 1; b.hp = 10; b.event = 'snore'; R.choose(b, 'b'); while (b.slot < 3) R.doRest(b); const h = b.hp; R.endDay(b); assert.equal(b.hp, Math.min(100, h + T.sleep_gosiwon - T.ev_sleep_pen)); assert.ok(!b.buff.sleepPen);
  const c = R.create(1); c.tier = 2; c.day = 3; c.cash = 50 * M; c.event = 'play'; R.choose(c, 'a'); assert.ok(R.holdValue(c, 'hantang') > 19 * M); assert.ok(c.cash >= 30 * M && c.cash < 30 * M + c.market.px.hantang * 1.01, '주 단위로 산다'); assert.equal(c.hold.hantang.units % 1, 0);
});
ok('결과 카드에 순자산이 있고, 큰 씨앗도 판 코드로 다시 열 수 있다', () => {
  const h = R.create(77, '동여'); h.tier = 4; h.lease = 'jeonse'; h.stats.maxTier = 4; h.cash = 40000 * M; assert.ok(R.buyHouse(h)); assert.ok(/순자산 400,000,000원/.test(R.resultCard(h)), R.resultCard(h));
  const big = R.create(1679616 + 365); assert.equal(R.seedOf(R.codeOf(big.seed)), big.seed); assert.deepEqual(R.create(R.seedOf(R.codeOf(big.seed))).market.px, big.market.px);
});
ok('복권은 남는 장사가 아니고 찜질방부터 나온다, 단골의 공짜 귀띔은 그날 공부를 막지 않고 공부해도 그대로 남는다', () => {
  let net = 0; const N = 4000;
  for (let seed = 1; seed <= N; seed++) { const s = R.create(seed); s.tier = 1; s.day = 3; s.cash = 10 * M; s.event = 'ticket'; R.choose(s, 'a'); net += s.cash - 10 * M; }
  assert.ok(net / N <= 0, '한 장당 평균 ' + Math.round(net / N)); assert.equal(R.EVENTS.find(e => e.id === 'ticket').tier[0], 1);
  let hit = 0;
  for (let seed = 1; seed < 60 && !hit; seed++) {
    const s = R.create(seed); s.tier = 2; s.hp = 100; s.event = 'regular'; R.choose(s, 'a'); if (!R.hintsView(s).length) continue;
    hit = 1; assert.equal(R.hintsView(s).length, 1); assert.equal(R.acts(s).find(a => a.id === 'study').ok, true, '공짜 귀띔은 그날 공부를 막지 않는다');
    const before = JSON.stringify(R.hintsView(s)[0]), pool = R.studyPool(s); assert.ok(R.doStudy(s)); const hv = R.hintsView(s);
    assert.ok(hv.some(h => JSON.stringify(h) === before), '공부해도 이미 얻은 귀띔은 그대로'); assert.equal(hv.length, 1 + Math.min(1, pool)); assert.equal(R.doStudy(s), false, '하루 한 번');
  }
  assert.ok(hit);
});
ok('돌발 사건은 조용한 아침에만: 퀘스트가 끝나거나 특성을 고르는 아침에는 뜨지 않는다', () => {
  const night = s => { while (s.slot < 3) R.doRest(s); R.endDay(s); R.nextDay(s); };
  withTune({ event_p: 1, event_from: 2 }, () => {
    const s = R.create(5); R.doJob(s, 'flyer', 0.5); while (s.offer) R.pickPerk(s, safePerk(s));
    night(s); assert.equal(s.day, 2); assert.equal(s.quest, 2, '밤을 넘겨 "오늘을 버텨라"가 끝남'); assert.equal(s.event, null, '퀘스트가 끝난 아침');
    night(s); assert.equal(s.day, 3); assert.equal(s.offer, null); assert.ok(s.event, '조용한 아침에는 뜬다'); R.choose(s, 'b'); while (s.offer) R.pickPerk(s, safePerk(s));
    s.xp = T.lv_base + T.lv_step * (s.lv - 1) - 1; night(s); assert.ok(s.offer, '밤에 레벨이 올라 특성을 고를 차례'); assert.equal(s.event, null, '특성을 고르는 아침');
  });
  withTune({ event_p: 1 }, () => { const s = R.create(5); s.quest = 99; night(s); assert.equal(s.event, null, T.event_from + '일째 전'); });
});
ok('돌발 사건의 결과는 바뀐 것을 숫자로 알려 준다 (현금 · 체력 · 경험치 · 최대 체력 · 잠)', () => {
  const run = (id, k, tier, set) => { const s = R.create(3); s.tier = tier; s.day = 5; s.quest = 99; s.cash = 10 * M; s.hp = 50; if (set) set(s); s.event = id; s.ev.length = 0; assert.ok(R.choose(s, k)); return s.ev.find(e => e.t === 'event_done').fx; };
  assert.deepEqual(run('purse', 'b', 0), { cash: 30000, hp: -6, xp: 0, hpMax: 0, nights: 0 });
  assert.deepEqual(run('cat', 'a', 0), { cash: -3000, hp: 3, xp: 15, hpMax: 0, nights: 0 });
  assert.deepEqual(run('snore', 'b', 2), { cash: 0, hp: 0, xp: 0, hpMax: 0, nights: 1 });
  assert.deepEqual(run('wrench', 'b', 3), { cash: 0, hp: 0, xp: 0, hpMax: 0, nights: 3 });
  assert.deepEqual(run('clinic', 'a', 2), { cash: -30000, hp: 5, xp: 0, hpMax: 5, nights: 0 });
  assert.equal(run('soup', 'a', 0, s => { s.hp = R.hpMax(s) - 4; }).hp, 4, '최대 체력에서 잘린 만큼만');
});
ok('직접 하면 실수해도 "대충"보다 덜 받지 않는다 (해 보는 것이 손해가 아니다)', () => {
  const pay = (score, lazy) => { const s = R.create(4); s.quest = 99; if (lazy) s.perks.lazy = lazy; R.doJob(s, 'flyer', score); return s.cash; };
  assert.ok(pay(0.1) >= pay(null), '실수 ' + pay(0.1) + ' · 대충 ' + pay(null)); assert.ok(pay(0.5) > pay(null)); assert.ok(T.mult_miss >= T.mult_skip);
  for (const lazy of [1, 2]) { assert.ok(pay(0.1, lazy) >= pay(null, lazy), '요령 ' + lazy + ': 실수 ' + pay(0.1, lazy) + ' · 대충 ' + pay(null, lazy)); assert.ok(pay(0.5, lazy) >= pay(null, lazy)); } // 특성 '요령'으로 대충이 올라도
});

// ── iteration 3 ─────────────────────────────────────────────
const den = s => { s.event = 'den'; R.choose(s, 'a'); }; // 친구의 전화 → 간다
ok('돈 표기: won 은 1,234,000원, num 은 원 없이, 음수는 − 를 앞에', () => {
  assert.equal(R.won(1234000), '1,234,000원'); assert.equal(R.num(1234000), '1,234,000'); assert.equal(R.won(0), '0원'); assert.equal(R.num(999), '999');
  assert.equal(R.won(-50000), '−50,000원'); assert.equal(R.num(-1234567.6), '−1,234,568'); assert.equal(R.won(31000000), '31,000,000원');
  const fs = require('fs'), src = fs.readFileSync(path.join(dir, 'rules.js'), 'utf8').replace(/\/\/.*$/gm, '');
  const left = (src.match(/'[^'\n]*\d만[ 원이을과\.'][^'\n]*'/g) || []).filter(x => !/구독자 \d만/.test(x)); // 구독자 수는 돈이 아님
  assert.deepEqual(left, [], '규칙 글에 "5만" 같은 손글씨 금액이 남음');
});
ok('잠으로 다 안 찬다(셋방): 밤 회복 12 · 22 · 30 · 40, 원룸까지는 무거운 알바 셋을 잠만으로 못 메움', () => {
  const s = R.create(1);
  assert.deepEqual([0, 1, 2, 3].map(t => { s.tier = t; return R.sleepGain(s); }), [T.sleep_station, T.sleep_sauna, T.sleep_gosiwon, T.sleep_oneroom]);
  assert.deepEqual([T.sleep_station, T.sleep_sauna, T.sleep_gosiwon, T.sleep_oneroom], [12, 22, 30, 40]); assert.equal(T.perk_sleep, 8);
  for (const k of ['sleep_station', 'sleep_sauna', 'sleep_gosiwon', 'sleep_oneroom']) assert.ok(3 * Math.min(T.hp_loading, T.hp_delivery) > T[k], k);
  const o = R.create(1); o.tier = 3; o.movedDay = 1; o.cash = 1000 * M; o.hp = 100; o.quest = 99; // 원룸에서 매일 배달 셋을 시도하면 사흘 안에 체력이 모자란 칸이 생긴다
  let blocked = 0; for (let d = 0; d < 3; d++) { for (let i = 0; i < 3; i++) { if (!R.acts(o).find(a => a.id === 'delivery').ok) { blocked++; R.doRest(o); } else R.doJob(o, 'delivery', 0.8); } R.endDay(o); R.nextDay(o); while (o.offer) R.pickPerk(o, safePerk(o)); if (o.event) R.choose(o, 'b'); }
  assert.ok(blocked > 0);
});
ok('입주는 보증금: 모자라면 거절하고 이유를 알려 준다, 돌려받을 보증금이 보태지고, 주식으로 든 돈은 팔아야 쳐 준다. 원룸은 월세뿐이고 전세는 그다음 칸이다', () => {
  withTune(REAL, () => {
    const s = R.create(1); s.cash = 30 * M; R.move(s, 1); s.ev.length = 0;
    const i = R.moveInfo(s, 2); assert.equal(i.ok, false); assert.equal(i.need, T.gosiwon_dep); assert.equal(i.have, s.cash); assert.ok(/^예치금 500,000원에 200,000원 모자랍니다/.test(i.why), i.why); // 고시원은 "예치금", 원룸부터 "보증금"
    assert.equal(R.move(s, 2), false); const d = s.ev.find(e => e.t === 'deny'); assert.ok(d && /예치금/.test(d.why)); assert.equal(s.tier, 1);
    const t = R.create(1); t.cash = 60 * M; R.move(t, 1); assert.ok(R.move(t, 2)); t.cash = T.oneroom_dep - T.gosiwon_dep; // 고시원 예치금을 돌려받아 딱 맞는다
    const it = R.moveInfo(t, 3); assert.ok(it.ok, it.why); assert.equal(it.refund, T.gosiwon_dep); assert.equal(it.lease, 'rent'); assert.ok(R.move(t, 3)); assert.equal(t.cash, 0); assert.equal(t.deposit, T.oneroom_dep);
    const u = R.create(1); u.cash = 60 * M; R.move(u, 1); R.move(u, 2); u.cash = 10 * M; u.hold.daejang.units = 1000; u.hold.daejang.cost = 1;
    const iu = R.moveInfo(u, 3); assert.equal(iu.ok, false); assert.ok(/투자한 돈은 팔아야/.test(iu.why), iu.why);
    const v = R.create(1); v.cash = 400 * M; R.move(v, 1); R.move(v, 2); R.move(v, 3); assert.equal(R.leaseOf(v), 'rent'); assert.equal(R.weekCost(v), T.oneroom_week); assert.deepEqual(R.HOMES[3].lease, ['rent'], '원룸 전세는 없다');
    // 원룸 → 전세: 원룸 보증금을 돌려받아 보태고 차이만큼만 더 든다. 월세가 없어 주 고정비가 준다
    v.cash = T.jeonse_dep - T.oneroom_dep - 1; assert.equal(R.moveInfo(v, 4).ok, false); assert.ok(/^전세 보증금/.test(R.moveInfo(v, 4).why), R.moveInfo(v, 4).why); v.cash += 1; const w = R.worth(v), sc0 = v.credit;
    const iv = R.moveInfo(v, 4); assert.ok(iv.ok); assert.equal(iv.lease, 'jeonse'); assert.equal(iv.refund, T.oneroom_dep); assert.equal(iv.week, T.jeonse_week);
    assert.ok(R.move(v, 4)); assert.equal(v.tier, 4); assert.equal(R.leaseOf(v), 'jeonse'); assert.equal(v.deposit, T.jeonse_dep); assert.equal(v.cash, 0); assert.equal(R.worth(v), w, '보증금은 순자산에 그대로'); assert.equal(R.weekCost(v), T.jeonse_week); assert.equal(v.stats.jeonse, 1);
    assert.equal(v.credit, sc0 + T.credit_contract, '전세 계약은 신용에 보탬'); assert.ok(T.jeonse_week < T.oneroom_week, '월세가 없어 덜 나간다'); assert.ok(R.bizView(v).next.needTier === 4, '가게는 전세부터');
    assert.equal(R.moveInfo(v, 5).ok, false, '아파트는 이사가 아니라 사는 것'); assert.equal(R.move(v, 5), false);
    const x = R.create(1); x.cash = 2000 * M; R.move(x, 1); R.move(x, 2); assert.equal(R.move(x, 4), false, '한 칸씩만 올라간다'); assert.equal(x.tier, 2);
  });
});
ok('초반 고정비는 가볍다: 고시원 주 300,000원 · 원룸 주 600,000원 (2026-11-25 "고정비 초반에 너무 많음"), 전세는 월세가 없어 원룸보다 덜 나간다', () => {
  assert.equal(REAL.gosiwon_dep, 500000); assert.equal(T.gosiwon_week, 300000); assert.equal(T.oneroom_week, 600000); assert.ok(T.jeonse_week <= T.oneroom_week && T.jeonse_week > 0);
  assert.ok(!('gosiwon_deposit' in C) && !('oneroom_deposit' in C) && !('oneroom_jeonse' in C) && !('price_home' in C) && !('week_home' in C));
});
ok('예전 저장(v1, 보증금 있던 때)을 불러오면 보증금을 현금으로 돌려주고 새 칸을 채운다', () => {
  const s = R.create(9); s.cash = 100 * M; R.move(s, 1); R.move(s, 2); const o = JSON.parse(R.save(s));
  o.v = 1; o.deposit = 150 * M; o.cash = 20 * M; for (const k of ['den', 'evDay']) delete o[k]; delete o.market.shocks;
  const w1 = Math.round(o.cash + o.deposit);
  const t = R.load(JSON.stringify(o)); assert.ok(t); assert.equal(t.v, 6); assert.equal(t.deposit, 0); assert.equal(t.cash, 20 * M + 150 * M);
  assert.equal(R.worth(t), w1); assert.equal(t.den, null); assert.deepEqual(t.evDay, {}); assert.deepEqual(t.market.shocks, []);
  assert.ok(t.ev.some(e => e.t === 'sys' && /보증금/.test(e.text)));
  R.doJob(t, 'flyer', 0.8); R.doRest(t); R.doRest(t); R.endDay(t); R.nextDay(t); assert.ok(Number.isFinite(R.worth(t)));
  assert.equal(JSON.parse(R.save(t)).v, 6); assert.equal(R.load(JSON.stringify(Object.assign(o, { v: 7 }))), null);
});
ok('속보: 같은 씨앗이면 같은 속보, 내가 뭘 하든 같다 (공부 리포트에는 안 나옴)', () => {
  withTune({ shock_p: 1, event_p: 1 }, () => {
    const a = R.create(R.seedOf('SS-0Z9K')), b = R.create(R.seedOf('SS-0Z9K')), seenA = [], seenB = [];
    a.tier = 2; b.tier = 2; a.hp = b.hp = 1000;
    for (let d = 0; d < 14; d++) {
      for (const s of [a, b]) { if (s.event) R.choose(s, s === a ? 'a' : 'b'); if (s.den) { R.denBet(s, T.den_bet_1, 'odd'); R.denLeave(s); } while (s.offer) R.pickPerk(s, safePerk(s)); }
      R.doStudy(a); assert.ok(R.hintsView(a).every(h => h.kind === 'news' || h.kind === 'ht'), '공부로는 속보가 안 보인다');
      R.doJob(a, 'flyer', 0.95); R.doJob(a, 'flyer', null); for (let i = 0; i < 3; i++) R.doRest(b);
      seenA.push(...a.market.shocks.map(k => JSON.stringify(k))); seenB.push(...b.market.shocks.map(k => JSON.stringify(k)));
      R.endDay(a); R.endDay(b); R.nextDay(a); R.nextDay(b);
    }
    assert.ok(seenA.length > 0, '속보가 하나도 없음'); assert.deepEqual(seenA, seenB); assert.deepEqual(a.market.px, b.market.px);
    assert.ok(a.market.shocks.every(k => k.day >= T.shock_from && k.slot >= 0 && k.slot <= 2 && R.SHOCKS.some(x => x.head === k.head)));
    const log = a.market.shockLog; assert.ok(log.length >= 8 && log.length <= T.shock_norepeat, '속보 기록 ' + log.length); assert.equal(new Set(log).size, log.length, '같은 머리글의 속보가 되풀이됨: ' + log.join(' / ')); // 2026-11-25 "돌발 이벤트가 너무 중복이 많음 - 대장전자 사생활 관련"
    assert.ok(R.SHOCKS.length >= 30); for (const id of ['daejang', 'bank', 'buldak']) assert.ok(R.SHOCKS.filter(k => k.asset === id).length >= 3, id + ' 속보 가짓수'); // 찜질방에서 보이는 종목도 머리글이 셋 넘게
  });
  const fresh = R.create(3); assert.ok(fresh.market.shocks.every(k => k.day >= T.shock_from)); // 첫 주에는 없음
});
ok('속보가 그 칸에 든 종목 값을 바꾸고, 내가 들고 있으면 손익과 함께 알린다', () => {
  withTune({ d_sigma: 0, d_drift: 0 }, () => {
    const s = R.create(3); s.tier = 2; s.cash = 100 * M; s.quest = 99; R.buy(s, 'daejang', 100 * M); s.ev.length = 0; s.market.news = []; // 소식의 움직임이 섞이지 않게
    s.market.shocks.push({ id: 999, day: s.day, slot: s.slot, asset: 'daejang', pct: -0.12, head: '대장전자 회장 사생활 폭로' });
    const p0 = s.market.px.daejang, v0 = R.holdValue(s, 'daejang'); R.doRest(s);
    assert.ok(Math.abs(s.market.px.daejang / p0 - 0.88) < 1e-9, String(s.market.px.daejang / p0));
    const e = s.ev.find(x => x.t === 'shock'); assert.ok(e && e.held && e.asset === 'daejang' && e.name === '대장전자' && e.pct === -0.12 && e.head);
    assert.equal(e.delta, Math.round(R.holdValue(s, 'daejang') - v0)); assert.ok(e.delta < 0); assert.ok(s.ev.some(x => x.t === 'sys' && /속보/.test(x.text)));
    const t = R.create(3); t.tier = 2; t.ev.length = 0; t.market.shocks.push({ id: 998, day: t.day, slot: t.slot, asset: 'buldak', pct: 0.18, head: 'x' }); R.doRest(t);
    const f = t.ev.find(x => x.t === 'shock'); assert.ok(f && !f.held && f.delta === 0);
    const u = R.create(3); u.ev.length = 0; u.market.shocks.push({ id: 997, day: u.day, slot: u.slot, asset: 'daejang', pct: -0.12, head: 'x' }); R.doRest(u);
    assert.ok(!u.ev.some(x => x.t === 'shock'), '계좌가 없을 때는 알리지 않음');
  });
});
ok('양날 특성 4종: 얻는 것과 못 하는 것 (막히면 이유가 뜬다)', () => {
  const P = id => { const s = R.create(3); s.tier = 3; s.cash = 1000 * M; s.quest = 99; if (id) s.perks[id] = 1; return s; };
  const denied = s => (s.ev.filter(e => e.t === 'deny').pop() || {}).why || '';
  const levGain = id => { const s = P(id); R.levOpen(s, 1, 100 * M, 3); s.market.px.coin = s.lev.entry * 1.1; const c = s.cash; R.levClose(s); return s.cash - c; };
  const stockGain = id => { const s = P(id); const c = s.cash; R.buy(s, 'daejang', 100 * M); s.market.px.daejang *= 1.1; R.sell(s, 'daejang', 1); return s.cash - c; };
  assert.ok(R.PERKS.filter(p => p.aug).length === 4 && R.PERKS.filter(p => p.aug).every(p => p.con));
  { const s = P('coinonly'); assert.equal(R.buy(s, 'daejang', 10 * M), false); assert.ok(/주식/.test(denied(s))); const base = levGain(), g = levGain('coinonly'); assert.ok(Math.abs((g - 100 * M) - (base - 100 * M) * (1 + T.perk_coinonly)) < 3, base + ' ' + g); }
  { const s = P('stockonly'); assert.equal(R.levOpen(s, 1, 10 * M, 2), false); assert.ok(/코인/.test(denied(s))); assert.ok(stockGain('stockonly') > stockGain() * (1 + T.perk_stockonly)); const t = P('stockonly'); R.buy(t, 'daejang', 100 * M); assert.equal(t.stats.fees, 0); }
  { const s = P('workaholic'); s.hp = 100; assert.equal(R.acts(s).find(a => a.id === 'rest').ok, false); assert.equal(R.doRest(s), false); assert.ok(/쉬/.test(denied(s)));
    assert.equal(R.acts(s).find(a => a.id === 'flyer').pay, Math.round(T.pay_flyer * (1 + T.perk_workaholic) / 1000) * 1000);
    s.hp = 0; assert.ok(R.acts(s).find(a => a.id === 'rest').ok, '할 수 있는 알바가 없으면 쉰다 (갇히지 않게)'); assert.ok(R.doRest(s)); }
  { const s = P('beast'); assert.equal(R.levOpen(s, 1, 10 * M, T.beast_min_lev - 1), false); assert.ok(/배/.test(denied(s))); assert.ok(R.levOpen(s, 1, 10 * M, T.beast_min_lev));
    const base = levGain(), g = levGain('beast'); assert.ok(Math.abs((g - 100 * M) - (base - 100 * M) * (1 + T.perk_beast)) < 3); }
  const card = R.offerView(Object.assign(P(), { offer: ['coinonly', 'iron', 'sleep'] })); assert.equal(card[0].aug, true); assert.equal(card[0].con, '이 판 끝까지 주식을 살 수 없다 (가진 주식은 팔 수 있다)'); assert.equal(card[1].aug, false);
});
ok('양날은 레벨 3 · 6 · 9 의 고르기에만, 한 번에 한 장, 투자 무리(코인 외길 · 주식 외길 · 야수)는 한 판에 하나', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const s = R.create(seed); s.tier = 3; s.cash = 1000 * M; s.hp = 100000; s.quest = 99; let guard = 0; const augAt = [];
    while (s.lv < 11 && guard++ < 3000) {
      s.slot = 0; s.hp = 100000; R.doJob(s, 'flyer', 0.95); // 강철 체력을 고르면 체력이 최대치로 잘리므로 매번 채운다
      while (s.offer) {
        const lvFor = s.lv - s.picks + 1, v = R.offerView(s), augs = v.filter(c => c.aug);
        assert.ok(augs.length <= 1, 'Lv ' + lvFor + ' 양날 ' + augs.length);
        if (lvFor % 3) assert.equal(augs.length, 0, 'Lv ' + lvFor);
        const left = R.PERKS.filter(p => p.aug && !s.perks[p.id] && !(p.grp && R.PERKS.some(q => q.grp === p.grp && s.perks[q.id])));
        if (lvFor % 3 === 0 && left.length) assert.equal(augs.length, 1, 'Lv ' + lvFor);
        if (augs.length) augAt.push(lvFor);
        R.pickPerk(s, augs.length ? augs[0].id : (v.find(c => c.id !== 'hustle') || v[0]).id); // 일머리를 고르면 일중독(같은 무리)이 막혀 양날 칸이 비므로, 여기서는 일머리를 피한다
      }
    }
    assert.ok(['coinonly', 'stockonly', 'beast'].filter(id => s.perks[id]).length <= 1); assert.ok(augAt.includes(3) && augAt.includes(6), String(augAt));
  }
});
ok('도박장: 열려 있는 동안 칸 · 매매 불가, 다섯 판 뒤 닫힘, 따블은 이긴 직후만, 정해진 판돈만', () => {
  const s = R.create(4); s.tier = 2; s.cash = 100 * M; s.quest = 99; s.day = 6; den(s);
  assert.ok(s.den && s.ev.some(e => e.t === 'den_open')); assert.equal(R.canAct(s), false); assert.equal(R.doJob(s, 'flyer', 1), false); assert.equal(R.buy(s, 'daejang', 10 * M), false);
  const v = R.denView(s); assert.deepEqual(v.bets.map(b => b.amt), [T.den_bet_1, T.den_bet_2, T.den_bet_3, T.den_bet_4]); assert.equal(v.max, T.den_rounds); assert.equal(v.canDouble, false); assert.equal(v.last, null);
  assert.equal(R.denBet(s, 12345, 'odd'), false); assert.equal(R.denBet(s, T.den_bet_1, 'big'), false);
  let rounds = 0, doubled = 0;
  while (s.den) {
    const w = R.denView(s), amt = w.canDouble ? w.doubleAmt : T.den_bet_2, c = s.cash;
    if (w.canDouble) doubled++;
    assert.ok(R.denBet(s, amt, rounds % 2 ? 'odd' : 'even')); rounds++;
    const r = s.ev.filter(e => e.t === 'den_roll').pop(); assert.equal((r.dice[0] + r.dice[1]) % 2 === 1, r.pick === 'odd' ? r.win : !r.win);
    assert.equal(s.cash - c, r.win ? Math.round(amt * T.den_pay) - amt : -amt);
    if (s.den) { const after = R.denView(s); assert.equal(after.canDouble, r.win); if (!r.win) assert.equal(R.denBet(s, Math.round(amt * T.den_pay), 'odd'), false); }
  }
  assert.equal(rounds, T.den_rounds); assert.equal(s.den, null); assert.ok(s.ev.some(e => e.t === 'den_done' && e.rounds === T.den_rounds)); assert.ok(R.canAct(s)); assert.equal(R.denBet(s, T.den_bet_1, 'odd'), false);
  const t = R.create(4); t.tier = 2; t.cash = 100 * M; den(t); R.denBet(t, T.den_bet_1, 'odd'); assert.ok(R.denLeave(t)); assert.equal(t.den, null); assert.ok(R.canAct(t));
  const p = R.create(4); p.tier = 2; p.cash = 2 * M; den(p); assert.deepEqual(R.denView(p).bets.map(b => b.ok), [true, false, false, false]);
});
ok('도박장 기대값: 1만 번 굴리면 판돈의 −3% ~ −7%', () => {
  const s = R.create(12); s.tier = 2; s.cash = 1e10; s.quest = 99; let bet = 0, net = 0;
  for (let i = 0; i < 10000; i++) { if (!s.den) den(s); const c = s.cash; R.denBet(s, T.den_bet_1, i % 3 ? 'odd' : 'even'); bet += T.den_bet_1; net += s.cash - c; if (i % 200 === 0) s.ev.length = 0; }
  const r = net / bet; assert.ok(r <= -0.03 && r >= -0.07, '기대값 ' + (r * 100).toFixed(2) + '%');
});
ok('도박장 굴림은 시세를 바꾸지 않는다 (시세 난수와 따로)', () => {
  const a = R.create(21), b = R.create(21); for (const s of [a, b]) { s.tier = 2; s.cash = 100 * M; s.quest = 99; }
  den(a); while (a.den) R.denBet(a, T.den_bet_2, 'odd'); assert.equal(a.rng, b.rng);
  for (let d = 0; d < 4; d++) for (const s of [a, b]) { while (s.slot < 3) R.doRest(s); R.endDay(s); R.nextDay(s); if (s.event) R.choose(s, 'b'); }
  assert.deepEqual(a.market.px, b.market.px); assert.deepEqual(a.market.shocks, b.market.shocks);
});
ok('친구의 전화: 고시원부터 · 6일째부터, 다시 오지만 사흘 간격 이상, 업적 둘 (3연승 · 크게 잃음)', () => {
  withTune({ event_p: 1 }, () => {
    let calls = [];
    for (const seed of [1, 2, 3]) {
      const s = R.create(seed); s.quest = 99; s.cash = 100 * M; R.move(s, 1); const days = [];
      while (s.day < 28) {
        while (s.offer) R.pickPerk(s, safePerk(s));
        if (s.event) { if (s.event === 'den') { assert.ok(s.tier >= 2 && s.day >= T.den_from, 'tier ' + s.tier + ' day ' + s.day); days.push(s.day); } R.choose(s, 'b'); }
        if (s.day === 2 && s.tier === 1) { s.cash += 100 * M; R.move(s, 2); }
        while (s.slot < 3) R.doRest(s); R.endDay(s); R.nextDay(s);
      }
      for (let i = 1; i < days.length; i++) assert.ok(days[i] - days[i - 1] >= T.den_gap, String(days));
      calls = calls.concat(days);
    }
    assert.ok(calls.length >= 3, '전화 ' + calls.length);
  });
  let got3 = false;
  for (let seed = 1; seed < 60 && !got3; seed++) { const s = R.create(seed); s.tier = 2; s.cash = 100 * M; s.quest = 99; den(s); while (s.den) R.denBet(s, T.den_bet_1, 'odd'); got3 = s.ach.includes('den3'); if (got3) assert.ok(s.stats.denStreak >= 3); }
  assert.ok(got3);
  let lost = false;
  for (let seed = 1; seed < 20 && !lost; seed++) { const s = R.create(seed); s.tier = 2; s.cash = 100 * M; s.quest = 99; den(s); R.denBet(s, T.den_bet_4, 'odd'); lost = s.ach.includes('denloss'); if (s.den) R.denLeave(s); }
  assert.ok(lost); assert.ok(R.achList().some(a => a.id === 'denloss' && /300,000원/.test(a.hint)));
});
ok('고정비 알림은 전날과 당일에만, week 는 "N주차 M일"', () => {
  const s = R.create(1); s.cash = 150 * M; s.quest = 99; R.move(s, 1); assert.ok(R.move(s, 2)); const seen = {};
  for (let d = 1; d <= 8; d++) {
    const n = R.notices(s), w = R.week(s); seen[d] = n.map(x => x.kind + ':' + x.when).join(',');
    assert.equal(w.day, d); assert.equal(w.dow, (d - 1) % 7 + 1); assert.equal(w.week, d <= 7 ? 1 : 2); assert.ok(!('left' in w), '기한이 없어 left 는 없다'); assert.equal(w.billDay, true); assert.deepEqual(w.bill, R.bill(s));
    for (const x of n) { assert.ok(x.text && x.amt > 0); if (x.kind === 'bill') { assert.equal(x.amt, R.bill(s).amt); assert.ok(x.text.includes(R.won(x.amt))); } }
    day(s); if (s.event) R.choose(s, 'b');
  }
  assert.deepEqual(seen, { 1: '', 2: '', 3: '', 4: '', 5: '', 6: 'bill:tomorrow', 7: 'bill:today', 8: '' }); // 집값 인상 알림은 없어졌다
  const t = R.create(1); assert.deepEqual(R.notices(t), []); assert.equal(R.week(t).billDay, false); assert.equal(R.week(t).bill, null);
  t.day = 28; assert.ok(!R.notices(t).some(x => x.kind === 'rise'), '마지막 날엔 집값 인상 없음');
});
ok('보유 한눈에: 주식 3종 줄(안 가진 것도) + 코인 포지션 + 합계', () => {
  const s = R.create(3); s.tier = 3; s.cash = 1000 * M;
  let h = R.holdings(s); assert.deepEqual(h.rows.map(r => r.id), ['daejang', 'bank', 'buldak', 'battery', 'hantang', 'game', 'build', 'etf', 'gold']); assert.ok(h.rows.every(r => r.units === 0 && r.value === 0 && r.pct === 0)); assert.equal(h.lev, null); assert.deepEqual(h.total, { value: 0, cost: 0, pnl: 0, pct: 0 });
  R.buy(s, 'daejang', 100 * M); R.levOpen(s, 1, 50 * M, 2); s.market.px.daejang *= 1.2;
  h = R.holdings(s); const d = h.rows[0]; assert.deepEqual(Object.keys(d), ['id', 'name', 'tag', 'hint', 'units', 'px', 'value', 'cost', 'pnl', 'pct', 'max']);
  assert.equal(d.cost, 100 * M); assert.equal(d.value, Math.round(R.holdValue(s, 'daejang'))); assert.equal(d.pnl, d.value - d.cost); assert.ok(d.pct > 0.18);
  assert.deepEqual(Object.keys(h.lev), ['dir', 'lev', 'put', 'value', 'pnl', 'pct', 'id', 'name']); assert.equal(h.lev.put, 50 * M); assert.equal(h.total.value, d.value + h.lev.value); assert.equal(h.total.cost, 150 * M);
});
ok('퀘스트 바로 가기는 move · stock · coin · house · biz · top 만 (사다리 없음), 글에 화면 위치 말이 없다', () => {
  const s = R.create(1); const gos = new Set();
  for (let i = 0; i < 40; i++) { s.quest = i; const q = R.questView(s); if (!q) break; gos.add(q.go); assert.ok(!/사다리/.test(q.desc + q.title), q.id); assert.ok(!/\d만/.test(q.desc + q.title), q.id); }
  assert.deepEqual([...gos].filter(Boolean).sort(), ['bank', 'biz', 'coin', 'house', 'move', 'realty', 'shop', 'stock', 'top']);
});
// ── 투자 균형 (공부 · 밤사이 갭 · 한탕바이오) ───────────────────
const eff = n => (n.truth ? n.dir : -n.dir); // 소식의 진짜 방향
ok('앞의 퀘스트를 하는 동안 이미 해 둔 일은 차례가 오는 순간 바로 끝나고 보상이 들어온다 — 다시 하라고 하지 않는다 (2026-11-25 "이미 완료한건 바로 퀘스트 보상 받고 넘어가는 구조")', () => {
  const s = R.create(1); R.doJob(s, 'flyer', 0.8); day(s); s.cash = 300 * M; R.move(s, 1);
  R.buy(s, 'daejang', 100 * M); R.eat(s, 'gukbap'); assert.equal(R.questView(s).id, 'address');
  s.market.px.daejang *= 1.5; R.sell(s, 'daejang', 1); assert.ok(s.stats.gain >= 50000); s.hp = 100; assert.ok(R.doStudy(s)); assert.equal(R.questView(s).id, 'address', '고시원 퀘스트를 하는 동안 수익 실현 · 공부를 미리 해 둔다');
  R.move(s, 2); assert.equal(R.questView(s).id, 'bank'); s.ev.length = 0; const c0 = s.cash; R.seeCredit(s);
  assert.deepEqual(s.ev.filter(e => e.t === 'quest_done').map(e => e.quest.id), ['bank', 'study', 'gain'], '은행을 끝내자 이미 해 둔 공부 · 수익 실현이 바로 끝난다');
  assert.equal(s.cash, c0 + T.q_bank_cash + T.q_study_cash + T.q_gain_cash, '보상도 전부 들어온다'); assert.equal(R.questView(s).id, 'pump');
  // 모든 퀘스트: 조건을 전부 채워 둔 판에서 처음부터 다시 세면, 건너뛰는 것 없이 끝까지 한 번에 지나간다
  const t = R.create(5); t.tier = 8; t.stats.maxTier = 8; t.lease = 'own'; t.movedDay = 1; t.cash = 1e12; t.hp = 50; t.quest = 0; t.qdone = []; t.biz = 5; t.studied = 1; t.day = 2;
  Object.assign(t.stats, { jobsDone: 1, bought: 50000, gain: 50000, htGain: 100000, levGain: 50000, meals: 1, sawCredit: 1, props: 1, loanPaid: 1, jeonse: 1 }); t.ev.length = 0;
  R.doRest(t); R.doRest(t);
  assert.deepEqual(t.ev.filter(e => e.t === 'quest_skip').map(e => e.quest.id), [], '해 둔 일은 건너뜀(보상 없음)이 아니라 완료다');
  assert.deepEqual(t.ev.filter(e => e.t === 'quest_done').map(e => e.quest.id), R.QUESTS.filter(id => id !== 'top')); assert.equal(R.questView(t).id, 'top');
  assert.deepEqual(t.qdone, R.QUESTS.filter(id => id !== 'top'));
});
ok('한탕바이오: 매집 중일 때만 알아낼 것이 있고(진짜 쪽 / 털기 쪽 — 시세 난수로 미리 정해 둔 값이라 플레이어 쪽 난수와 무관), 조용하거나 이미 움직인 뒤에는 없다', () => {
  const read = (ht, rng3) => { const s = R.create(7); s.tier = 2; s.hp = 100; s.rng3 = rng3; s.market.news = []; s.market.ht = Object.assign({ from: s.market.px.hantang }, ht); assert.ok(R.doStudy(s)); return R.hintsView(s).find(h => h.kind === 'ht') || null; };
  assert.equal(read({ phase: 'gather', left: 3, real: true, hint: 0.1 }, 1).dir, 1);
  assert.equal(read({ phase: 'gather', left: 3, real: true, hint: 0.1 }, 999).dir, 1, '플레이어 쪽 난수와 무관');
  assert.equal(read({ phase: 'gather', left: 3, real: true, hint: 0.9 }, 1).dir, -1, '틀리는 몫');
  assert.equal(read({ phase: 'gather', left: 3, real: false, hint: 0.1 }, 1).dir, -1);
  assert.equal(read({ phase: 'quiet', left: 4 }, 1), null, '조용할 때는 알아낼 것이 없다'); assert.equal(read({ phase: 'pump', left: 2, real: true, hint: 0.1 }, 1), null, '이미 움직인 뒤에도 없다');
  assert.ok(/진짜 쪽/.test(read({ phase: 'gather', left: 3, real: true, hint: 0.1 }, 1).text)); assert.ok(/털고 끝날 쪽/.test(read({ phase: 'gather', left: 3, real: false, hint: 0.1 }, 1).text));
  const s = R.create(7); s.tier = 2; s.hp = 100; s.market.news = []; s.market.ht = { phase: 'gather', left: 9, real: true, hint: 0.1, from: s.market.px.hantang }; R.doStudy(s); assert.equal(R.studyPool(s), 0, '같은 매집은 한 번만 알아낸다');
});
ok('정확도: 공부 ≈ study_acc, 정보통 ≈ perk_tip_acc, 리딩방 ≈ chat_acc', () => {
  let st = [0, 0], tp = [0, 0], ch = [0, 0];
  for (let seed = 1; seed <= 500; seed++) {
    const s = R.create(seed); s.tier = 3; s.perks.tipster = 1; s.cash = 1e9;
    for (let d = 0; d < 3; d++) {
      s.hp = 100; R.doStudy(s);
      for (const h of s.market.hints) if (h.kind === 'news' && h.by === 'study' && h.made === s.day) { st[0]++; if (h.dir === eff(s.market.news.find(x => x.id === h.nid))) st[1]++; }
      while (s.slot < 3) R.doRest(s); R.endDay(s); R.nextDay(s); s.event = null;
      for (const n of R.todayNews(s)) if (n.by === 'tip') { const raw = s.market.news.find(x => x.id === n.id); tp[0]++; if (n.report === eff(raw)) tp[1]++; }
    }
    const c = R.create(seed); c.tier = 3; c.cash = 10 * M; c.event = 'chat'; R.choose(c, 'a'); // 1일째 소식으로 셈
    for (const h of c.market.hints) if (h.by === 'chat') { ch[0]++; if (h.dir === eff(c.market.news.find(x => x.id === h.nid))) ch[1]++; }
  }
  const near = (x, want, tol, name) => assert.ok(x[0] > 100 && Math.abs(x[1] / x[0] - want) < tol, name + ' ' + (x[1] / x[0]).toFixed(3) + ' (' + x[0] + '건)');
  near(st, T.study_acc, 0.04, '공부'); near(tp, T.perk_tip_acc, 0.06, '정보통'); near(ch, T.chat_acc, 0.06, '리딩방');
});
ok('밤사이 갭: 아침 값 = 어제 마지막 값 × 먼저 들어간 몫, 차트는 하루 3점, 하루 전체 움직임은 소식의 진짜 효과 그대로', () => {
  withTune({ b_sigma: 0, d_sigma: 0, d_drift: 0, c_sigma: 0, c_momentum: 0, shock_p: 0 }, () => {
    let checked = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = R.create(seed); s.tier = 3; s.quest = 99;
      const L = s.market.hist.coin.length; while (s.slot < 3) R.doRest(s); R.endDay(s);
      const close = Object.assign({}, s.market.px); R.nextDay(s);
      assert.equal(s.market.hist.coin.length, Math.min(120, L + 3));
      const today = s.market.news.filter(n => n.day === s.day), fresh = s.market.news.filter(n => n.pub === s.day), gap = s.ev.find(e => e.t === 'gap'); // fresh: 오늘 아침에 뜬 것(오늘 소식 + 며칠 뒤의 예고) — 값에는 뜬 아침에 한 번만 먼저 들어간다
      assert.equal(!!gap, fresh.length > 0);
      for (const id of ['daejang', 'buldak', 'coin']) {
        const pre = fresh.filter(n => n.asset === id).reduce((a, n) => a + n.pre, 0);
        assert.ok(Math.abs(s.market.px[id] - close[id] * Math.exp(pre)) < 1e-6 * close[id], id + ' 아침 값');
        assert.equal(s.market.hist[id][s.market.hist[id].length - 1], s.market.px[id], '차트 마지막 점 = 아침 값');
      }
      while (s.slot < 3) R.doRest(s);
      for (const id of ['daejang', 'buldak', 'coin']) {
        const want = today.filter(n => n.asset === id).reduce((a, n) => a + (n.truth ? n.dir : -n.dir * T.fake_back) * n.mag - (n.pub < s.day ? n.pre : 0), 0) + fresh.filter(n => n.asset === id && n.day > s.day).reduce((a, n) => a + n.pre, 0); // 오늘 소식의 진짜 효과(예고로 미리 들어간 몫은 빼고) + 오늘 뜬 예고의 몫
        if (Math.abs(want) < 0.4) { assert.ok(Math.abs(Math.log(s.market.px[id] / close[id]) - want) < 1e-6, id + ' 하루 전체'); checked++; }
      }
    }
    assert.ok(checked > 30);
  });
  withTune({ news_priced: 0, news_priced_coin: 0 }, () => { const s = R.create(3); s.tier = 3; while (s.slot < 3) R.doRest(s); R.endDay(s); const px = Object.assign({}, s.market.px); R.nextDay(s); assert.deepEqual(s.market.px, px); assert.ok(!s.ev.some(e => e.t === 'gap')); });
});
ok('밤사이 갭의 delta = 밤 정산 순자산 → 아침 순자산 차이 (주식 · 코인 포지션)', () => {
  let seen = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = R.create(seed); s.tier = 3; s.quest = 99; s.cash = 3000 * M;
    R.buy(s, 'buldak', 1000 * M); R.buy(s, 'daejang', 500 * M); R.levOpen(s, seed % 2 ? 1 : -1, 500 * M, 3);
    while (s.slot < 3) R.doRest(s); R.endDay(s); const night = s.last.worthEnd; R.nextDay(s);
    const gap = s.ev.find(e => e.t === 'gap'); if (!gap) { assert.equal(R.worth(s), night); continue; }
    assert.equal(R.worth(s) - night, gap.delta, 'seed ' + seed); assert.ok(gap.pct && Object.keys(gap.pct).length); if (gap.delta) seen++;
  }
  assert.ok(seen > 10);
});
ok('밤사이 갭으로 청산될 수 있다 (강심장도 적용, delta 에 포함)', () => {
  for (const guts of [0, 1]) {
    const s = R.create(5); s.tier = 3; s.quest = 99; s.cash = 300 * M; if (guts) s.perks.guts = 1;
    R.levOpen(s, 1, 100 * M, 5); while (s.slot < 3) R.doRest(s); s.lev.entry = s.market.px.coin; R.endDay(s); const night = s.last.worthEnd; // 낮 동안 얼마나 움직였든 연 값에서 다시 잰다 (갭만으로 청산되는지 보려고)
    s.market.news.push({ id: 9999, day: s.day + 1, asset: 'coin', dir: -1, src: 'official', truth: true, mag: 0.4, pre: -0.35, head: '시험' });
    R.nextDay(s);
    const gap = s.ev.find(e => e.t === 'gap'); assert.equal(s.lev, null); assert.ok(s.ev.some(e => e.t === 'liq')); assert.equal(gap.liq, true);
    assert.equal(R.worth(s) - night, gap.delta); if (guts) assert.equal(s.gutsUsed, true);
  }
});
ok('한탕바이오: 알림은 진짜 · 가짜 매집 모두에 뜨고, 가짜는 급등 없이 폭락, 폭락 = 오른 만큼 + h_dump_base', () => {
  withTune({ shock_p: 0, h_gather_sigma: 0, h_quiet_sigma: 0 }, () => {
    let real = 0, fake = 0, alertsMissing = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const s = R.create(seed); s.tier = 2; s.quest = 99; s.hp = 1000; s.cash = 1e9; // 고정비에 밀려 쫓겨나면(고시원 아래) 알림이 안 뜨는 것이 맞으니 돈을 넉넉히
      let pumpLen = 0, dumpFrom = null;
      for (let t = 0; t < 120; t++) {
        const ht = s.market.ht, before = ht.phase; s.ev.length = 0; R.doRest(s);
        const now = s.market.ht.phase, alert = s.ev.some(e => e.t === 'sys' && /거래량/.test(e.text));
        if (before === 'quiet' && now === 'gather' && !alert) alertsMissing++;
        if (now === 'gather' && before !== 'gather') pumpLen = 0;
        if (before === 'pump') pumpLen++;
        if (before === 'gather' && now === 'dump') { assert.equal(ht.real, false); fake++; }
        if (before === 'gather' && now === 'pump') { assert.equal(ht.real, true); real++; }
        if (before === 'pump' && now === 'dump') assert.ok(pumpLen >= T.h_pump_min && pumpLen <= T.h_pump_max, '급등 ' + pumpLen + '칸');
        if (now === 'dump' && before !== 'dump') { dumpFrom = { px: s.market.px.hantang, drop: s.market.ht.drop, from: s.market.ht.from }; assert.ok(Math.abs(dumpFrom.drop - (Math.max(0, Math.log(dumpFrom.px / dumpFrom.from)) + T.h_dump_base)) < 1e-9); }
        if (before === 'dump' && now === 'quiet' && dumpFrom) { assert.ok(Math.abs(Math.log(s.market.px.hantang / dumpFrom.px) + dumpFrom.drop) < 0.1, '폭락 크기'); dumpFrom = null; }
        if (s.slot >= 3) { R.endDay(s); R.nextDay(s); s.event = null; s.hp = 1000; }
      }
    }
    assert.equal(alertsMissing, 0); assert.ok(real > 10 && fake > 5, '진짜 ' + real + ' · 가짜 ' + fake);
  });
});
ok('균형 회귀: 공부 · 소식 · 한탕바이오 · 레버리지가 목표 띠 안 (씨앗 120 · 40일)', () => {
  const fee2 = (a, b) => (1 - T.fee) * (1 - T.fee) * b / a - 1;
  const levRet = (p, dir, L) => { let m = 1 - L * T.lev_fee; for (let i = 1; i < p.length; i++) { m -= L * T.lev_fund; if (m * (1 + dir * L * (p[i] / p[0] - 1)) <= 0) return -1; } return m * (1 + dir * L * (p[p.length - 1] / p[0] - 1)) - 1; };
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, lose = a => a.filter(x => x < 0).length / a.length, med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const run = (seed, study, know) => { // 시장만: 쉬기 · 저녁 공부(study). 틱 값 · 아침 값 · 소식 · 그날 뜬 예고 · 그날 알아낸 것 · 한탕 알림 기록. know: 공부 단계를 그 횟수에 묶어 둔다 (0 = 1단계 · 20 = 6단계)
    const s = R.create(seed); s.tier = 3; s.quest = 99; s.know = know || 0; const px = { buldak: [], coin: [], hantang: [] }, days = [], alerts = [];
    const push = () => { for (const k in px) px[k].push(s.market.px[k]); }; push(); // px[k][3 × D] = D 일째 저녁 값
    for (let d = 0; d < 40; d++) {
      const rec = { day: s.day, i0: px.coin.length - 1, open: Object.assign({}, s.market.px), news: R.todayNews(s), tease: R.upcomingNews(s).filter(n => s.market.news.find(x => x.id === n.id).pub === s.day) }; s.event = null;
      for (let k = 0; k < 3; k++) { s.hp = 100; s.ev.length = 0; if (k === 2 && study) { R.doStudy(s); s.know = know || 0; } else R.doRest(s); push(); if (s.ev.some(e => e.t === 'sys' && /거래량/.test(e.text))) alerts.push(px.coin.length - 1); }
      rec.got = s.market.hints.filter(h => h.kind === 'news' && h.made === s.day).map(h => ({ asset: h.asset, dir: h.dir, day: h.day })); days.push(rec); R.endDay(s); R.nextDay(s); s.event = null; s.offer = null;
    }
    return { px, days, alerts };
  };
  withTune({ event_p: 0, den_from: 999, oneroom_week: 0 }, () => {
    const sb = [], sb1 = [], c1 = [], news = [], tease = [], ctrl = [], ht = [], hold = [], ch1 = [], ch3 = [];
    for (let seed = 1; seed <= 120; seed++) {
      const b = run(seed * 7 + 1, true, 20), b1 = run(seed * 7 + 1, true, 0), z = run(seed * 7 + 1, false); let w1 = 1, w3 = 1;
      const last = b.px.buldak.length - 1;
      for (const [r, out] of [[b, sb], [b1, sb1]]) for (const dd of r.days) for (const g of dd.got) if (g.asset === 'buldak' && g.dir > 0 && 3 * g.day <= last) out.push(fee2(r.px.buldak[3 * dd.day], r.px.buldak[3 * g.day])); // 알아낸 저녁에 사서 그 소식의 날 저녁에 판다
      for (const dd of b.days) for (const g of dd.got) if (g.asset === 'coin' && 3 * g.day <= last) { const p = b.px.coin.slice(3 * dd.day, 3 * g.day + 1), r1 = levRet(p, g.dir, 1), r3 = levRet(p, g.dir, 3); c1.push(r1); w1 *= 1 + r1; w3 *= 1 + r3; }
      for (let d = 1; d < 40; d++) {
        const i0 = z.days[d].i0, o = z.days[d].news.find(n => n.asset === 'buldak' && n.src === 'official'); if (o && o.dir > 0) news.push(fee2(z.days[d].open.buldak, z.px.buldak[i0 + 3])); // 공시를 본 아침에 사서 그날 저녁에
        for (const n of z.days[d].tease) if (n.asset === 'buldak' && n.src === 'official' && n.dir > 0 && 3 * n.day <= last) tease.push(fee2(z.days[d].open.buldak, z.px.buldak[3 * n.day])); // 예고가 뜬 아침에 사서 그 소식의 날 저녁에
        if (!z.days[d].tease.some(n => n.asset === 'buldak') && 3 * (z.days[d].day + 2) <= last) ctrl.push(fee2(z.days[d].open.buldak, z.px.buldak[3 * (z.days[d].day + 2)])); // 견줄 것: 화끈식품 예고가 없는 아침에 사서 사흘 들기 (화끈식품은 호재가 조금 더 잦아 들고만 있어도 오르는 편이다)
      }
      ch1.push(w1); ch3.push(w3);
      const h = z.px.hantang; hold.push(h[h.length - 1] / h[0] - 1);
      for (const a of z.alerts) { if (a + 12 > h.length - 1) continue; let out = a + 12; for (let t = a + 1; t <= a + 12; t++) { const g = Math.log(h[t] / h[t - 1]); if (g > 0.05 || g < -0.05) { out = t; break; } } ht.push(fee2(h[a], h[out])); }
    }
    const P = v => (v * 100).toFixed(1) + '%';
    console.log('    공부 화끈 6단계 ' + P(mean(sb)) + ' 잃음 ' + P(lose(sb)) + ' ' + sb.length + '건 (1단계 ' + P(mean(sb1)) + ' 잃음 ' + P(lose(sb1)) + ' ' + sb1.length + '건) · 코인 1배 ' + P(mean(c1)) + ' 잃음 ' + P(lose(c1)) + ' ' + c1.length + '건 · 공시만 따라 ' + P(mean(news)) + ' · 예고만 따라 ' + P(mean(tease)) + ' ' + tease.length + '건 (그냥 사흘 들기 ' + P(mean(ctrl)) + ')' + ' · 한탕 ' + P(mean(ht)) + ' 잃음 ' + P(lose(ht)) + ' · 한탕 보유 ' + P(mean(hold)) + ' · 코인 전부 40일 중앙 1배 ' + med(ch1).toFixed(2) + ' 3배 ' + med(ch3).toFixed(2));
    assert.ok(mean(sb) > 0.03 && mean(sb) < 0.05 && lose(sb) >= 0.28, '공부 화끈 (6단계)'); // 다 키운 공부도 한 번의 기대 수익 5% 아래 · 열에 셋은 잃는다
    assert.ok(mean(sb1) > 0.005 && mean(sb1) < 0.03 && mean(sb1) < mean(sb) - 0.01 && lose(sb1) >= 0.35, '공부 화끈 (1단계) — 키우면 눈에 띄게 낫다');
    assert.ok(mean(c1) > 0.01 && mean(c1) < 0.04 && lose(c1) >= 0.3, '공부 코인 (6단계)');
    assert.ok(mean(news) < 0.015, '공시만 따라 사기'); assert.ok(tease.length > 30 && mean(tease) - mean(ctrl) < 0.015, '예고만 따라 사기: 그냥 들고 있는 것보다 눈에 띄게 낫지 않다 (뜬 아침에 이미 값에 들어가 있다)');
    assert.ok(mean(ht) > 0.015 && mean(ht) < 0.07 && lose(ht) > 0.3 && lose(ht) < 0.55, '한탕 알림 타기');
    assert.ok(mean(hold) < 0, '한탕 보유');
    assert.ok(med(ch3) < med(ch1), '코인 3배 전부 걸기가 1배보다 나으면 안 됨');
  });
});
ok('예전 저장(공부가 종목을 고르던 때 · v5)을 불러와도 값이 깨지지 않는다: 읽어 둔 리포트는 알아낸 것으로 옮겨지고, 소식은 다음 아침부터 사흘 앞까지 채워지고, 공부할 수 있다', () => {
  const s = R.create(12); s.tier = 3; const o = JSON.parse(R.save(s));
  o.v = 5; o.market.ht = { phase: 'gather', left: 2 }; for (const k of ['gap', 'hints', 'newsTo', 'studyDay', 'shockLog']) delete o.market[k]; delete o.est; delete o.qdone;
  o.market.news = o.market.news.filter(n => n.day <= o.day + 1).map(n => { const c = Object.assign({}, n); delete c.pub; delete c.priced; return c; }); // 그때는 내일 것까지만 정해 두었고 예고가 없었다
  const n1 = o.market.news.find(n => n.day === o.day + 1); assert.ok(n1);
  o.market.intel = { day: o.day + 1, madeOn: o.day, assets: [n1.asset], items: [{ nid: n1.id, asset: n1.asset, dir: 1 }], ht: { phase: 'gather', soon: true } }; o.market.brief = null;
  const t = R.load(JSON.stringify(o)); assert.ok(t); assert.equal(t.v, 6);
  const hv = R.hintsView(t).filter(h => h.kind === 'news'); assert.equal(hv.length, 1); assert.equal(hv[0].asset, n1.asset); assert.equal(hv[0].in, 1); assert.equal(hv[0].dir, 1);
  assert.equal(t.market.studyDay, t.day, '그날은 이미 공부했다'); assert.equal(R.doStudy(t), false); assert.equal(t.market.newsTo, t.day + 1); assert.ok(!('intel' in t.market) && !('brief' in t.market));
  while (t.slot < 3) R.doRest(t); R.endDay(t); R.nextDay(t); t.event = null; t.offer = null;
  assert.equal(t.market.newsTo, t.day + T.news_ahead, '다음 아침에 사흘 앞까지 채운다'); const tn = R.todayNews(t).find(n => n.id === n1.id); assert.ok(tn && tn.report === 1 && tn.by === 'study', '어제 읽은 리포트가 오늘 소식 옆에');
  for (let i = 0; i < 30; i++) { t.hp = 100; if (t.slot >= 3) { R.endDay(t); R.nextDay(t); t.event = null; t.offer = null; } else R.doRest(t); }
  assert.ok(Object.values(t.market.px).every(Number.isFinite), JSON.stringify(t.market.px));
  t.hp = 100; while (t.slot >= 3 || t.phase !== 'day') { if (t.phase === 'night') R.nextDay(t); else R.endDay(t); t.event = null; }
  assert.ok(R.doStudy(t));
});
// ── iteration 4: 기한 없음 · 사다리 · 주담대 · 압류 · 사업 ─────────────
const home = (cash, seed) => { const s = R.create(seed || 31); s.quest = 99; s.tier = 3; s.movedDay = 1; s.stats.maxTier = 3; s.cash = cash; return s; }; // 원룸에서 시작
const toSunday = s => { while (s.day % 7) day(s); while (s.slot < 3) R.doRest(s); }; // 일요일 밤 정산 직전까지
const climb = (s, to, loanFrac) => { for (let t = s.tier + 1; t <= to; t++) { if (t < R.OWN) { assert.ok(R.move(s, t), t + ' ' + R.moveInfo(s, t).why); continue; } const i = R.homeInfo(s, t); assert.ok(R.buyHome(s, t, Math.floor(i.loanMax * (loanFrac == null ? 1 : loanFrac))), t + ' ' + i.why); } }; // 전세(4)까지는 이사, 아파트(5)부터는 산다 (별장 · 호텔은 더 산다)
ok('첫 내 집은 아파트: 전세 보증금이 보태지고 모자란 돈은 주담대로, 투자한 돈은 안 쳐 주고, 사면 순자산 그대로, 1막 끝(act1)은 한 번만', () => withTune({ jeonse_dep: 800 * M }, () => {
  const s = home(1e9); climb(s, 4); assert.equal(s.deposit, 800 * M); assert.equal(R.leaseOf(s), 'jeonse'); assert.equal(s.homeVal, 0);
  const i0 = R.homeInfo(s, 5); assert.equal(i0.price, T.price_apt); assert.equal(i0.sell, 800 * M, '전세 보증금을 돌려받아 보탠다'); assert.equal(i0.full, T.price_apt - 800 * M);
  assert.equal(i0.loanMax, Math.floor(T.price_apt * T.ltv_1 / 10000) * 10000); assert.equal(i0.down, Math.max(0, i0.full - i0.loanMax)); assert.ok(i0.canLoan); assert.equal(i0.add, false); assert.equal(i0.keep, 0);
  assert.deepEqual(Object.keys(i0).sort(), ['add', 'canLoan', 'deposit', 'down', 'fixed', 'full', 'grade', 'have', 'keep', 'lease', 'leases', 'loanMax', 'ltv', 'ok', 'pay', 'price', 'rate', 'sell', 'settle', 'weekly', 'why'].sort());
  s.cash = 0; s.hold.daejang.units = 1e6; s.hold.daejang.cost = 1; assert.ok(R.worth(s) > T.price_apt);
  const i = R.homeInfo(s, 5); assert.ok(i.down > 0); assert.equal(i.ok, false); assert.ok(/현금이 .* 모자랍니다/.test(i.why) && /투자한 돈은 팔아야/.test(i.why), i.why); assert.equal(R.buyHouse(s), false);
  s.hold.daejang.units = 0; s.hold.daejang.cost = 0; s.cash = i.down; const w = R.worth(s);
  assert.equal(R.buyHome(s, 5, i.loanMax - 10 * M), false, '대출을 줄이면 현금이 더 든다');
  assert.ok(R.buyHome(s, 5, 99999999999), '달라는 대출이 한도를 넘으면 한도까지만'); assert.equal(s.loan.balance, i.loanMax); assert.equal(s.cash, 0); assert.equal(s.tier, 5); assert.equal(s.homeVal, T.price_apt); assert.deepEqual(s.est, { 5: T.price_apt }); assert.equal(s.deposit, 0); assert.equal(R.leaseOf(s), 'own');
  assert.equal(R.worth(s), w, '순자산 그대로'); assert.equal(s.ended, null); assert.ok(s.stats.loaned && s.ach.includes('apt'), '대출을 끼고 샀다');
  const a = s.ev.filter(e => e.t === 'act1'); assert.equal(a.length, 1); assert.deepEqual(Object.keys(a[0]).sort(), ['day', 'rank', 't']); assert.equal(s.act1.day, 1); assert.equal(s.act1.rank, 'S');
  s.ev.length = 0; s.tier = 4; s.est = {}; s.homeVal = 0; s.loan = null; s.lease = 'jeonse'; s.cash = 1e9; assert.ok(R.buyHome(s, 5, 0)); assert.ok(!s.ev.some(e => e.t === 'act1'), '두 번째에는 act1 없음');
  assert.equal(R.homeInfo(home(1e12), 5).ok, false, '한 칸씩만 오른다 (원룸에서 바로 아파트는 안 된다)'); assert.equal(R.homeInfo(home(1e12), 4).ok, false, '전세는 사는 것이 아니라 옮기는 것');
}));
ok('주택으로 올라가면 살던 아파트가 그때 값에 팔려 보태지고, 대출 최대면 현금은 down 만큼만 줄고 순자산 그대로', () => withTune({ ltv_1: 0.5 }, () => {
  const s = home(1e9); climb(s, 5, 0); s.cash = 0; // 아파트를 대출 없이 산 판
  const i = R.homeInfo(s, 6);
  assert.equal(i.price, T.price_house); assert.equal(i.sell, T.price_apt); assert.equal(i.loanMax, Math.floor(T.price_house * T.ltv_1 / 10000) * 10000); assert.ok(i.canLoan); assert.equal(i.rate, T.loan_rate, '예전 바탕: 1등급 · 한 주 2%');
  assert.equal(i.full, T.price_house - T.price_apt); assert.equal(i.down, i.full - i.loanMax); assert.equal(i.fixed, R.weekCost(s, 6)); assert.equal(i.add, false);
  assert.equal(i.weekly, Math.round(i.loanMax * T.loan_rate / 1000) * 1000 + Math.round(i.loanMax / T.loan_weeks / 1000) * 1000);
  assert.ok(i.down > 0); assert.equal(i.ok, false); s.cash = i.down - 1; assert.equal(R.buyHome(s, 6, i.loanMax), false);
  s.cash = i.down + 5 * M; const w = R.worth(s), c = s.cash;
  assert.equal(R.buyHome(s, 6, i.loanMax - 10 * M), false, '대출을 줄이면 현금이 더 든다');
  assert.ok(R.buyHome(s, 6, i.loanMax)); assert.equal(s.cash, c - i.down); assert.equal(R.worth(s), w); assert.equal(s.homeVal, T.price_house); assert.deepEqual(s.est, { 6: T.price_house }, '아파트는 팔렸다');
  const l = R.loanView(s); assert.deepEqual(Object.keys(l), ['balance', 'orig', 'weekly', 'interest', 'principal', 'left', 'rate']); assert.equal(l.balance, i.loanMax); assert.equal(l.weekly, i.weekly); assert.equal(l.left, T.loan_weeks);
  const t = home(1e12); climb(t, 5, 0); assert.ok(R.buyHome(t, 6, 0)); assert.equal(t.loan, null); assert.equal(R.loanView(t), null);
}));
ok('별장 · 호텔은 살던 집을 팔지 않고 더 산다: 가진 집의 값이 쌓이고, 남은 대출은 새 대출과 합쳐 다시 나눠 갚고, 순자산은 그대로 (2026-11-25 "별장(여기부터는 이사가 아닌 자기 집 에다가 추가)")', () => {
  const s = home(1e13); climb(s, 6, 0.5); const bal0 = s.loan.balance, w0 = R.worth(s), c0 = s.cash; assert.ok(bal0 > 0);
  const i = R.homeInfo(s, 7); assert.equal(i.add, true); assert.equal(i.sell, 0, '아무것도 팔지 않는다'); assert.equal(i.keep, bal0); assert.equal(i.full, T.price_villa); assert.equal(i.loanMax, Math.floor(T.price_villa * T.ltv_1 / 10000) * 10000);
  assert.equal(i.weekly, Math.round((bal0 + i.loanMax) * T.loan_rate / 1000) * 1000 + Math.round((bal0 + i.loanMax) / T.loan_weeks / 1000) * 1000, '안내하는 원리금은 남은 대출까지 합친 것');
  { const c = R.load(R.save(s)); c.credit = 300; const j = R.homeInfo(c, 7); assert.equal(j.loanMax, 0, '7등급은 새로 못 빌린다'); assert.equal(j.keep, bal0); assert.ok(j.weekly > 0); assert.equal(j.weekly, R.loanView(c).weekly, '새로 빌릴 수 없어도 이어지는 대출의 원리금은 안내한다 (2026-11-25 독립 검토)'); }
  const L = 10000 * M; assert.ok(R.buyHome(s, 7, L)); assert.equal(s.tier, 7);
  assert.deepEqual(s.est, { 6: T.price_house, 7: T.price_villa }); assert.equal(s.homeVal, T.price_house + T.price_villa); assert.equal(s.cash, c0 - T.price_villa + L);
  assert.equal(s.loan.balance, bal0 + L, '남은 대출과 합친다'); assert.equal(s.loan.orig, bal0 + L); assert.equal(R.loanView(s).left, T.loan_weeks, '합친 돈을 다시 나눠 갚는다'); assert.equal(R.worth(s), w0, '순자산 그대로');
  assert.deepEqual(R.estView(s).map(e => e.name), ['주택', '별장']); assert.equal(R.weekCost(s), T.week_villa); assert.equal(R.leaseOf(s), 'own');
  const te = s.ev.filter(e => e.t === 'tier').pop(); assert.equal(te.add, true); assert.equal(te.sold, 0); assert.equal(te.total, bal0 + L); assert.ok(/살던 집은 그대로/.test(s.log[s.log.length - 1].text));
  const b1 = s.loan.balance; assert.ok(R.buyHome(s, 8, 0)); assert.equal(s.loan.balance, b1, '새로 빌리지 않으면 대출은 그대로'); assert.deepEqual(Object.keys(s.est).sort(), ['6', '7', '8']); assert.equal(s.homeVal, T.price_house + T.price_villa + T.price_hotel);
  assert.equal(R.goalView(s).kind, 'top'); assert.equal(R.goalView(s).name, '서울역의 전설'); assert.equal(R.HOMES[9].name, R.TOP_NAME);
  assert.equal(R.homeInfo(s, 9).ok, false); assert.ok(R.HOMES[7].add && R.HOMES[8].add && !R.HOMES[6].add && !R.HOMES[5].add);
});
ok('일요일 밤에 고정비 + 원리금이 함께 나가고, 원금만큼 대출이 줄어 순자산은 이자 · 고정비만큼만 준다', () => {
  const s = home(1e9); climb(s, 5); s.cash = 5e8; const l0 = R.loanView(s);
  toSunday(s); const b = R.bill(s); assert.equal(b.inDays, 0); assert.equal(b.days, 7);
  assert.deepEqual(Object.keys(b), ['amt', 'week', 'loan', 'interest', 'principal', 'credit', 'arrears', 'days', 'inDays', 'income', 'rent', 'div', 'net']);
  assert.equal(b.week, R.weekCost(s)); assert.equal(b.loan, l0.weekly); assert.equal(b.amt, b.week + b.loan);
  const c = s.cash, w = R.worth(s); R.endDay(s);
  assert.equal(s.cash, c - b.amt); assert.equal(s.loan.balance, l0.balance - l0.principal); assert.equal(R.worth(s), w - b.week - b.interest);
  assert.deepEqual(s.last.billed, { paid: true, amt: b.amt, name: '고정비 · 원리금', loan: b.loan, credit: 0, days: 7, income: 0, foreclosed: false }); assert.equal(s.stats.loanPaid, 1);
  assert.equal(s.last.invest, 0, '원금 갚기가 투자 손익에 섞이지 않음');
  R.nextDay(s); while (s.day % 7 !== 6) day(s); assert.ok(R.notices(s)[0].text.includes('고정비 · 원리금'), '전날 알림에 원리금도');
});
ok('청구일 전에 산 집은 그 주에 산 날만큼만 (고정비 · 원리금 모두)', () => {
  const s = home(1e9); while (s.day < 4) day(s); climb(s, 5); const b = R.bill(s);
  assert.equal(b.days, 4); assert.equal(b.week, Math.round(R.weekCost(s) * 4 / 7 / 1000) * 1000); assert.ok(b.loan < R.loanView(s).weekly && b.loan > 0);
});
ok('미리 갚으면 다음 주 원리금의 이자가 준다, 다 갚으면 대출이 없어진다 (칸 안 씀)', () => {
  const s = home(1e9); climb(s, 5); s.cash = 3e8; const l0 = R.loanView(s), slot = s.slot;
  assert.ok(R.repay(s, l0.balance / 2)); assert.equal(s.slot, slot); const l1 = R.loanView(s);
  assert.ok(l1.interest < l0.interest); assert.equal(l1.principal, l0.principal); assert.equal(l1.balance, l0.balance - Math.floor(l0.balance / 2));
  assert.equal(R.repay(s, 0), false); assert.equal(R.repay(s, NaN), false);
  assert.ok(R.repay(s, 1e12)); assert.equal(s.loan, null); assert.ok(s.ach.includes('loanfree')); assert.ok(s.ev.some(e => e.t === 'loan_done'));
  assert.equal(R.repay(s, 1), false); assert.equal(R.bill(s).loan, 0);
});
ok('한 번 밀리면 연체(빚 + 연체료), 두 번 연속이면 압류: 값의 foreclose_rate 에 팔려 대출 · 빚을 갚고 한 단계 아래 집으로 (남은 돈으로, 모자라면 대출)', () => {
  const s = home(1e9); climb(s, 6); s.cash = 2e8; const price6 = s.homeVal;
  toSunday(s); R.endDay(s); assert.equal(s.last.billed.paid, true); R.nextDay(s); s.cash = 0; // 한 주는 제때 내고, 그다음부터 밀린다
  toSunday(s); const b = R.bill(s), bal0 = s.loan.balance; R.endDay(s);
  assert.equal(s.last.billed.paid, false); assert.equal(s.last.billed.foreclosed, false); assert.equal(s.missed, 1); assert.equal(s.arrears, Math.round(b.amt * (1 + T.late_fee) / 1000) * 1000);
  assert.equal(s.loan.balance, bal0 - b.principal, '못 낸 원금은 빚으로 옮겨 감'); assert.equal(s.tier, 6); assert.ok(/압류/.test(s.last.notes[0].text));
  R.nextDay(s); s.cash = 0; toSunday(s); const w = R.worth(s), b2 = R.bill(s), debt = s.loan.balance - b2.principal + Math.round(b2.amt * (1 + T.late_fee) / 1000) * 1000; s.ev.length = 0; R.endDay(s);
  assert.equal(s.last.billed.foreclosed, true); assert.equal(s.tier, 5); assert.equal(s.arrears, 0); assert.equal(s.missed, 0); assert.equal(s.stats.foreclosed, 1); assert.ok(s.ach.includes('foreclosed') || (R.nextDay(s), s.ach.includes('foreclosed')));
  const f = s.ev.find(e => e.t === 'foreclose'); assert.ok(f); assert.equal(f.from, 6); assert.equal(f.to, 5); assert.equal(f.sold, Math.round(price6 * T.foreclose_rate / 1000) * 1000); assert.ok(f.left >= 0);
  assert.equal(f.repaid, Math.min(f.sold, debt)); if (!f.left) { assert.ok(R.worth(s) < w, '순자산이 준다'); assert.ok(R.worth(s) <= w - price6 * (1 - T.foreclose_rate) + 1); }
  assert.equal(s.homeVal, T.price_apt); assert.equal(s.loan ? s.loan.balance : 0, Math.min(T.price_apt, Math.max(0, T.price_apt - (f.sold - f.repaid)) + f.carried), '남은 돈으로 아파트, 모자란 만큼만 대출 (집값을 넘는 빚은 탕감)'); assert.ok(s.cash >= 0);
});
ok('한 번의 압류 = 꼭 한 단계: 판 돈으로 못 갚은 빚은 아래 집 대출에 얹고(집값을 넘는 몫은 탕감), 다시 두 번 밀리면 또 한 단계, 아파트 아래는 전세(남은 빚은 탕감)', () => {
  const sink = s => { s.est[s.tier] = s.loan.balance * 0.9; s.homeVal = s.est[s.tier]; }; // 산 값이 크게 떨어진 것처럼 (팔아도 대출을 다 못 갚는다)
  const s = home(1e9); climb(s, 6); sink(s); s.cash = 0;
  s.missed = 1; s.arrears = 1e8; toSunday(s); while (s.slot < 3) R.doRest(s); s.cash = 0; s.ev.length = 0; R.endDay(s);
  const f = s.ev.find(e => e.t === 'foreclose'); assert.ok(f && f.from === 6 && f.to === 5 && !f.kept, JSON.stringify(f)); assert.equal(s.tier, 5);
  assert.equal(f.loan, T.price_apt, '현금이 없으면 아파트값 전부가 대출'); assert.equal(s.loan.balance, f.loan); assert.ok(f.left > 0, '아파트값을 넘는 빚은 탕감'); assert.equal(s.cash, 0); assert.ok(Number.isFinite(R.worth(s))); assert.deepEqual(s.est, { 5: T.price_apt });
  const v = home(1e9); climb(v, 6); sink(v); v.missed = 1; v.arrears = 1e8; toSunday(v); while (v.slot < 3) R.doRest(v); v.cash = T.price_apt * 0.9; v.ev.length = 0; R.endDay(v);
  const k = v.ev.find(e => e.t === 'foreclose'); assert.equal(k.to, 5); assert.equal(k.repaid, k.sold + Math.round(T.price_apt * 0.9), '판 돈으로 못 갚은 빚은 가진 현금으로 먼저 갚는다 ' + JSON.stringify(k)); assert.equal(k.loan, T.price_apt, '현금이 빚으로 다 나갔으면 아래 집은 전부 대출'); assert.ok(k.left > 0); assert.equal(v.cash, 0);
  const v2 = home(1e9); climb(v2, 6); v2.est[6] = v2.loan.balance; v2.homeVal = v2.est[6]; v2.missed = 1; v2.arrears = 1; toSunday(v2); while (v2.slot < 3) R.doRest(v2); v2.cash = 100 * 1e6; v2.ev.length = 0; R.endDay(v2); // 판 돈이 빚에 조금 모자람: 현금으로 마저 갚고, 남은 현금으로 아파트를 사고, 모자란 만큼만 대출
  const k2 = v2.ev.find(e => e.t === 'foreclose'); assert.equal(k2.left, 0, JSON.stringify(k2)); assert.equal(k2.carried, 0); assert.ok(k2.repaid > k2.sold); assert.equal(k2.loan, Math.max(0, T.price_apt - (100 * 1e6 - (k2.repaid - k2.sold)))); assert.equal(v2.cash, Math.max(0, 100 * 1e6 - (k2.repaid - k2.sold) - T.price_apt));
  R.nextDay(s); s.missed = 1; s.arrears = 1; toSunday(s); while (s.slot < 3) R.doRest(s); s.cash = 0; s.ev.length = 0; R.endDay(s);
  assert.equal(s.tier, 4, '또 두 번 밀리면 또 한 단계'); const g = s.ev.find(e => e.t === 'foreclose'); assert.equal(g.to, 4); assert.equal(s.homeVal, 0); assert.deepEqual(s.est, {}); assert.equal(s.loan, null, '아파트 아래는 전세: 남은 빚은 탕감'); assert.ok(g.left > 0); assert.equal(R.leaseOf(s), 'jeonse'); assert.equal(s.arrears, 0);
  const u = home(1e9); climb(u, 6); u.est[6] = 2 * T.price_house; u.homeVal = u.est[6]; u.missed = 1; u.arrears = 1; toSunday(u); while (u.slot < 3) R.doRest(u); u.cash = 0; u.ev.length = 0; R.endDay(u); // 판 돈이 빚보다 크면
  const h = u.ev.find(e => e.t === 'foreclose'); assert.equal(h.to, 5); assert.equal(h.carried, 0); assert.equal(h.left, 0); assert.equal(u.loan, null, '남은 돈으로 아파트를 사서 대출이 없음'); assert.equal(u.cash, h.sold - h.repaid - T.price_apt);
  withTune({ jeonse_dep: 800 * M }, () => { // 대출 없는 아파트에서 밀리면: 판 돈에서 빚을 갚고, 남은 돈으로 전세 보증금을 걸고 내려간다
    const t = home(1e9); climb(t, 5, 0); t.cash = 0; t.missed = 1; t.arrears = 1e7; toSunday(t); t.cash = 0; R.endDay(t);
    assert.equal(t.tier, 4); assert.equal(t.homeVal, 0); assert.equal(t.loan, null); assert.equal(t.arrears, 0); assert.equal(t.last.billed.foreclosed, true); assert.equal(R.leaseOf(t), 'jeonse'); assert.equal(t.deposit, 800 * M); assert.ok(t.cash > 0, '보증금을 걸고도 남은 돈'); assert.ok(R.unlocked(t, 'coin'));
    R.nextDay(t); assert.equal(R.bill(t).days, 7, '내려간 곳은 다음 날(월요일)부터 셈'); assert.equal(R.bill(t).week, R.weekCost(t, 4));
  });
});
ok('별장 · 호텔이 압류되면 그 집만 팔리고 아래 집은 그대로 남는다 — 못 갚은 빚은 남은 집을 담보로 한 대출이 되고, 남은 집값을 넘는 몫만 탕감', () => {
  const s = home(1e13); climb(s, 7, 0.5); const L = s.loan.balance; s.missed = 1; s.arrears = 1e6; toSunday(s); s.cash = 0; s.ev.length = 0; const w0 = R.worth(s); R.endDay(s);
  const f = s.ev.find(e => e.t === 'foreclose'); assert.ok(f && f.from === 7 && f.to === 6 && f.kept, JSON.stringify(f)); assert.equal(s.tier, 6);
  assert.equal(f.sold, Math.round(T.price_villa * T.foreclose_rate / 1000) * 1000); assert.deepEqual(Object.keys(s.est), ['6'], '주택은 그대로'); assert.equal(s.homeVal, T.price_house); assert.equal(R.leaseOf(s), 'own');
  assert.ok(f.sold > L, '판 돈이 빚보다 많다'); assert.equal(s.loan, null); assert.ok(s.cash > 0); assert.equal(f.left, 0); assert.equal(f.loan, 0);
  assert.ok(R.worth(s) < w0 && R.worth(s) > w0 - T.price_villa * (1 - T.foreclose_rate) - T.week_villa * 1.2 - L * 0.05, '잃는 것은 시세의 5%와 그 밤에 못 낸 정산(고정비 · 이자 · 연체료)쯤: ' + (w0 - R.worth(s)));
  assert.ok(/주택까지만 남았습니다/.test(s.last.notes.map(n => n.text).join(' ')));
  const u = home(1e13); climb(u, 8, 0); u.loan = { balance: 3 * T.price_hotel, orig: 3 * T.price_hotel, day: 1, rate: 0.02 }; u.missed = 1; u.arrears = 1; toSunday(u); u.cash = 0; u.ev.length = 0; R.endDay(u); // 빚이 판 돈보다 훨씬 크면
  const g = u.ev.find(e => e.t === 'foreclose'); assert.equal(u.tier, 7); assert.ok(g.kept); assert.deepEqual(Object.keys(u.est).sort(), ['6', '7'], '주택 · 별장은 그대로');
  assert.equal(g.loan, T.price_house + T.price_villa, '남은 집값까지만 대출로'); assert.ok(g.left > 0, '그 위는 탕감'); assert.equal(u.loan.balance, T.price_house + T.price_villa); assert.equal(u.cash, 0);
  assert.equal(R.worth(u), 0, '남은 집 전부가 담보로 잡혔다');
});
ok('살던 집을 팔고 올라가면 대출이 정리되고 새 대출만 남는다 (순자산은 그대로)', () => {
  const s = home(1e9); climb(s, 5); s.cash = 2e9; const old = s.loan.balance, w = R.worth(s);
  const i = R.homeInfo(s, 6); assert.equal(i.sell, T.price_apt - old); s.ev.length = 0;
  assert.ok(R.buyHome(s, 6, i.loanMax)); assert.equal(s.loan.balance, i.loanMax); assert.equal(s.loan.orig, i.loanMax); assert.equal(R.worth(s), w);
  const e = s.ev.find(x => x.t === 'tier'); assert.equal(e.sold, T.price_apt); assert.equal(e.repaid, old); assert.equal(e.up, true);
  assert.ok(!s.ach.includes('loanfree'), '팔아서 정리한 것은 "다 갚음"이 아니다');
});
ok('사업: 단계마다 사는 곳 조건(가게 = 내 집 …)과 값, 일당 × biz_mult^단계, 팁도 같은 배수', () => {
  const s = home(1e12); const pay = () => R.acts(s).find(a => a.id === 'flyer').pay, p0 = pay();
  const v = R.bizView(s); assert.deepEqual(Object.keys(v), ['lv', 'name', 'mult', 'eff', 'effName', 'effMult', 'next']); assert.equal(v.next.ok, false); assert.ok(/전세부터/.test(v.next.why), v.next.why); assert.equal(R.bizUp(s), false);
  for (let lv = 1; lv <= 5; lv++) {
    climb(s, 3 + lv); const n = R.bizView(s).next; assert.equal(n.lv, lv); assert.equal(n.cost, T['biz_cost_' + lv]); assert.equal(n.needTier, 3 + lv);
    const c = s.cash, w = R.worth(s); assert.ok(R.bizUp(s)); assert.equal(s.cash, c - n.cost); assert.equal(R.worth(s), w - n.cost, '쓴 돈은 자산으로 안 남음'); assert.equal(R.bizUp(s), false, '다음 단계는 한 칸 위 집부터');
    assert.equal(pay(), Math.round(p0 * Math.pow(T.biz_mult, lv) / 1000) * 1000, 'lv ' + lv);
  }
  assert.equal(R.bizView(s).next, null); assert.ok(s.ach.includes('chaebol'));
  s.hp = 100; s.quest = 99; const c = s.cash; R.doJob(s, 'flyer', 0.5); assert.equal(s.cash - c, Math.round(p0 * Math.pow(T.biz_mult, 5) / 1000) * 1000); assert.ok(s.today.income.some(r => /재벌 수입/.test(r.label)));
  withTune({ tip_p: 1 }, () => { s.slot = 0; s.hp = 100; s.ev.length = 0; R.doJob(s, 'flyer', 0.99); const tip = s.ev.find(e => e.t === 'tip'); assert.ok(tip.amt >= T.tip_min * Math.pow(T.biz_mult, 5)); });
});
ok('압류로 내려가면 일당에 반영되는 단계가 깎이고, 다시 올라가면 돌아온다 (단계는 남음)', () => {
  const s = home(1e12); climb(s, 6); R.bizUp(s); climb(s, 6); R.bizUp(s); R.bizUp(s); assert.equal(s.biz, 3);
  const pay = () => R.acts(s).find(a => a.id === 'flyer').pay, top = pay();
  s.cash = 0; s.missed = 1; s.arrears = 1; toSunday(s); s.cash = 0; R.endDay(s); assert.equal(s.tier, 5); assert.equal(s.biz, 3); // 쉬는 칸에도 자동 수입이 들어오므로 정산 직전에 비움
  assert.equal(R.bizView(s).eff, 2); assert.equal(R.bizView(s).effMult, Math.pow(T.biz_mult, 2)); assert.equal(Math.round(pay() * T.biz_mult / 1000) * 1000, Math.round(top / 1000) * 1000);
  R.nextDay(s); s.cash = 1e12; climb(s, 6); assert.equal(R.bizView(s).eff, 3); assert.equal(pay(), top);
});
ok('scale: 사건 돈 · 퀘스트 보상 · 도박장 판돈이 사는 곳에 따라 커진다 (원룸까지는 그대로)', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(t => { const s = R.create(1); s.tier = t; return R.scale(s); }), [1, 1, 1, 1, T.tier_scale_4, T.tier_scale_5, T.tier_scale_6, T.tier_scale_7, T.tier_scale_8]);
  const ev = (tier, id, k) => { const s = R.create(3); s.tier = tier; s.day = 5; s.quest = 99; s.cash = 1e12; s.event = id; const v = R.eventView(s); R.choose(s, k); return { v, fx: s.ev.find(e => e.t === 'event_done').fx }; };
  const a = ev(3, 'envelope', 'a'), b = ev(6, 'envelope', 'a'); assert.equal(a.v.a.cost, 50000); assert.equal(b.v.a.cost, 50000 * T.tier_scale_6); assert.equal(b.fx.cash, -50000 * T.tier_scale_6);
  assert.ok(/40,000,000원/.test(ev(8, 'chat', 'b').v.text) === (50000 * T.tier_scale_8 === 40000000));
  const d = R.create(4); d.tier = 7; d.cash = 1e12; d.quest = 99; den(d); assert.deepEqual(R.denView(d).bets.map(x => x.amt), [T.den_bet_1, T.den_bet_2, T.den_bet_3, T.den_bet_4].map(x => x * T.tier_scale_7));
  assert.ok(R.denBet(d, T.den_bet_2 * T.tier_scale_7, 'odd')); assert.equal(R.denBet(d, T.den_bet_2, 'odd'), false, '원래 판돈은 못 건다');
  const q = R.create(1); q.tier = 5; q.loan = { balance: 1e8, orig: 1e8, day: 1 }; q.stats.maxTier = 5; q.biz = 1; q.homeVal = T.price_apt; q.cash = 0;
  q.quest = qi('repay1'); const qv = R.questView(q); assert.equal(qv.id, 'repay1'); assert.equal(qv.reward, R.won(T.q_repay_cash * T.tier_scale_5));
});
ok('최고 부자는 호텔에서, 순자산 기준을 넘어야만 선언 = 엔딩 (등급은 걸린 날로)', () => {
  const s = home(1e12); climb(s, 7); assert.equal(R.declareTop(s), false, '별장에서는 못 함'); climb(s, 8);
  s.cash = 0; s.homeVal = T.top_worth - 1; s.loan = null; assert.equal(R.worth(s), T.top_worth - 1); assert.equal(R.declareTop(s), false); assert.ok(/모자랍니다/.test(s.ev.filter(e => e.t === 'deny').pop().why)); assert.equal(s.ended, null);
  const g = R.goalView(s); assert.deepEqual(Object.keys(g).sort(), ['canBuy', 'have', 'kind', 'name', 'need', 'pct', 'price', 'tier'].sort()); assert.equal(g.kind, 'top'); assert.equal(g.tier, 9); assert.equal(g.canBuy, false);
  s.cash = 1; assert.equal(R.goalView(s).canBuy, true); s.ev.length = 0; assert.ok(R.declareTop(s));
  assert.equal(s.ended.kind, 'top'); assert.equal(s.ended.worth, T.top_worth); assert.equal(s.ended.rank, 'S'); assert.ok(s.ev.some(e => e.t === 'ending' && e.kind === 'top')); assert.ok(s.ach.includes('top')); assert.equal(R.questView(s), null);
  assert.equal(R.nextDay(s), false); assert.equal(R.buyHome(s, 9, 0), false);
  const late = home(0); late.tier = 8; late.day = T.rank_b + 1; late.cash = T.top_worth; R.declareTop(late); assert.equal(late.ended.rank, 'C');
});
ok('다음 목표(goalView): 셋방(전세까지)은 보증금 기준, 아파트부터는 대출을 최대로 꼈을 때의 현금', () => withTune({ jeonse_dep: 800 * M }, () => {
  const s = R.create(1); s.cash = 0; let g = R.goalView(s); assert.equal(g.tier, 1); assert.equal(g.kind, 'home');
  const o = home(5 * M); g = R.goalView(o); assert.equal(g.tier, 4); assert.equal(g.name, '전세'); assert.equal(g.price, 800 * M); assert.equal(g.need, 800 * M); assert.equal(g.have, 5 * M); assert.ok(Math.abs(g.pct - 5 / 800) < 1e-9); assert.equal(g.canBuy, false);
  o.cash = 800 * M; assert.equal(R.goalView(o).canBuy, true); assert.ok(R.move(o, 4)); g = R.goalView(o); assert.equal(g.tier, 5); assert.equal(g.price, T.price_apt); assert.equal(g.need, R.homeInfo(o, 5).down); assert.equal(g.loanMax, R.homeInfo(o, 5).loanMax); assert.equal(g.jeonse, 0);
  while (o.slot < 3) R.doRest(o); R.endDay(o); assert.equal(o.last.goal.tier, 5); assert.equal(o.last.lastDay, false); assert.ok(o.last.house.price > 0);
}));
ok('퀘스트: 전세 → 가게 → 첫 상가 → 내 집(아파트) → 원리금 → … → 서울역의 전설, 대출 없이 사면 원리금 퀘스트는 건너뜀 (상가 없이 올라가도 건너뜀)', () => withTune({ jeonse_dep: 800 * M }, () => {
  const s = home(1e12); s.quest = qi('jeonse'); let q = R.questView(s); assert.equal(q.id, 'jeonse'); assert.equal(q.go, 'move'); assert.ok(q.desc.includes(R.won(800 * M)) && /가게/.test(q.desc), q.desc);
  R.move(s, 4); assert.equal(R.questView(s).id, 'shop'); assert.equal(R.questView(s).go, 'biz'); R.bizUp(s); q = R.questView(s); assert.equal(q.id, 'landlord'); assert.equal(q.go, 'realty');
  assert.ok(R.buyProp(s, 'stall')); q = R.questView(s); assert.equal(q.id, 'apt'); assert.equal(q.go, 'house'); assert.ok(/주담대/.test(q.desc) && /첫 내 집/.test(q.desc) && q.desc.includes(Math.round(T.ltv_1 * 100) + '%') && q.desc.includes(R.won(T.price_apt)), q.desc);
  climb(s, 5); assert.equal(R.questView(s).id, 'repay1'); toSunday(s); R.endDay(s); R.nextDay(s); assert.equal(R.questView(s).id, 'corp');
  const ids = []; for (let i = 0; i < 60; i++) { s.quest = i; const v = R.questView(s); if (!v) break; ids.push(v.id); }
  assert.deepEqual(ids, R.QUESTS);
  assert.deepEqual(ids, ['first_job', 'survive', 'roof', 'first_stock', 'meal', 'address', 'bank', 'study', 'gain', 'pump', 'oneroom', 'lev', 'jeonse', 'shop', 'landlord', 'apt', 'repay1', 'corp', 'house2', 'group', 'villa', 'big', 'hotel', 'chaebol', 'top']);
  const t = home(1e12); t.quest = qi('jeonse'); climb(t, 4); R.bizUp(t); climb(t, 5, 0); assert.equal(R.questView(t).id, 'corp', '상가 없이 · 대출 없이 샀으면 둘 다 건너뜀');
  const e = home(1); e.quest = qi('top'); assert.equal(R.questView(e).title, '서울역의 전설'); assert.ok(!/한국 최고 부자/.test(JSON.stringify(R.HOMES) + R.questView(e).desc));
}));
ok('저장 v3: 대출 · 사업 · 집이 저장되고, v2 저장(28일 판)은 기한 없이 그대로 이어 간다', () => {
  const s = home(1e10); climb(s, 5); R.bizUp(s); const t = R.load(R.save(s));
  assert.equal(t.v, 6); assert.deepEqual(t.loan, s.loan); assert.equal(t.biz, s.biz); assert.equal(t.homeVal, s.homeVal); assert.deepEqual(t.est, s.est); assert.deepEqual(t.act1, s.act1); assert.equal(R.worth(t), R.worth(s));
  const a = R.create(9); a.cash = 100 * M; R.move(a, 1); R.move(a, 2); while (a.day < 27) day(a); const o = JSON.parse(R.save(a));
  o.v = 2; for (const k of ['biz', 'loan', 'homeVal', 'act1']) delete o[k]; for (const k of ['foreclosed', 'loanPaid', 'loanDone', 'bizSpent']) delete o.stats[k];
  const b = R.load(JSON.stringify(o)); assert.ok(b); assert.equal(b.v, 6); assert.equal(b.biz, 0); assert.equal(b.loan, null); assert.equal(b.homeVal, 0); assert.equal(b.stats.foreclosed, 0); assert.equal(R.worth(b), R.worth(a));
  while (b.day < 32) day(b); assert.equal(b.ended, null); assert.ok(Number.isFinite(R.worth(b)));
  const e = JSON.parse(R.save(a)); e.v = 2; e.ended = { kind: 'home', day: 20, worth: 3e7, price: 3e7, rank: 'S' }; const c = R.load(JSON.stringify(e)); assert.equal(c.ended.kind, 'home'); assert.ok(/내 집 마련/.test(R.resultCard(c)));
});
ok('긴 판: 150일을 굴려도 기록 배열이 커지지 않고 느려지지 않는다, 큰 수(500억)도 표기 · 반올림이 깨지지 않는다', () => {
  const s = home(1e12, 5); const t0 = Date.now();
  while (s.day < 150) { if (s.event) R.choose(s, 'b'); while (s.offer) R.pickPerk(s, safePerk(s)); if (s.tier < 8) climb(s, s.tier + 1); while (R.bizView(s).next && R.bizView(s).next.ok) R.bizUp(s); while (s.slot < 3) { s.hp = 100; R.doJob(s, 'delivery', 0.8); } R.endDay(s); R.nextDay(s); }
  assert.ok(Date.now() - t0 < 3000, (Date.now() - t0) + 'ms'); assert.equal(s.day, 150);
  assert.ok(s.log.length <= 40 && Object.values(s.market.hist).every(h => h.length <= 120) && s.market.news.length < 60 && s.market.shocks.length < 6 && s.market.hints.length < 20 && s.market.shockLog.length <= T.shock_norepeat && s.evSeen.length <= R.EVENTS.length, JSON.stringify([s.log.length, s.market.news.length]));
  assert.ok(R.save(s).length < 60000, '저장 크기 ' + R.save(s).length);
  assert.equal(R.won(50000000000), '50,000,000,000원'); assert.equal(R.num(-123456789012.4), '−123,456,789,012'); assert.equal(R.won(49999999999.6), '50,000,000,000원');
  assert.ok(Number.isInteger(R.worth(s)) && Number.isFinite(s.cash)); assert.ok(R.acts(s).every(a => a.kind !== 'job' || (Number.isInteger(a.pay) && a.pay % 1000 === 0)));
  const b = R.bill(s); assert.ok(Object.values(b).every(Number.isFinite) && b.amt % 1000 === 0);
});
ok('판 코드가 같으면 긴 판에서도(대출 · 압류 · 사업이 있어도) 시세가 같다', () => {
  const a = home(1e12, 77), b = home(0, 77), c = home(1e12, 77); climb(c, 5); c.cash = 0; // c: 아파트를 대출 최대로 사고 현금 0 — 일요일마다 못 내서 실제로 압류된다
  for (let d = 0; d < 40; d++) { for (const s of [a, b, c]) { if (s.event) R.choose(s, 'b'); while (s.offer) R.pickPerk(s, safePerk(s)); } if (a.tier < 8) climb(a, a.tier + 1); if (R.bizView(a).next && R.bizView(a).next.ok) R.bizUp(a); for (const s of [a, b, c]) { while (s.slot < 3) R.doRest(s); if (s === c) c.cash = 0; R.endDay(s); R.nextDay(s); } }
  assert.ok(c.stats.foreclosed > 0, '압류가 실제로 일어나야 함'); assert.ok(a.biz > 0 && (a.loan || a.stats.loanPaid > 0), '사업 · 대출도'); // 대출을 끼고 올라가 일요일마다 갚았다 (4회에 다 갚으면 끝에는 대출이 없을 수 있다)
  assert.deepEqual(a.market.px, b.market.px); assert.deepEqual(a.market.shocks, b.market.shocks); assert.deepEqual(c.market.px, a.market.px); assert.deepEqual(c.market.shocks, a.market.shocks);
});
ok('사건: 내 집부터 나오는 것이 있고(누수 · 인터뷰 · 장학금), 셋방 사건(코골이 · 보일러)은 원룸까지만', () => {
  for (const id of ['leak', 'interview', 'alumni']) { const e = R.EVENTS.find(x => x.id === id); assert.ok(e && e.tier[0] === 4 && e.tier[1] === 8, id); }
  for (const id of ['snore', 'wrench']) assert.ok(R.EVENTS.find(x => x.id === id).tier[1] <= 3, id);
  for (let t = 4; t <= 8; t++) assert.ok(R.EVENTS.filter(e => t >= e.tier[0] && t <= e.tier[1]).length >= 8, 'tier ' + t);
});
ok('사업 자동 수입: 가게부터 쉬기 · 공부 칸에도 "보통" 일당 × biz_auto_단계, 사건 auto · 정산 "사업 매출", 직접 뛰면 전부', () => {
  const s = home(1e12); s.hp = 100; assert.equal(R.acts(s).find(a => a.id === 'rest').auto, 0, '원룸에서는 없음'); const c0 = s.cash; R.doRest(s); assert.equal(s.cash, c0);
  climb(s, 4); R.bizUp(s); climb(s, 5); R.bizUp(s); assert.equal(R.bizView(s).eff, 2);
  const jobs = R.acts(s).filter(a => a.kind === 'job'), best = Math.max(...jobs.map(a => a.pay)), want = Math.round(best * T.mult_ok * T.biz_auto_2 / 1000) * 1000;
  const rest = R.acts(s).find(a => a.id === 'rest'), st = R.acts(s).find(a => a.id === 'study'); assert.equal(rest.auto, want); assert.equal(st.auto, want);
  s.ev.length = 0; const slot = s.slot, c = s.cash; R.doRest(s); assert.equal(s.cash, c + want);
  const e = s.ev.find(x => x.t === 'auto'); assert.deepEqual([e.amt, e.slot], [want, slot]); assert.ok(s.today.income.some(r => r.label === '사업 매출' && r.amt === want));
  s.hp = 100; const c2 = s.cash; R.doStudy(s, 'daejang'); assert.equal(s.cash, c2 + want, '공부 칸에도');
  while (s.slot < 3) R.doRest(s); R.endDay(s); assert.ok(s.last.income.some(r => r.label === '사업 매출' && r.amt === 2 * want), JSON.stringify(s.last.income)); // 쉬기 · 공부 두 칸
  R.nextDay(s); s.hp = 100; s.quest = 99; const c3 = s.cash, j = R.acts(s).find(a => a.id === 'flyer'); s.ev.length = 0; R.doJob(s, 'flyer', 0.5); assert.equal(s.cash - c3, j.pay, '직접 뛰면 그 일당 전부 (자동 수입은 겹치지 않음)'); assert.ok(!s.ev.some(x => x.t === 'auto'));
  assert.deepEqual([1, 2, 3, 4, 5].map(n => T['biz_auto_' + n]).every((v, i, a) => v > 0 && v < 1 && (!i || v >= a[i - 1])), true);
});
ok('체력: 집이 좋을수록 밤에 많이 돌아온다 (서울역 12 → 호텔 100, 한 단계에 8 넘게) — 내 집에서는 무거운 알바 셋을 매일 못 뛰고, 호텔에서는 뛴다. 꿀잠은 2번까지', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(t => T[R.HOMES[t].sleep]), [12, 22, 30, 40, 54, 66, 78, 90, 100]); assert.equal(R.PERKS.find(p => p.id === 'sleep').max, 2);
  for (let t = 1; t <= 8; t++) assert.ok(T[R.HOMES[t].sleep] >= T[R.HOMES[t - 1].sleep] + 8, 'tier ' + t);
  const run = tier => { // 그 집에서 20일 동안 매일 상하차 셋을 시도 (체력이 될 때만) → 못 뛴 칸 수
    const o = home(1e13, 3); climb(o, tier); o.hp = R.hpMax(o); o.quest = 99; let blocked = 0;
    for (let d = 0; d < 20; d++) { for (let i = 0; i < 3; i++) { if (R.acts(o).find(a => a.id === 'loading').ok) R.doJob(o, 'loading', 0.8); else { blocked++; R.doRest(o); } } R.endDay(o); R.nextDay(o); while (o.offer) R.pickPerk(o, safePerk(o)); if (o.event) R.choose(o, 'b'); o.cash = 1e13; }
    return blocked;
  };
  assert.ok(run(4) > 0, '내 집'); assert.equal(run(8), 0, '호텔');
});
ok('대출 안내 글은 "N회에 나눠 갚는다"로 (주담대를 끼고 살 때)', () => {
  const s = home(1e9); climb(s, 5); const t = s.ev.filter(e => e.t === 'sys').map(e => e.text).join(' ');
  assert.ok(t.includes(T.loan_weeks + '회에 나눠 갚고'), t);
});
ok('못 낸 원금으로 대출 잔액이 0 이 되어도 대출이 정리된다 (경고 글은 그대로, "빚 없는 삶"은 아님, repay1 은 건너뜀), 갚을 것이 없으면 "갚을 대출이 없습니다", 밤 · 도박장에서는 그 이유', () => {
  const s = home(1e12); climb(s, 5); s.quest = 0; while (R.questView(s) && R.questView(s).id !== 'repay1') s.quest++;
  assert.ok(R.repay(s, s.loan.balance - 50000)); assert.equal(s.loan.balance, 50000);
  toSunday(s); s.cash = 0; R.endDay(s);
  assert.equal(s.last.billed.paid, false); assert.equal(s.loan, null, '잔액 0 인 대출이 남으면 안 됨'); assert.ok(s.arrears >= 50000, '못 낸 원금은 빚으로');
  assert.ok(s.last.notes.some(n => /못 냈습니다/.test(n.text) && /한 번 더 밀리면 집이 압류/.test(n.text)), '못 낸 밤의 경고 글: ' + JSON.stringify(s.last.notes));
  { const r2 = R.create(1); r2.phase = 'night'; r2.loan = { balance: 1e6, orig: 1e6, day: 1 }; assert.equal(R.repay(r2, 1000), false); assert.ok(/낮에만/.test(r2.ev.pop().why)); r2.phase = 'day'; r2.den = { round: 0, max: 5, streak: 0, net: 0, last: null }; assert.equal(R.repay(r2, 1000), false); assert.ok(/도박장/.test(r2.ev.pop().why)); }
  R.nextDay(s); if (s.event) R.choose(s, 'b');
  assert.ok(!s.ach.includes('loanfree'), '빚으로 넘어간 것은 다 갚은 것이 아님'); assert.equal(s.stats.loanDone || 0, 0); assert.notEqual((R.questView(s) || {}).id, 'repay1', 'repay1 은 건너뜀(완료 아님)'); assert.equal(s.stats.loanPaid || 0, 0);
  s.ev.length = 0; assert.equal(R.repay(s, 10000), false); assert.equal(s.ev.find(e => e.t === 'deny').why, '갚을 대출이 없습니다');
  const t = home(1e9); t.loan = { balance: 0, orig: 100, day: 1 }; assert.equal(R.repay(t, 10000), false); assert.equal(t.ev.pop().why, '갚을 대출이 없습니다');
});
ok('고시원에서 쫓겨난 밤은 한 단계만(찜질방 요금을 안 받음), 알림 글은 실제로 일어난 일만 (주식이 없으면 "주식" 없음)', () => {
  const run = stock => {
    const s = R.create(1); s.cash = 150 * M; s.quest = 99; R.move(s, 1); assert.ok(R.move(s, 2)); s.cash = 0;
    while (s.day < 14) { day(s); if (s.event) R.choose(s, 'b'); while (s.offer) R.pickPerk(s, safePerk(s)); s.cash = 0; }
    while (s.slot < 3) R.doRest(s); if (stock) { s.hold.daejang.units = 10; s.hold.daejang.cost = 1; } R.endDay(s);
    return s;
  };
  const s = run(false), note = s.last.notes.map(x => x.text).join(' ');
  assert.equal(s.last.billed.evicted, true); assert.equal(s.tier, 1, '서울역까지 두 단계 떨어지면 안 됨'); assert.ok(!s.last.expense.some(r => r.label === '찜질방'), '그 밤 찜질방 요금 없음');
  assert.ok(/찜질방으로 내려갑니다/.test(note), note); assert.ok(!/주식/.test(note), note);
  const t = run(true), nt = t.last.notes.map(x => x.text).join(' '); assert.equal(t.tier, 1); assert.ok(/현금과 주식에서/.test(nt) || /주식은 그 자리 값에/.test(nt), nt); assert.equal(t.hold.daejang.units, 0);
  R.nextDay(s); if (s.event) R.choose(s, 'b'); while (s.slot < 3) R.doRest(s); s.cash = 0; R.endDay(s); assert.equal(s.tier, 0, '다음 밤부터는 찜질방 요금을 받는다');
});
ok('리딩방은 이미 아는 오늘 소식(어제 리포트 · 정보통)을 덮어쓰지 않고 모르는 것만 채운다', () => {
  withTune({ chat_acc: 1 }, () => {
    let s = null;
    for (let r = 1; r < 60; r++) {
      s = R.create(3); s.tier = 2; s.quest = 99; s.cash = 1e9; s.rng3 = r;
      s.market.news = [{ id: 901, day: s.day, pub: s.day, asset: 'buldak', dir: 1, src: 'article', truth: true, mag: 0.05, head: 'a', pre: 0 }, { id: 902, day: s.day, pub: s.day, asset: 'daejang', dir: -1, src: 'article', truth: false, mag: 0.05, head: 'b', pre: 0 }];
      s.market.hints = [{ kind: 'news', nid: 901, asset: 'buldak', dir: -1, day: s.day, by: 'study', made: s.day - 1 }];
      s.event = 'chat'; R.choose(s, 'a'); if (s.market.hints.length === 2) break;
    }
    const it = s.market.hints; assert.equal(it.length, 2);
    assert.deepEqual(it.find(i => i.nid === 901), { kind: 'news', nid: 901, asset: 'buldak', dir: -1, day: s.day, by: 'study', made: s.day - 1 }, '어제 알아낸 것은 그대로');
    assert.deepEqual([it.find(i => i.nid === 902).dir, it.find(i => i.nid === 902).by], [1, 'chat']);
  });
});
ok('자동 수입의 기준 일당은 체력과 무관하게 지금 열려 있는 알바 가운데 가장 많이 주는 것', () => {
  const s = home(1e12); climb(s, 4); assert.ok(R.bizUp(s)); s.hp = 100;
  const full = R.acts(s).find(a => a.id === 'rest').auto; s.hp = 0; const none = R.acts(s);
  assert.ok(full > 0); assert.equal(full, Math.round(Math.max(...R.acts(s).filter(a => a.kind === 'job').map(a => a.pay)) * T.mult_ok * T.biz_auto_1 / 1000) * 1000, '가장 많이 주는 알바의 보통 일당 × biz_auto'); assert.equal(none.find(a => a.id === 'rest').auto, full); assert.ok(none.filter(a => a.kind === 'job').every(a => !a.ok));
});
ok('체력이 모자라면 이유 글이 다음 행동까지 알려 준다', () => {
  const s = R.create(1); s.tier = 2; s.hp = 0;
  for (const a of R.acts(s)) if (a.kind === 'job' || a.kind === 'study') { assert.equal(a.ok, false); assert.ok(/체력이 모자랍니다 — 쉬거나 사 먹기/.test(a.why), a.why); assert.ok(a.why.length <= 22, a.why); }
});
ok('리포트 채점: 소식의 하루가 끝난 밤에 "말한 방향 · 진짜 방향 · 맞음/틀림" (사건 report_check · 밤 정산 reports), 리포트 글은 "열에 N 번쯤 맞음"', () => {
  const s = R.create(9); s.tier = 2; s.quest = 99; s.hp = 100;
  s.market.news = [{ id: 950, day: s.day + 1, pub: s.day + 1, asset: 'buldak', dir: 1, src: 'article', truth: false, mag: 0.05, head: 'h', pre: 0 }]; s.market.ht = { phase: 'quiet', left: 9 }; // 알아낼 것이 이것 하나뿐인 판
  assert.ok(R.doStudy(s)); const said = R.hintsView(s)[0].dir, txt = s.log.map(l => l.text).join(' ');
  assert.ok(/공부: 내일 화끈식품 소식은 (오르는|내리는) 쪽 \(열에 여섯 번쯤 맞음\)/.test(txt), txt); assert.ok(!/기울여/.test(txt));
  assert.equal(R.accText(0.62), '열에 여섯 번쯤 맞음'); assert.equal(R.accText(0.8), '열에 여덟 번쯤 맞음');
  while (s.slot < 3) R.doRest(s); R.endDay(s); assert.deepEqual(s.last.reports, [], '공부한 날 밤에는 아직 채점 없음'); R.nextDay(s); if (s.event) R.choose(s, 'b'); while (s.offer) R.pickPerk(s, safePerk(s));
  s.ev.length = 0; while (s.slot < 3) R.doRest(s); R.endDay(s);
  const r = s.last.reports.find(x => x.asset === 'buldak'); assert.deepEqual(r, { asset: 'buldak', name: '화끈식품', said, real: -1, right: said === -1, by: 'study' });
  assert.ok(s.ev.some(e => e.t === 'report_check' && e.list.some(x => x.asset === 'buldak')));
  assert.ok(R.hintsView(s).every(x => x.kind !== 'news'), '채점한 것은 지워진다');
  const h = R.create(9); h.tier = 2; h.quest = 99; h.hp = 100; h.market.news = h.market.news.filter(n => n.day <= h.day); h.market.ht = { phase: 'gather', left: 1, real: true, hint: 0.1, from: h.market.px.hantang };
  R.doStudy(h); assert.ok(h.market.htRead, '한탕바이오의 매집을 알아냈다'); assert.ok(!h.today.reports.some(x => x.asset === 'hantang'), '매집이 끝나는 칸(급등 직전)에는 채점하지 않음');
  let g = 0, hr = null; while (!hr && g++ < 40) { if (h.event) R.choose(h, 'b'); while (h.offer) R.pickPerk(h, safePerk(h)); if (h.slot >= 3) { R.endDay(h); if (h.last.reports.some(x => x.asset === 'hantang')) break; R.nextDay(h); continue; } h.hp = 100; const ph = h.market.ht.phase; R.doRest(h); hr = (h.today.reports || []).find(x => x.asset === 'hantang'); if (hr) assert.ok(ph === 'dump' && h.market.ht.phase === 'quiet', '채점은 폭락까지 끝나 조용해진 뒤: ' + ph + ' → ' + h.market.ht.phase); }
  hr = hr || h.last.reports.find(x => x.asset === 'hantang'); assert.deepEqual([hr.said, hr.real, hr.right], [1, 1, true]);
  const ht = h.log.map(l => l.text).join(' '); assert.ok(/한탕바이오 — 알아낸 것 맞음/.test(ht) && !/곧 (급등|폭락)/.test(ht), '예고 없이: ' + ht);
});
ok('한탕바이오 거래량 알림이 뜬 날은 htAlert 가 참 (다음 날 꺼짐), 사건 ht_alert, 계좌가 없으면 없음', () => {
  const s = R.create(9); s.tier = 2; s.quest = 99; s.market.ht = { phase: 'quiet', left: 1 }; s.ev.length = 0;
  assert.equal(R.htAlert(s), false); R.doRest(s); assert.equal(R.htAlert(s), true); assert.ok(s.ev.some(e => e.t === 'ht_alert'));
  while (s.slot < 3) R.doRest(s); R.endDay(s); R.nextDay(s); assert.equal(R.htAlert(s), false);
  const t = R.create(9); t.market.ht = { phase: 'quiet', left: 1 }; R.doRest(t); assert.equal(R.htAlert(t), false);
});
ok('이사한 주의 고정비 알림은 "(N일치)"를 붙인다 (주 고정비와 다른 까닭)', () => {
  const s = R.create(1); s.cash = 150 * M; s.quest = 99; R.move(s, 1); while (s.day < 2) day(s); s.cash = 200 * M; assert.ok(R.move(s, 2)); // 2일째에 입주 → 그 주는 6일
  while (s.day < 6) { day(s); if (s.event) R.choose(s, 'b'); while (s.offer) R.pickPerk(s, safePerk(s)); }
  const n = R.notices(s)[0], b = R.bill(s); assert.equal(b.days, 6); assert.ok(n && n.text.endsWith('(6일치)'), n && n.text); assert.ok(n.text.includes(R.won(b.amt)));
  while (s.day < 13) { day(s); if (s.event) R.choose(s, 'b'); while (s.offer) R.pickPerk(s, safePerk(s)); }
  assert.ok(!/일치/.test(R.notices(s)[0].text), '한 주를 다 산 주에는 안 붙음');
});
ok('한탕바이오 리포트 채점은 앞날을 흘리지 않는다: 여러 판에서 채점 뒤 다음 칸 방향을 채점 글로 맞히는 비율이 우연 수준, 알림 · 낡은 리포트 표시는 진짜 · 가짜에 똑같이', () => {
  let n2 = 0, hit = 0; const alert = { real: [], fake: [] };
  for (let seed = 1; seed <= 160; seed++) {
    const s = R.create(seed); s.quest = 99; s.tier = 2; s.movedDay = 1; s.stats.maxTier = 2; s.cash = 1e7;
    const go = () => { if (s.event) { R.choose(s, 'b'); return; } if (s.den) { R.denLeave(s); return; } if (s.offer) { R.pickPerk(s, safePerk(s)); return; } if (s.phase === 'night') { R.nextDay(s); return; } if (s.slot >= 3) { R.endDay(s); return; } s.hp = 100; s.ev.length = 0; R.doRest(s); };
    let g = 0; while (g++ < 300 && s.market.ht.phase !== 'gather') go();
    if (s.market.ht.phase !== 'gather') continue;
    const e = s.ev.find(x => x.t === 'ht_alert'); if (e) alert[s.market.ht.real ? 'real' : 'fake'].push(JSON.stringify(e) + s.ev.filter(x => x.t === 'sys' && /한탕/.test(x.text)).map(x => x.text + x.tone).join()); // 판 처음부터 매집 중인 판은 알림이 없으니 뺌
    while (s.phase !== 'day' || s.slot >= 3 || s.event || s.offer || s.den) go();
    s.hp = 100; const keep = s.market.news; s.market.news = keep.filter(x => x.day <= s.day); const did = R.doStudy(s); s.market.news = keep; if (!did || !s.market.htRead) continue; // 알아낼 것을 한탕바이오 하나로 좁혀서 (앞날의 소식은 그대로 둔다)
    let msg = null; g = 0; while (g++ < 60 && !msg) { go(); msg = s.ev.find(x => x.t === 'report_check'); }
    if (!msg) continue;
    while (s.phase !== 'day' || s.slot >= 3 || s.event || s.offer || s.den) go();
    const p0 = s.market.px.hantang; s.hp = 100; R.doRest(s); const ch = s.market.px.hantang / p0 - 1;
    n2++; if (msg.list[0].real * ch > 0) hit++;
  }
  assert.ok(n2 >= 40, '표본 ' + n2); assert.ok(hit / n2 > 0.3 && hit / n2 < 0.7, '채점 뒤 다음 칸을 맞히는 비율 ' + hit + '/' + n2);
  assert.ok(alert.real.length > 10 && alert.fake.length > 10 && new Set(alert.real.concat(alert.fake)).size === 1, '거래량 알림(사건 · 글)이 진짜 · 가짜에 따라 다름: ' + JSON.stringify([...new Set(alert.real.concat(alert.fake))]));
  console.log('    한탕 채점 뒤 다음 칸 적중 ' + hit + '/' + n2);
});
// 일머리 · 일중독은 서로 못 가지는 짝 (같은 무리 'work'). levelUp: 레벨을 maxLv 까지 올리며 뜬 고르기를 모두 보고 pick 으로 고른다
const perkRun = (seed, init, maxLv, pick, look) => {
  const s = R.create(seed); s.tier = 3; s.cash = 1000 * M; s.hp = 100000; s.quest = 99; Object.assign(s.perks, init); let guard = 0;
  while (s.lv < maxLv && guard++ < 5000) { s.slot = 0; s.hp = 100000; R.doJob(s, 'flyer', 0.95); while (s.offer) { const lvFor = s.lv - s.picks + 1; if (look) look(s.offer.slice(), lvFor, s); R.pickPerk(s, pick(s.offer, s)); } }
  assert.ok(s.lv >= maxLv, 'Lv ' + s.lv); return s;
};
const pName = id => R.PERKS.find(p => p.id === id).name;
ok('일중독을 가진 판에서는 일머리가 한 번도 뜨지 않는다 (여러 씨앗 · 레벨 2~18)', () => {
  let looked = 0;
  for (let seed = 1; seed <= 10; seed++) perkRun(seed, { workaholic: 1 }, 18, o => o[0], (o, lv) => { looked++; assert.ok(!o.includes('hustle'), '씨앗 ' + seed + ' Lv ' + lv + ': ' + o); assert.ok(!o.includes('workaholic')); });
  assert.ok(looked >= 100, '본 고르기 ' + looked);
});
ok('일머리를 가진 판에서는 일중독이 한 번도 뜨지 않는다 (양날 칸에는 다른 양날이 뜬다)', () => {
  let augSeen = 0;
  for (let seed = 1; seed <= 10; seed++) perkRun(seed, { hustle: 1 }, 18, o => o.find(id => id !== 'hustle') || o[0], (o, lv) => {
    assert.ok(!o.includes('workaholic'), '씨앗 ' + seed + ' Lv ' + lv + ': ' + o);
    if (o.some(id => R.PERKS.find(p => p.id === id).aug)) augSeen++;
  });
  assert.ok(augSeen > 0, '일중독 말고 다른 양날은 여전히 뜬다');
  { const s = R.create(1); s.tier = 0; s.perks.hustle = 1; s.hp = 100000; s.quest = 99; s.cash = 100 * M; // 서울역(투자 양날이 아직 안 열림)에서 레벨 3: 뜰 양날이 없으면 보통 셋
    while (s.lv < 4) { s.slot = 0; s.hp = 100000; R.doJob(s, 'flyer', 0.95); while (s.offer) { assert.ok(!s.offer.includes('workaholic')); assert.equal(s.offer.length, Math.min(3, s.offer.length)); R.pickPerk(s, s.offer[0]); } } }
});
ok('일중독이 없으면 일머리를 최대 장수까지 찍을 수 있다 (둘째 장부터 스스로를 막지 않음)', () => {
  const max = R.PERKS.find(p => p.id === 'hustle').max;
  for (let seed = 1; seed <= 6; seed++) {
    const shown = {};
    const s = perkRun(seed, {}, 40, o => (o.includes('hustle') ? 'hustle' : o.find(id => id !== 'workaholic') || o[0]), (o, lv, st) => { if (o.includes('hustle')) shown[R.perk(st, 'hustle')] = 1; });
    assert.equal(R.perk(s, 'hustle'), max, '씨앗 ' + seed + ' 일머리 ' + R.perk(s, 'hustle'));
    for (let k = 1; k < max; k++) assert.ok(shown[k], '씨앗 ' + seed + ': ' + k + '장 가진 뒤에도 뜬다');
    assert.equal(R.perk(s, 'workaholic'), 0);
  }
});
ok('투자 무리(코인 외길 · 주식 외길 · 야수의 심장)는 전처럼 한 판에 하나, 일 무리와는 따로', () => {
  const inv = ['coinonly', 'stockonly', 'beast'];
  for (const held of inv) for (let seed = 1; seed <= 4; seed++) {
    let workSeen = 0;
    perkRun(seed, { [held]: 1 }, 15, o => o.find(id => !inv.includes(id) && id !== 'hustle') || o[0], o => { assert.ok(!inv.some(id => id !== held && o.includes(id)), held + ' 씨앗 ' + seed + ': ' + o); if (o.includes('workaholic')) workSeen++; });
    assert.ok(workSeen > 0, held + ' 를 가져도 일중독은 뜬다 (다른 무리)');
  }
  for (let seed = 1; seed <= 6; seed++) { const s = perkRun(seed, {}, 15, o => o.find(id => R.PERKS.find(p => p.id === id).aug && id !== 'workaholic') || o[0]); assert.ok(inv.filter(id => R.perk(s, id)).length <= 1); }
});
ok('카드에 함께 못 가지는 글: 일머리 카드에는 일중독, 일중독 카드에는 일머리 (가진 특성 목록에도)', () => {
  const s = R.create(1); s.offer = ['hustle', 'workaholic', 'iron'];
  const [h, w, i] = R.offerView(s);
  assert.equal(h.excl, pName('workaholic') + '과 함께 가질 수 없다'); assert.equal(w.excl, pName('hustle') + '와 함께 가질 수 없다'); assert.equal(i.excl, '');
  s.offer = ['coinonly']; assert.ok(R.offerView(s)[0].excl.includes(pName('stockonly')) && R.offerView(s)[0].excl.includes(pName('beast')));
  s.offer = null; s.perks.hustle = 2; const v = R.perksView(s).find(p => p.id === 'hustle'); assert.ok(v.excl.includes(pName('workaholic')));
});
ok('일머리 · 일중독을 둘 다 가진 예전 저장: 깨지지 않고 둘 다 남으며, 그 뒤로 일머리 · 일중독은 더 뜨지 않는다', () => {
  const a = R.create(5); a.tier = 2; a.hp = 100; a.perks.hustle = 1; a.perks.workaholic = 1;
  const s = R.load(R.save(a)); assert.ok(s);
  assert.equal(R.perk(s, 'hustle'), 1); assert.equal(R.perk(s, 'workaholic'), 1);
  assert.equal(R.acts(s).find(x => x.id === 'flyer').pay, Math.round(T.pay_flyer * (1 + T.perk_hustle) * (1 + T.perk_workaholic) / 1000) * 1000);
  assert.equal(R.perksView(s).length, 2);
  s.tier = 3; s.cash = 1000 * M; s.hp = 100000; s.quest = 99; let looked = 0;
  while (s.lv < 15) { s.slot = 0; s.hp = 100000; R.doJob(s, 'flyer', 0.95); while (s.offer) { looked++; assert.ok(!s.offer.includes('hustle') && !s.offer.includes('workaholic'), String(s.offer)); R.pickPerk(s, s.offer[0]); } }
  assert.ok(looked >= 10); assert.equal(R.perk(s, 'hustle'), 1); assert.equal(R.perk(s, 'workaholic'), 1);
});

// ── 알바 강도 (하 · 중 · 상 · 최상) ─────────────────────────────
const JIDS = ['flyer', 'loading', 'store', 'delivery'], SCORES = [0.1, 0.5, 0.8, 0.95, null];
const jobS = (seed, hp) => { const s = R.create(seed || 1); s.tier = 2; s.quest = 99; s.hp = hp == null ? 100 : hp; return s; }; // 알바 넷이 다 보이고, 퀘스트 보상이 끼지 않는 판
const jobA = (s, id) => R.acts(s).find(a => a.id === id);
const lastJob = s => s.ev.filter(e => e.t === 'job').pop();
ok('강도: R.INT 는 하 · 중 · 상 · 최상, 알바 칸에 levels 넷 · any · int · use 가 붙고 예전 칸(pay · hp · ok)은 중의 값', () => {
  assert.deepEqual(R.INT, ['하', '중', '상', '최상']);
  const s = jobS(1, 100);
  for (const id of JIDS) {
    const a = jobA(s, id); assert.equal(a.levels.length, 4); assert.deepEqual(a.levels.map(l => l.name), R.INT);
    assert.equal(a.hp, T['hp_' + id]); assert.equal(a.levels[1].hp, a.hp); assert.equal(a.levels[1].pay, a.pay); assert.equal(a.ok, s.hp >= a.hp);
    a.levels.forEach((l, k) => { assert.equal(l.n, k); assert.equal(l.payMult, T['int_pay_' + k]); assert.equal(l.hpMult, T['int_hp_' + k]); assert.equal(l.pay, Math.round(a.pay * T['int_pay_' + k] / 1000) * 1000); assert.equal(l.ok, s.hp >= l.hp); });
    assert.equal(a.any, a.levels[0].ok); assert.equal(a.int, 1); assert.equal(a.use, 1);
  }
});
ok('강도: n 을 안 준 doJob 과 n = 1 인 doJob 은 판 상태가 완전히 같다 (여러 날 · 팁 · 사건을 켜고)', () => {
  withTune({ tip_p: 1, event_p: 0.5 }, () => {
    for (let seed = 1; seed <= 6; seed++) {
      const a = R.create(seed), b = R.create(seed);
      for (let k = 0; k < 15; k++) {
        for (const s of [a, b]) { if (s.event) R.choose(s, 'b'); if (s.den) R.denLeave(s); if (s.offer) R.pickPerk(s, safePerk(s)); }
        if (a.phase === 'night') { R.nextDay(a); R.nextDay(b); continue; }
        if (a.slot >= 3) { R.endDay(a); R.endDay(b); continue; }
        const j = R.acts(a).filter(x => x.kind === 'job' && x.ok).pop(), sc = SCORES[(seed + k) % SCORES.length];
        if (j) { R.doJob(a, j.id, sc); R.doJob(b, j.id, sc, 1); } else { R.doRest(a); R.doRest(b); }
        assert.equal(JSON.stringify(a), JSON.stringify(b), '씨앗 ' + seed + ' · ' + k + '번째');
      }
    }
  });
});
ok('강도: 일당 = round1k(중의 일당 × max(대충, 등급 배율 × 강도 배율)), 실수는 어느 강도에서나 같은 돈, 하에서도 대충보다 덜 받지 않는다', () => {
  for (const id of JIDS) for (let k = 0; k < 4; k++) {
    for (const [sc, g] of [[0.5, 'ok'], [0.8, 'good'], [0.95, 'perfect']]) {
      const s = jobS(1, 100), base = jobA(s, id).pay; assert.ok(R.doJob(s, id, sc, k));
      assert.equal(lastJob(s).pay, Math.round(base * Math.max(R.skipMult(s), T['mult_' + g] * T['int_pay_' + k]) / 1000) * 1000, id + ' ' + R.INT[k] + ' ' + g);
    }
    const m = jobS(1, 100), base = jobA(m, id).pay; R.doJob(m, id, 0.1, k);
    assert.equal(lastJob(m).pay, Math.round(base * Math.max(T.mult_miss, R.skipMult(m)) / 1000) * 1000, id + ' ' + R.INT[k] + ' 실수');
    const u = jobS(1, 100); R.doJob(u, id, null); assert.ok(lastJob(m).pay >= lastJob(u).pay);
  }
  const s = jobS(1, 100), u = jobS(1, 100); R.doJob(s, 'flyer', 0.5, 0); R.doJob(u, 'flyer', null); assert.ok(lastJob(s).pay >= lastJob(u).pay, '하 · 보통 ≥ 대충');
  const l = jobS(1, 100), lu = jobS(1, 100); l.perks.lazy = 2; lu.perks.lazy = 2; R.doJob(l, 'loading', 0.5, 0); R.doJob(lu, 'loading', null); assert.ok(R.skipMult(l) > T.mult_ok * T.int_pay_0); // 요령(두 장)으로 대충이 하 · 보통보다 커져도
  assert.equal(lastJob(l).pay, lastJob(lu).pay); assert.equal(lastJob(l).mult, R.skipMult(l));
});
ok('강도: 드는 체력은 levels[n].hp = max(1, round(hp × int_hp_n)), 알바 넷 모두 하 < 중 < 상 < 최상', () => {
  const want = { flyer: [10, 12, 13, 15], store: [10, 12, 13, 15], loading: [24, 28, 31, 35], delivery: [22, 26, 29, 33] }; // 기획서의 지금 값 (배달은 2026-11-25 에 30 → 26)
  for (const id of JIDS) {
    const hps = jobA(jobS(1, 100), id).levels.map(l => l.hp); assert.deepEqual(hps, want[id], id);
    for (let k = 0; k < 4; k++) { assert.equal(hps[k], Math.max(1, Math.round(T['hp_' + id] * T['int_hp_' + k]))); if (k) assert.ok(hps[k] > hps[k - 1]); const s = jobS(1, 100); R.doJob(s, id, 0.8, k); assert.equal(100 - s.hp, hps[k]); assert.equal(lastJob(s).hp, hps[k]); }
  }
  withTune({ hp_flyer: 1 }, () => assert.ok(jobA(jobS(1, 100), 'flyer').levels.every(l => l.hp >= 1)));
});
ok('강도: 체력이 모자란 강도는 ok false · can true(무리) · risk > 0. 대충은 체력이 될 때만, 체력이 딱 맞으면 무리가 아니고, 체력 0 이면 아무것도 못 한다', () => {
  const s = jobS(1, 12), L = jobA(s, 'flyer').levels; // 전단지 하 10 · 중 12 · 상 13 · 최상 15
  assert.equal(L[3].ok, false); assert.equal(L[3].can, true); assert.ok(L[3].risk >= T.collapse_min && L[3].risk < 1); assert.equal(L[1].ok, true); assert.equal(L[1].risk, 0);
  const t = jobS(1, 10), a = jobA(t, 'flyer'), tw = JSON.stringify(t); // 하 10 · 중 12
  assert.equal(a.ok, false); assert.equal(a.any, true); assert.equal(a.push, false); assert.equal(a.use, 0);
  assert.equal(R.doJob(t, 'flyer', null), false); assert.equal(R.doJob(t, 'flyer', null, 0), false, '대충은 n 과 무관하게 중의 체력'); assert.equal(JSON.stringify(t), tw);
  assert.ok(R.doJob(t, 'flyer', 0.8, 0)); assert.equal(t.hp, 0); assert.ok(!t.ev.some(e => e.t === 'collapse' || e.t === 'push_ok'), '체력이 딱 맞으면 무리가 아니다');
  const z = jobS(1, 8), za = jobA(z, 'flyer'); assert.equal(za.any, false); assert.equal(za.push, true); assert.equal(za.use, 0); assert.equal(za.why, '');
  const z0 = jobS(1, 0), z0a = jobA(z0, 'flyer'); assert.equal(z0a.push, false); assert.equal(z0a.use, -1); assert.ok(z0a.why); assert.equal(R.doJob(z0, 'flyer', 0.8, 0), false);
  for (const bad of [-1, 4, 1.5, NaN]) { const b = jobS(1, 100), bw = JSON.stringify(b); assert.equal(R.doJob(b, 'flyer', 0.8, bad), false, String(bad)); assert.equal(JSON.stringify(b), bw); }
  const r = jobS(1, 100), rw = JSON.stringify(r); assert.equal(R.doJob(r, 'rest', 0.8), false); assert.equal(JSON.stringify(r), rw); // 알바가 아닌 칸은 안 됨
});
ok('강도: 대충은 n 을 뭘 주든 결과가 같다 (중의 체력 · 대충 배율)', () => {
  const ref = jobS(3, 100); R.doJob(ref, 'loading', null); const want = JSON.stringify(ref);
  for (const k of [0, 1, 2, 3, 9, -1, 'x']) { const s = jobS(3, 100); assert.ok(R.doJob(s, 'loading', null, k)); assert.equal(JSON.stringify(s), want, String(k)); }
  assert.equal(100 - ref.hp, T.hp_loading); const e = lastJob(ref); assert.equal(e.int, 1); assert.equal(e.imult, 1); assert.equal(e.grade, 'skip');
});
ok('강도: setInt 가 기억되고(acts().int), 엉뚱한 값은 받지 않으며, use 는 체력에 따라 내려간다. inten 이 없는 예전 저장에서도 돈다', () => {
  const s = jobS(1, 100); assert.deepEqual(s.inten, {}); const ev0 = s.ev.length, r0 = [s.rng, s.rng2, s.rng3].join();
  assert.ok(R.setInt(s, 'flyer', 3)); assert.equal(jobA(s, 'flyer').int, 3); assert.equal(jobA(s, 'flyer').use, 3); assert.equal(jobA(s, 'store').int, 1);
  assert.equal(s.ev.length, ev0); assert.equal([s.rng, s.rng2, s.rng3].join(), r0, '난수 · 이벤트 없음');
  for (const bad of [-1, 4, 1.5, '2', NaN, null, undefined]) { assert.equal(R.setInt(s, 'flyer', bad), false, String(bad)); assert.equal(jobA(s, 'flyer').int, 3); }
  assert.equal(R.setInt(s, 'rest', 2), false); assert.equal(R.setInt(s, 'nope', 2), false); assert.deepEqual(Object.keys(s.inten), ['flyer']);
  for (const [hp, use] of [[15, 3], [14, 2], [13, 2], [12, 1], [11, 0], [10, 0], [9, 0], [0, -1]]) { s.hp = hp; assert.equal(jobA(s, 'flyer').use, use, 'hp ' + hp); assert.equal(jobA(s, 'flyer').push, hp === 9, 'hp ' + hp); } // 9: 어느 강도도 모자람 = 무리해서만(하부터)
  R.setInt(s, 'flyer', 1); s.hp = 100; assert.equal(jobA(s, 'flyer').use, 1, '기억한 강도보다 높이 올리지 않음');
  const old = jobS(2, 100); delete old.inten; const o = R.load(R.save(old)); assert.ok(o);
  assert.equal(jobA(o, 'flyer').int, 1); assert.ok(R.doJob(o, 'flyer', 0.8, 2)); assert.ok(R.setInt(o, 'store', 0)); assert.equal(jobA(o, 'store').int, 0);
});
ok('강도: 최상으로 기억시켜도 사업 자동 수입(중의 일당 기준)과 일중독의 쉬기 막힘(중 기준)은 그대로', () => {
  const mk = () => { const s = jobS(1, 100); s.tier = 5; s.biz = 2; return s; }, a = mk(), b = mk();
  for (const id of JIDS) R.setInt(b, id, 3);
  const auto = s => R.acts(s).find(x => x.kind === 'rest').auto; assert.ok(auto(a) > 0); assert.equal(auto(b), auto(a));
  const best = Math.max(...R.acts(a).filter(x => x.kind === 'job').map(x => x.pay)); assert.equal(auto(a), Math.round(best * T.mult_ok * T.biz_auto_2 / 1000) * 1000);
  const w = jobS(1, 0); w.tier = 0; w.perks.workaholic = 1; // 서울역: 전단지 · 상하차만 (편의점 중 9 가 끼지 않게)
  for (const id of JIDS) R.setInt(w, id, 3); assert.equal(jobA(w, 'flyer').int, 3);
  const rest = () => R.acts(w).find(x => x.kind === 'rest').ok;
  w.hp = 12; assert.equal(rest(), false, '전단지 중이 되면 쉬지 못함 (최상이 안 돼도)');
  w.hp = 10; assert.equal(jobA(w, 'flyer').any, true); assert.equal(rest(), true, '하만 되면 쉴 수 있음');
});
ok('강도: job 이벤트 — pay = round1k(base × mult × comboMult × extra), int · intName · gmult, imult 는 실수 · 대충이면 1', () => {
  for (const k of [0, 1, 2, 3]) for (const sc of SCORES) for (const [combo, extra] of [[0, 1], [4, 1.5]]) {
    const s = jobS(1, 100); s.combo = combo; if (extra !== 1) s.buff.nextJob = extra;
    assert.ok(R.doJob(s, 'delivery', sc, k)); const e = lastJob(s), n = sc == null ? 1 : k;
    assert.equal(e.pay, Math.round(e.base * e.mult * e.comboMult * e.extra / 1000) * 1000); assert.equal(e.base, jobA(jobS(1, 100), 'delivery').pay); assert.equal(e.extra, extra);
    assert.equal(e.int, n); assert.equal(e.intName, R.INT[n]); assert.equal(e.hp, jobA(jobS(1, 100), 'delivery').levels[n].hp);
    if (e.grade === 'miss' || e.grade === 'skip') { assert.equal(e.imult, 1); assert.equal(e.mult, e.gmult); }
    else { assert.equal(e.imult, T['int_pay_' + k]); assert.equal(e.gmult, T['mult_' + e.grade]); assert.equal(e.mult, Math.max(R.skipMult(s), e.gmult * e.imult)); }
  }
});
ok('강도: 숙련도 횟수 · 콤보 · 경험치 · 레벨은 강도와 무관 (같은 점수로 강도만 달리한 두 판)', () => {
  const sc = [0.95, 0.8, 0.5, 0.95, 0.1, 0.8, 0.95, 0.95, 0.5, 0.8, null, 0.95];
  const run = k => { const s = jobS(4, 100); s.cash = 100 * M; sc.forEach(x => { s.slot = 0; s.hp = 100; s.offer = null; R.doJob(s, 'store', x, k); }); return s; };
  const lo = run(0), hi = run(3);
  for (const key of ['jobs', 'combo', 'xp', 'lv', 'picks']) assert.deepEqual(lo[key], hi[key], key);
  assert.equal(lo.stats.comboBest, hi.stats.comboBest); assert.equal(lo.stats.perfect, hi.stats.perfect); assert.equal(lo.stats.jobsDone, hi.stats.jobsDone);
  assert.ok(hi.stats.alba > lo.stats.alba);
});
ok('강도: 하다 만 알바(quitJob) — 돈 · 숙련 · 콤보 · 경험치는 대충과 같고 체력은 시작한 강도만큼(남은 체력까지만), 하만 되는 체력에서도 칸을 쓴다', () => {
  const ref = jobS(1, 100); ref.combo = 3; R.doJob(ref, 'flyer', null); const skip = lastJob(ref);
  const t = jobS(1, 10); t.combo = 3; const L0 = jobA(t, 'flyer').levels[0], c0 = t.cash, x0 = t.xp; // 하 10 · 중 12: 대충은 못 함
  assert.ok(R.quitJob(t, 'flyer', 0)); assert.equal(t.slot, 1); assert.equal(10 - t.hp, L0.hp); assert.equal(t.cash - c0, skip.pay); assert.equal(t.xp - x0, ref.xp - jobS(1, 100).xp);
  assert.equal(t.jobs.flyer, 0); assert.equal(t.combo, 0); const e = lastJob(t); assert.equal(e.grade, 'skip'); assert.equal(e.int, 0); assert.equal(e.hp, L0.hp); assert.equal(e.pay, skip.pay);
  const u = jobS(1, 100), L3 = jobA(u, 'loading').levels[3]; assert.ok(R.quitJob(u, 'loading', 3)); assert.equal(100 - u.hp, L3.hp); assert.equal(u.jobs.loading, 0); assert.equal(lastJob(u).imult, 1);
  const v = jobS(1, 25); assert.ok(R.quitJob(v, 'loading', 3)); assert.equal(v.hp, 0); assert.equal(lastJob(v).hp, 25); // 최상 30 인데 남은 25: 남은 만큼
  const z = jobS(1, 0); assert.ok(R.quitJob(z, 'flyer', 2)); assert.equal(z.slot, 1); assert.equal(z.hp, 0);
  withTune({ job_per_day: 1 }, () => { const q = jobS(1, 100); assert.ok(R.doJob(q, 'flyer', 0.8, 1)); const c = q.cash; assert.equal(R.quitJob(q, 'flyer', 1), false, '오늘 이미 한 알바는 하다 만 것으로도 다시 안 된다'); assert.equal(q.cash, c); assert.equal(q.slot, 1); assert.ok(R.quitJob(q, 'loading', 1)); });
  const w = jobS(1, 100); assert.ok(R.quitJob(w, 'store', 'x')); assert.equal(100 - w.hp, T.hp_store); // 엉뚱한 강도는 중
  const d = jobS(1, 100); d.slot = 3; const dw = JSON.stringify(d); assert.equal(R.quitJob(d, 'flyer', 1), false); assert.equal(JSON.stringify(d), dw); // canAct 가 아닐 때만 false
});
ok('강도: 체력이 안 드는 알바(hp_ 설정 0)는 어느 강도도 체력 0 · 체력 0 에서도 됨', () => {
  withTune({ hp_flyer: 0 }, () => { const s = jobS(1, 0), a = jobA(s, 'flyer'); assert.deepEqual(a.levels.map(l => l.hp), [0, 0, 0, 0]); assert.ok(a.levels.every(l => l.ok) && a.ok && a.any); assert.ok(R.doJob(s, 'flyer', 0.8, 3)); assert.equal(s.hp, 0); });
});
ok('강도: 저장의 강도 값이 엉뚱해도(7 · -1 · 1.5 · "2" · null) acts 가 돌고 중으로 읽는다', () => {
  for (const bad of [7, -1, 1.5, '2', null, NaN]) { const s = jobS(1, 100); s.inten = { flyer: bad }; const a = jobA(s, 'flyer'); assert.equal(a.int, 1, String(bad)); assert.equal(a.use, 1); }
});

// ── 2026-11-19: 체력(컨디션 · 무리 · 쓰러짐 · 사 먹기) · 신용과 대출 · 전세 · 부동산 시세와 상가 · 종목과 수량 매매 · 공부 성장 · 가게 · 꿈 ──
const real = fn => withTune(REAL, fn); // 진짜 설정 값으로 (2026-11-19 까지의 것)
const now = fn => withTune(Object.assign({}, REAL, NOW), fn); // 2026-11-21 의 것까지 전부 진짜 값으로
ok('컨디션: 체력이 70% 이상이면 쌩쌩(일당 +), 25% 아래면 지침(일당 −) — 일을 시작할 때의 체력으로, 사업 자동 수입에는 안 붙는다', () => real(() => {
  const pay = hp => jobA(jobS(1, hp), 'store').pay, r1k = v => Math.round(v / 1000) * 1000;
  assert.equal(R.condOf(jobS(1, 70)), 'good'); assert.equal(R.condOf(jobS(1, 69)), 'ok'); assert.equal(R.condOf(jobS(1, 25)), 'ok'); assert.equal(R.condOf(jobS(1, 24)), 'tired');
  assert.equal(pay(100), r1k(T.pay_store * (1 + T.cond_good_pay))); assert.equal(pay(50), T.pay_store); assert.equal(pay(20), r1k(T.pay_store * (1 - T.cond_tired_cut)));
  const s = jobS(1, 100); R.doJob(s, 'store', 0.5); assert.equal(lastJob(s).base, pay(100)); assert.equal(lastJob(s).cond, 1 + T.cond_good_pay);
  const a = home(1e9); climb(a, 4); R.bizUp(a); a.hp = 100; const hi = R.acts(a).find(x => x.kind === 'rest').auto; a.hp = 10; assert.ok(hi > 0); assert.equal(R.acts(a).find(x => x.kind === 'rest').auto, hi, '자동 수입은 컨디션과 무관');
}));
ok('무리: 체력이 모자란 채 일하면 끝나고 쓰러질 수 있다 — 응급실비 · 오늘 남은 칸 · 내일 오전을 잃고, 그 밤은 병원에서(찜질방 요금 · 끼니 없음 · 회복 35)', () => real(() => {
  withTune({ collapse_min: 1 }, () => { // 반드시 쓰러지게
    const s = jobS(1, 5); s.cash = 100 * M; s.movedDay = 1; const c = s.cash;
    assert.ok(R.doJob(s, 'loading', 0.8, 1)); const e = s.ev.find(x => x.t === 'collapse'); assert.ok(e); assert.equal(e.lost, 2); assert.equal(e.fee, T.hospital_fee); assert.equal(s.slot, 3); assert.equal(s.hp, 0); assert.equal(s.combo, 0);
    assert.equal(s.cash, c + lastJob(s).pay - T.hospital_fee); assert.equal(s.stats.collapsed, 1); assert.equal(s.market.tick, 17 + 3, '누워 있어도 시세는 세 칸 흐른다'); assert.equal(lastJob(s).hp, 5, '남은 체력까지만 쓴다');
    R.endDay(s); assert.equal(s.hp, Math.min(T.hospital_sleep, T.sleep_gosiwon), '병원의 밤은 hospital_sleep 까지, 사는 곳(고시원)의 회복을 넘지 않는다'); assert.ok(s.last.notes.some(n => /병원/.test(n.text)));
    R.nextDay(s); assert.equal(s.slot, 1, '다음 날 오전을 잃는다'); assert.ok(s.ev.some(x => x.t === 'sick')); assert.equal(s.market.tick, 17 + 4);
    R.doRest(s); R.doRest(s); R.endDay(s); R.nextDay(s); assert.equal(s.slot, 0, '그다음 날은 멀쩡');
    const t = R.create(2); t.tier = 1; t.cash = 300 * M; t.hp = 3; t.quest = 99; R.doJob(t, 'flyer', 0.8, 1); assert.ok(t.ev.some(x => x.t === 'collapse')); const tc = t.cash; R.endDay(t);
    assert.equal(t.cash, tc, '병원에서 잔 밤은 찜질방 요금 · 끼니가 안 나간다'); assert.equal(t.tier, 1);
    const u = jobS(3, 5); u.cash = 0; u.movedDay = 1; R.doJob(u, 'flyer', 0.1, 1); const eu = u.ev.find(x => x.t === 'collapse'); assert.ok(eu.owe > 0 && eu.paid + eu.owe === eu.fee); assert.equal(u.arrears, eu.owe, '못 낸 병원비는 밀린 돈으로'); assert.equal(u.cash, 0);
  });
  withTune({ collapse_min: 0, collapse_base: 0 }, () => { // 딱 1 모자람: 거의 안 쓰러진다 (확률 = 모자란 몫)
    let fell = 0; for (let seed = 1; seed <= 200; seed++) { const s = jobS(seed, T.hp_loading - 1); R.doJob(s, 'loading', 0.8, 1); if (s.ev.some(x => x.t === 'collapse')) fell++; else assert.ok(s.ev.some(x => x.t === 'push_ok')); }
    assert.ok(fell > 0 && fell < 30, '쓰러진 판 ' + fell + ' / 200');
  });
  const s = jobS(1, 12); assert.equal(Math.round(jobA(s, 'loading').levels[1].risk * 100), Math.round(Math.max(T.collapse_min, (T.hp_loading - 12) / T.hp_loading + T.collapse_base) * 100), '카드에 보이는 확률 = 모자란 몫 + collapse_base');
}));
ok('같은 알바는 하루에 한 번: 한 번 하면 그날은 마감(대충 · 무리도 안 됨), 다음 날 다시 열린다. 다른 알바는 그대로', () => real(() => {
  const s = jobS(1, 100); assert.ok(R.doJob(s, 'store', 0.8)); const a = jobA(s, 'store');
  assert.equal(a.closed, true); assert.equal(a.ok, false); assert.equal(a.any, false); assert.equal(a.push, false); assert.ok(/오늘은 이 알바를 마쳤습니다/.test(a.why)); assert.ok(a.levels.every(L => !L.ok && !L.can && L.risk === 0));
  assert.equal(R.doJob(s, 'store', 0.8), false); assert.equal(R.doJob(s, 'store', null), false); assert.equal(s.slot, 1);
  assert.equal(jobA(s, 'flyer').closed, false); assert.ok(R.doJob(s, 'flyer', null), '대충도 한 번으로 센다'); assert.equal(jobA(s, 'flyer').closed, true);
  R.doRest(s); R.endDay(s); R.nextDay(s); assert.equal(jobA(s, 'store').closed, false); assert.ok(R.doJob(s, 'store', 0.8));
  const w = jobS(1, 100); w.perks.workaholic = 1; for (const id of ['flyer', 'loading', 'store']) R.doJob(w, id, 0.8); w.slot = 0; w.hp = 100; // 일중독: 남은 알바가 있으면 못 쉰다
  assert.equal(R.acts(w).find(x => x.kind === 'rest').ok, false); R.doJob(w, 'delivery', 0.8); w.slot = 0; assert.equal(R.acts(w).find(x => x.kind === 'rest').ok, true, '할 알바가 없으면 쉴 수 있다');
  withTune({ job_per_day: 0 }, () => { const u = jobS(1, 100); R.doJob(u, 'store', 0.8); assert.ok(R.doJob(u, 'store', 0.8), '0 이면 제한 없음'); });
}));
ok('사 먹기: 하루 한 번, 칸을 쓰지 않고 돈으로 체력을 채운다 (고기 한 상은 사는 곳에 따라 비싸진다)', () => real(() => {
  const s = R.create(1); s.cash = 10 * M; s.hp = 30;
  assert.deepEqual(R.shopView(s).foods.map(f => [f.id, f.cost, f.hp, f.ok]), [['kimbap', T.food_1_cost, T.food_1_hp, true], ['gukbap', T.food_2_cost, T.food_2_hp, true], ['feast', T.food_3_cost, T.food_3_hp, true]]);
  assert.ok(R.eat(s, 'gukbap')); assert.equal(s.hp, 30 + T.food_2_hp); assert.equal(s.cash, 10 * M - T.food_2_cost); assert.equal(s.slot, 0); assert.equal(s.stats.meals, 1);
  assert.equal(R.eat(s, 'kimbap'), false, '하루 한 번'); assert.ok(R.shopView(s).foods.every(f => !f.ok && /하루 한 번/.test(f.why)));
  day(s); assert.ok(R.eat(s, 'kimbap'), '다음 날은 다시');
  const p = R.create(1); p.cash = 1000; assert.equal(R.eat(p, 'kimbap'), false); assert.equal(R.eat(p, 'nope'), false);
  const h = home(1e9); climb(h, 5); assert.equal(R.shopView(h).foods[2].cost, T.food_3_cost * T.tier_scale_5); assert.equal(R.shopView(h).foods[1].cost, T.food_2_cost);
  const f = R.create(1); f.cash = 10 * M; f.hp = 99; assert.ok(R.eat(f, 'feast')); assert.equal(f.hp, 100, '최대 체력을 넘지 않는다');
}));
ok('신용: 350점(7등급 = 대출 불가)에서 시작 — 주소 · 제때 낸 정산으로 오르고 밀리면 크게 깎인다. 마이너스 통장은 이자만 일요일에 나가고, 정산이 모자라면 한도 안에서 자동으로 빌려 낸다', () => real(() => withTune({ credit_title: 0 }, () => {
  const z = R.create(1); let v = R.creditView(z); assert.equal(v.score, T.credit_start); assert.equal(v.grade, 7); assert.equal(v.limit, 0); assert.equal(v.open, false); assert.equal(R.borrow(z, 10 * M), false);
  const s = R.create(1); s.quest = 99; s.cash = 300 * M; R.move(s, 1); R.move(s, 2); v = R.creditView(s);
  assert.equal(v.score, T.credit_start + T.credit_addr); assert.equal(v.grade, 6); assert.ok(v.open); assert.equal(v.limit, Math.round(T.cl_limit_2 * T.cl_mult_6 / 10000) * 10000); assert.equal(v.rate, T.cl_rate_6); assert.equal(v.ltv, T.ltv_6);
  assert.ok(s.ev.some(e => e.t === 'credit' && e.delta === T.credit_addr && /주소/.test(e.why)));
  const w = R.worth(s), c0 = s.cash; assert.ok(R.borrow(s, 20 * M)); assert.equal(s.cl, 20 * M); assert.equal(s.cash, c0 + 20 * M); assert.equal(R.worth(s), w, '빌린 돈은 빚 — 순자산 그대로'); assert.equal(R.borrow(s, 10 * M), false, '한도'); assert.equal(R.borrow(s, 5000), false, '만 원 단위');
  toSunday(s); const b = R.bill(s); assert.equal(b.credit, Math.round(20 * M * T.cl_rate_6 / 1000) * 1000); assert.equal(b.amt, b.week + b.credit); assert.equal(R.billName(b), '고정비 · 이자'); const c = s.cash; R.endDay(s);
  assert.equal(s.cash, c - b.amt); assert.equal(s.cl, 20 * M, '이자만 나가고 원금은 그대로'); assert.ok(s.last.expense.some(r => r.label === '마이너스 통장 이자' && r.amt === b.credit)); assert.equal(s.credit, T.credit_start + T.credit_addr + T.credit_ontime);
  R.nextDay(s); assert.ok(R.repayCl(s, 5 * M)); assert.equal(s.cl, 15 * M); assert.ok(R.repayCl(s, 1e9)); assert.equal(s.cl, 0); assert.equal(R.repayCl(s, M), false);
  s.cash = 0; toSunday(s); s.cash = R.bill(s).amt - 10 * M; R.endDay(s); assert.equal(s.cl, 10 * M, '모자란 100,000원을 자동으로 빌림'); assert.ok(s.last.billed.paid); assert.equal(s.cash, 0); assert.ok(s.last.notes.some(n => /마이너스 통장에서 100,000원/.test(n.text)));
  const sc1 = s.credit; R.nextDay(s); s.cash = 0; toSunday(s); s.cash = 0; R.endDay(s); assert.equal(s.last.billed.paid, false, '한도로 다 못 메우면 빌리지 않고 연체'); assert.equal(s.cl, 10 * M); assert.equal(s.credit, sc1 - T.credit_late);
  for (const [score, g] of [[300, 7], [399, 7], [400, 6], [500, 5], [600, 4], [700, 3], [800, 2], [900, 1], [1000, 1]]) { s.credit = score; assert.equal(R.creditGrade(s), g, String(score)); }
  s.credit = 950; s.tier = 5; assert.equal(R.creditView(s).limit, T.cl_limit_5 * T.cl_mult_1); s.tier = 2; s.credit = 350; assert.equal(R.creditView(s).limit, 0);
  s.credit = 700; const lim = [2, 3, 4, 5, 6, 7, 8].map(t => { s.tier = t; return R.creditView(s).limit; }); for (let i = 1; i < lim.length; i++) assert.ok(lim[i] > lim[i - 1], '사는 곳이 올라가면 한도가 커진다');
  const t = R.create(1); t.cash = 100 * M; t.quest = 99; const s0 = t.credit; withTune({ credit_title: REAL.credit_title == null ? 25 : 25 }, () => { R.doRest(t); }); assert.equal(t.credit, s0 + 25, '칭호가 오르면 신용도 오른다');
})));
ok('주담대는 신용등급을 따른다: 빌릴 수 있는 몫(1등급 80% … 6등급 40%, 7등급은 대출 없음)과 이자(등급의 이자 × mort_k). 빌릴 때의 이자가 끝까지 간다', () => real(() => {
  const mk = score => { const s = home(1e9); climb(s, 4); s.credit = score; return s; };
  for (const [score, g] of [[950, 1], [650, 4], [450, 6]]) { const s = mk(score), i = R.homeInfo(s, 5); assert.equal(i.grade, g); assert.equal(i.ltv, T['ltv_' + g]); assert.equal(i.loanMax, Math.floor(R.homePrice(s, 5) * T['ltv_' + g] / 10000) * 10000); assert.equal(i.rate, Math.round(T['cl_rate_' + g] * T.mort_k * 10000) / 10000); }
  const z = mk(350); assert.equal(R.homeInfo(z, 5).loanMax, 0); z.cash = 0; assert.ok(/신용등급/.test(R.homeInfo(z, 5).why), R.homeInfo(z, 5).why);
  const s = mk(650), i = R.homeInfo(s, 5); assert.ok(R.buyHome(s, 5, i.loanMax)); assert.equal(s.loan.rate, i.rate); s.credit = 950; assert.equal(R.loanView(s).rate, i.rate, '등급이 올라도 이미 빌린 대출의 이자는 그대로');
  toSunday(s); assert.equal(R.bill(s).interest, Math.round(s.loan.balance * i.rate / 1000) * 1000);
}));
ok('전세는 한 칸뿐: 아파트부터는 사는 것뿐이고(전세로는 못 들어간다), 전세에서 두 번 밀리면 보증금을 돌려받아 밀린 돈을 갚고 원룸으로 내려간다', () => real(() => {
  const s = home(1e9); climb(s, 4); assert.equal(R.leaseOf(s), 'jeonse'); assert.equal(s.deposit, T.jeonse_dep); assert.equal(R.weekCost(s), T.jeonse_week); assert.deepEqual(R.HOMES[4].lease, ['jeonse']); assert.equal(R.HOMES[4].kind, 'rent');
  for (const t of [5, 6, 7, 8]) { assert.deepEqual(R.HOMES[t].lease, ['own']); assert.equal(R.HOMES[t].kind, 'own'); }
  const i = R.homeInfo(s, 5); assert.deepEqual(i.leases, ['own']); assert.equal(i.deposit, 0); assert.equal(i.sell, T.jeonse_dep, '집을 살 때 전세 보증금이 보태진다'); assert.equal(R.goalView(s).jeonse, 0);
  s.credit = 350; s.cash = 0; toSunday(s); s.cash = 0; R.endDay(s); assert.equal(s.last.billed.paid, false); R.nextDay(s); s.cash = 0; toSunday(s); s.cash = 0; const dep = s.deposit; R.endDay(s); // 마이너스 통장이 없게(7등급) 해 두고 두 번 밀린다
  assert.equal(s.last.billed.evicted, true); assert.equal(s.tier, 3); assert.equal(R.leaseOf(s), 'rent'); assert.equal(s.deposit, T.oneroom_dep, '돌려받은 보증금에서 원룸 보증금을 건다'); assert.equal(s.homeVal, 0); assert.equal(s.arrears, 0);
  assert.ok(s.cash > 0 && s.cash < dep - T.oneroom_dep, '보증금에서 밀린 돈과 새 보증금을 빼고 남은 돈: ' + s.cash);
}));
ok('부동산 시세: 일요일 밤마다 움직이고(같은 판 코드면 내가 뭘 하든 같다) 집값 · 가진 집의 값 · 상가 값 · 뚝딱건설이 따라간다', () => real(() => {
  const a = R.create(77), b = home(1e10, 77); a.quest = 99; climb(b, 4); const v0 = b.homeVal;
  assert.equal(a.re.idx, 1);
  for (let d = 0; d < 21; d++) { day(a); day(b, s => R.doJob(s, 'flyer', 0.8) || R.doRest(s)); for (const s of [a, b]) { s.offer = null; s.picks = 0; if (s.event) R.choose(s, 'b'); } } // 특성(발품)이 집값을 깎지 않게 고르지 않는다
  assert.equal(a.day, 22); assert.equal(a.re.hist.length, 4); assert.notEqual(a.re.idx, 1); assert.equal(a.re.idx, b.re.idx, '같은 씨앗 = 같은 시세');
  assert.equal(R.homePrice(b, 5), Math.round(T.price_apt * b.re.idx / 10000) * 10000); assert.ok(Math.abs(b.homeVal - v0 * b.re.idx) <= 3 * M, '가진 집의 값도 시세만큼'); assert.equal(a.market.px.build, b.market.px.build);
  const pv = R.propView(b); assert.equal(pv.idx, b.re.idx); assert.equal(pv.rows[0].price, Math.round(T.prop_1 * b.re.idx / 10000) * 10000); assert.equal(pv.home, b.homeVal);
  const s = R.create(78); s.quest = 99; toSunday(s); s.ev.length = 0; const bd = s.market.px.build; R.endDay(s); const e = s.ev.find(x => x.t === 're'); assert.ok(e && Math.abs(e.pct - (s.re.idx - 1)) < 1e-9);
  assert.ok(Math.abs(Math.log(s.market.px.build / bd) - T.bd_beta * Math.log(s.re.idx)) < 1e-9, '뚝딱건설은 시세가 움직인 만큼의 bd_beta 배');
}));
ok('상가: 사면 값은 자산으로 남고 취득세 · 중개비만 쓴 돈, 일요일 밤마다 임대수익이 먼저 들어와 정산을 메우고, 비면 0. 팔면 중개비를 뗀다', () => real(() => withTune({ prop_vacant_p: 0, re_sigma: 0, re_boom: 0, re_flat: 0, re_slump: 0 }, () => {
  const s = home(1e9), r1 = v => Math.round(v / 1000) * 1000, v = R.propView(s);
  assert.deepEqual(v.rows.map(r => [r.id, r.open]), [['stall', true], ['shop', false], ['bldg', false], ['office', false], ['tower', false]]); assert.equal(R.buyProp(s, 'shop'), false); assert.equal(R.buyProp(s, 'nope'), false);
  const r = v.rows[0]; assert.equal(r.price, T.prop_1); assert.equal(r.tax, r1(T.prop_1 * T.prop_tax)); assert.equal(r.cost, r.price + r.tax); assert.equal(r.rent, r1(T.prop_1 * T.prop_yield));
  const w = R.worth(s), c = s.cash; assert.ok(R.buyProp(s, 'stall')); assert.equal(s.cash, c - r.cost); assert.equal(R.worth(s), w - r.tax, '순자산은 세금만큼만 준다'); assert.equal(R.buyProp(s, 'stall'), false, '한 채씩');
  assert.equal(R.weekIncome(s).rent, r.rent); toSunday(s); const b = R.bill(s); assert.equal(b.income, r.rent); assert.equal(b.net, b.amt - r.rent);
  const c2 = s.cash; R.endDay(s); assert.equal(s.cash, c2 + r.rent - b.amt); assert.ok(s.last.income.some(x => x.label === '임대수익' && x.amt === r.rent)); assert.equal(s.stats.rent, r.rent); assert.equal(s.last.billed.income, r.rent);
  R.nextDay(s); s.props.stall.vacant = 2; assert.equal(R.weekIncome(s).rent, 0, '비면 임대수익 없음'); toSunday(s); R.endDay(s); assert.equal(s.props.stall.vacant, 1); assert.ok(!s.last.income.some(x => x.label === '임대수익'));
  R.nextDay(s); toSunday(s); R.endDay(s); assert.equal(s.props.stall.vacant, 0); assert.ok(s.last.notes.some(n => /새 세입자/.test(n.text))); R.nextDay(s);
  const c3 = s.cash, w3 = R.worth(s), fee = r1(r.price * T.prop_fee); assert.ok(R.sellProp(s, 'stall')); assert.equal(s.cash, c3 + r.price - fee); assert.equal(R.worth(s), w3 - fee); assert.equal(R.sellProp(s, 'stall'), false); assert.equal(s.stats.propGain, -fee);
  withTune({ prop_vacant_p: 1 }, () => { const t = home(1e9); R.buyProp(t, 'stall'); toSunday(t); R.endDay(t); assert.ok(t.props.stall.vacant >= 1 && t.props.stall.vacant <= 2); assert.ok(t.last.notes.some(n => /세입자가 나갔습니다/.test(n.text))); });
})));
ok('주식: 종목은 사는 곳을 따라 열리고(찜질방 셋 → 고시원 여섯 → 원룸 아홉), 수량으로 사고판다 (한 주 값 + 수수료)', () => real(() => {
  const s = R.create(5); s.cash = 100 * M; assert.deepEqual(R.holdings(s).rows.map(r => r.id), []); assert.equal(R.buyUnits(s, 'daejang', 1), false);
  R.move(s, 1); assert.deepEqual(R.holdings(s).rows.map(r => r.id), ['daejang', 'bank', 'buldak']); assert.equal(R.buyUnits(s, 'hantang', 1), false, '아직 안 보이는 종목'); assert.equal(R.visible(s, 'hantang'), false);
  const px = s.market.px.daejang, max = R.maxUnits(s, 'daejang'), c = s.cash; assert.equal(max, Math.floor(c / (px * (1 + T.fee)))); assert.equal(R.holdings(s).rows[0].max, max);
  assert.equal(R.buyUnits(s, 'daejang', max + 1), false); assert.equal(R.buyUnits(s, 'daejang', 0), false); assert.equal(R.buyUnits(s, 'daejang', 1.9), true, '소수는 내림'); assert.equal(s.hold.daejang.units, 1);
  const cost = Math.round(px + Math.round(px * T.fee)); assert.equal(s.cash, c - cost); assert.equal(s.hold.daejang.cost, cost);
  assert.ok(R.buyUnits(s, 'daejang', 6)); assert.equal(s.hold.daejang.units, 7); assert.ok(R.sellUnits(s, 'daejang', 3)); assert.equal(s.hold.daejang.units, 4); assert.ok(R.sellUnits(s, 'daejang', 99)); assert.equal(s.hold.daejang.units, 0); assert.equal(R.sellUnits(s, 'daejang', 1), false);
  s.cash = 100 * M; R.move(s, 2); assert.deepEqual(R.holdings(s).rows.map(r => r.id), ['daejang', 'bank', 'buldak', 'battery', 'hantang', 'etf']);
  s.cash = 1000 * M; R.move(s, 3); assert.deepEqual(R.holdings(s).rows.map(r => r.id), ['daejang', 'bank', 'buldak', 'battery', 'hantang', 'game', 'build', 'etf', 'gold']);
  for (let d = 0; d < 10; d++) { const t = R.create(40 + d); t.tier = 1; day(t); assert.ok(R.todayNews(t).every(n => n.asset === 'coin' || R.visible(t, n.asset)), '안 보이는 종목의 소식은 안 뜬다'); }
  assert.equal(R.ASSETS.length, 16); assert.ok(R.SHOCKS.some(k => k.asset === 'battery') && R.SHOCKS.some(k => k.asset === 'game'));
}));
ok('배당: 튼튼은행은 일요일 밤, 지난 정산 뒤로 내내 들고 있던 만큼만 준다 (일요일에 사서 받고 파는 길은 없다)', () => real(() => {
  const s = R.create(5); s.quest = 99; s.cash = 5000 * M; R.move(s, 1); R.move(s, 2);
  assert.ok(R.buyUnits(s, 'bank', 100)); assert.equal(R.weekIncome(s).div, 0, '산 주에는 없다'); toSunday(s); R.endDay(s); assert.ok(!s.last.income.some(x => /배당/.test(x.label))); assert.equal(s.hold.bank.min, 100);
  R.nextDay(s); R.sellUnits(s, 'bank', 40); R.buyUnits(s, 'bank', 500); assert.equal(s.hold.bank.min, 60); toSunday(s);
  const div = Math.round(60 * s.market.px.bank * T.bk_div / 1000) * 1000; assert.ok(div > 0); assert.equal(R.bill(s).div, div); R.endDay(s);
  assert.ok(s.last.income.some(x => /배당/.test(x.label) && x.amt === div)); assert.equal(s.hold.bank.min, 560); assert.equal(s.stats.div, div);
}));
ok('꿀잼게임즈: 신작 발표(알림) → 사흘 뒤 출시 칸에 흥행이면 급등 · 혹평이면 급락, 리포트는 발표 뒤에만 기울기를 말하고 출시 날 채점된다', () => real(() => {
  let hit = 0, flop = 0, graded = 0;
  for (let seed = 1; seed <= 14; seed++) {
    const s = R.create(seed); s.tier = 3; s.quest = 99; s.cash = 1e8; let alertTick = -1, launched = null;
    for (let d = 0; d < 40 && !launched; d++) {
      for (let k = 0; k < 3 && !launched; k++) {
        s.hp = 100; s.ev.length = 0; const p0 = s.market.px.game;
        if (alertTick >= 0 && k === 2) { const keep = s.market.news; s.market.news = keep.filter(x => x.day <= s.day); try { R.doStudy(s); } finally { s.market.news = keep; } } else R.doRest(s); // 알아낼 것을 꿀잼게임즈(와 한탕바이오)로 좁혀서
        if (s.ev.some(e => e.t === 'gm_alert')) { alertTick = s.market.tick; assert.ok(R.gmAlert(s)); }
        const sh = s.ev.find(e => e.t === 'shock' && e.launch);
        if (sh && alertTick >= 0) { launched = sh; assert.equal(s.market.tick - alertTick, T.g_hype_ticks); const mv = s.market.px.game / p0 - 1; assert.ok(sh.pct > 0 ? mv > 0.05 : mv < -0.08, seed + ' ' + mv); if (s.ev.some(e => e.t === 'report_check' && e.list[0].asset === 'game')) graded++; }
      }
      if (!launched) { R.endDay(s); R.nextDay(s); s.event = null; s.offer = null; }
    }
    assert.ok(launched, seed + ': 40일 안에 한 번은 출시'); if (launched.pct > 0) hit++; else flop++;
  }
  assert.ok(hit > 0 && flop > 0 && graded > 0, hit + '/' + flop + '/' + graded);
  const q = R.create(3); q.tier = 3; q.hp = 100; q.market.news = []; q.market.ht = { phase: 'quiet', left: 9 }; q.market.gm = { phase: 'quiet', left: 9 }; assert.equal(R.studyPool(q), 0, '발표 전에는 알아낼 것이 없다');
  q.market.gm = { phase: 'hype', left: 5, hit: true, hint: 0.1, from: q.market.px.game }; assert.equal(R.studyPool(q), 1); assert.ok(R.doStudy(q)); const gh = R.hintsView(q)[0]; assert.equal(gh.kind, 'gm'); assert.equal(gh.dir, 1); assert.ok(/흥행 쪽/.test(gh.text)); assert.equal(R.studyPool(q), 0, '같은 신작은 한 번만');
}));
ok('공부 = 성장: 공부한 횟수가 쌓여 단계가 오른다 — 정확도(2 · 4 · 6단계), 한 번에 두 종목(3단계), 부동산 전망(4단계), 속보 경보(5단계)', () => real(() => {
  const s = R.create(4); s.tier = 3; s.quest = 99; const v = R.knowView(s);
  assert.equal(v.lv, 1); assert.equal(v.picks, 1); assert.equal(v.acc, T.study_acc); assert.equal(v.next, T.know_n2); assert.equal(v.list.length, 6); assert.ok(v.nextGain);
  const lvAt = x => { s.know = x; return R.knowLv(s); };
  assert.deepEqual([0, T.know_n2 - 1, T.know_n2, T.know_n3, T.know_n4, T.know_n5, T.know_n6, 99].map(lvAt), [1, 1, 2, 3, 4, 5, 6, 6]);
  const acc = x => { s.know = x; return Math.round(R.studyAcc(s) * 100); }; assert.deepEqual([0, T.know_n2, T.know_n3, T.know_n4, T.know_n5, T.know_n6].map(acc), [56, 60, 60, 64, 64, 68]);
  s.know = T.know_n2 - 1; s.hp = 100; s.ev.length = 0; assert.ok(R.doStudy(s)); assert.equal(s.know, T.know_n2); const e = s.ev.find(x => x.t === 'know'); assert.ok(e && e.lv === 2 && e.name);
  R.doRest(s); R.doRest(s); R.endDay(s); R.nextDay(s); s.event = null;
  s.know = T.know_n3; s.hp = 100; assert.equal(R.acts(s).find(a => a.id === 'study').picks, 2); const pool3 = R.studyPool(s); assert.ok(pool3 >= 2); assert.ok(R.doStudy(s)); assert.equal(R.hintsView(s).filter(h => h.made === s.day).length, 2, '한 번에 소식 둘'); assert.equal(R.studyPool(s), pool3 - 2); assert.equal(s.know, T.know_n3 + 1, '한 번 공부 = 횟수 1');
  s.know = 0; assert.equal(R.propView(s).forecast, null); s.know = T.know_n4; const f = R.propView(s).forecast; assert.ok(f && Math.abs(f.dir) === 1 && f.acc === R.studyAcc(s));
  let right = 0, n = 0; for (let seed = 1; seed <= 300; seed++) { const t = R.create(seed); t.know = T.know_n6; const fc = R.propView(t).forecast; n++; if ((fc.dir > 0) === (t.re.next >= 0)) right++; }
  assert.ok(right / n > 0.6 && right / n < 0.77, '전망이 맞은 몫 ' + (right / n).toFixed(2));
  const a = R.create(9); a.tier = 3; a.stats.maxTier = 3; a.know = T.know_n5; a.quest = 99; let warned = 0; // 속보 경보: 속보가 있는 날 아침에 종목 이름만 (돈이 없어 쫓겨나도 종목은 계속 보인다)
  for (let d = 0; d < 60; d++) { a.ev.length = 0; day(a); a.event = null; a.offer = null; const sh = a.market.shocks.filter(k => k.day === a.day && R.visible(a, k.asset)), al = a.ev.filter(x => x.t === 'alert'); assert.equal(al.length, sh.length); warned += al.length; }
  assert.ok(warned > 0); const b0 = R.create(9); b0.tier = 3; b0.quest = 99; for (let d = 0; d < 20; d++) { b0.ev.length = 0; day(b0); assert.ok(!b0.ev.some(x => x.t === 'alert'), '5단계 전에는 경보가 없다'); b0.event = null; b0.offer = null; }
}));
ok('가게: 옷은 가진 것 전부 효과(입은 옷은 모습만 — 작업 조끼 · 롱패딩 · 정장 · 금빛 운동복), 살림은 사면 그대로(매트리스 · 안마의자 · 홍삼), 사는 곳에 따라 열린다', () => real(() => withTune({ cond_good_pay: 0, cond_tired_cut: 0, credit_title: 0 }, () => {
  const s = jobS(1, 50); s.cash = 1e10; s.credit = 650;
  assert.deepEqual(R.shopView(s).items.filter(i => i.open).map(i => i.id), ['vest', 'padding', 'mat', 'ginseng']); assert.equal(R.buyItem(s, 'suit'), false); assert.equal(R.buyItem(s, 'nope'), false);
  const w = R.worth(s); assert.ok(R.buyItem(s, 'vest')); assert.equal(s.wear, 'vest'); assert.equal(R.worth(s), w - T.cost_vest); assert.equal(R.buyItem(s, 'vest'), false);
  const vestHp = [0, 1, 2, 3].map(n => Math.max(1, Math.round(T.hp_loading * (1 - T.item_vest) * T['int_hp_' + n])));
  assert.deepEqual(jobA(s, 'loading').levels.map(L => L.hp), vestHp); assert.equal(jobA(s, 'store').hp, T.hp_store, '가벼운 알바는 그대로');
  const sl = R.sleepGain(s); assert.ok(R.buyItem(s, 'padding')); assert.equal(s.wear, 'padding', '산 옷은 바로 입는다 (모습)'); assert.equal(R.sleepGain(s), sl + T.item_padding);
  assert.deepEqual(jobA(s, 'loading').levels.map(L => L.hp), vestHp, '조끼를 벗어도 효과는 그대로 — 가진 옷은 전부 효과 (2026-11-25 "버프가 … 중복이 되거나")');
  assert.ok(R.wear(s, 'vest')); assert.equal(s.wear, 'vest'); assert.equal(R.sleepGain(s), sl + T.item_padding, '패딩을 벗어도 효과는 그대로'); assert.ok(R.wear(s, '')); assert.equal(s.wear, ''); assert.equal(R.sleepGain(s), sl + T.item_padding); assert.equal(R.wear(s, 'gold'), false);
  assert.ok(R.buyItem(s, 'mat')); assert.equal(R.sleepGain(s), sl + T.item_padding + T.item_mat); const mx = R.hpMax(s); assert.ok(R.buyItem(s, 'ginseng')); assert.equal(R.hpMax(s), mx + T.item_ginseng); assert.equal(s.hp, 50 + T.item_ginseng);
  s.tier = 3; const rest = R.restHp(s); assert.ok(R.buyItem(s, 'chair')); assert.equal(R.restHp(s), rest + T.item_chair); assert.equal(-R.acts(s).find(a => a.kind === 'rest').hp, rest + T.item_chair);
  const lim = R.creditView(s).limit; assert.ok(R.buyItem(s, 'suit')); assert.equal(R.creditView(s).limit, Math.round(lim * (1 + T.item_suit) / 10000) * 10000);
  s.tier = 4; R.wear(s, ''); const pay = jobA(s, 'flyer').pay; assert.ok(R.buyItem(s, 'gold')); assert.equal(jobA(s, 'flyer').pay, Math.round(pay * (1 + T.item_gold) / 1000) * 1000); R.wear(s, ''); assert.equal(jobA(s, 'flyer').pay, Math.round(pay * (1 + T.item_gold) / 1000) * 1000, '벗어도 그대로');
  assert.equal(R.creditView(s).limit > lim, true, '정장을 벗고 있어도 한도는 그대로 늘어 있다');
  s.tier = 5; const sc0 = s.credit; assert.ok(R.buyItem(s, 'watch')); assert.equal(s.credit, sc0 + T.item_watch); s.tier = 6; assert.ok(R.buyItem(s, 'car')); assert.equal(R.hpMax(s), mx + T.item_ginseng + T.item_car);
  assert.ok(R.shopView(s).items.every(i => i.have && !i.ok)); assert.equal(R.ITEMS.length, 9);
  assert.ok(T.item_vest >= 0.25 && T.item_padding >= 10 && T.item_suit >= 0.15 && T.item_gold >= 0.1 && T.item_mat >= 8 && T.item_chair >= 12 && T.item_ginseng >= 15 && T.food_1_hp >= 8 && T.food_2_hp >= 15 && T.food_3_hp >= 25, '2026-11-25: 효과를 키웠다');
})));
ok('꿈: 판을 시작할 때 한 번 고르고, 장면은 차례로 한 번씩 — 둘째 장면부터 힘이 붙는다 (가족 = 밤 회복, 간판 = 사업 매출, 건물주 = 임대수익)', () => real(() => {
  assert.deepEqual(R.dreamList().map(d => d.id), ['family', 'sign', 'landlord']); assert.ok(R.dreamList().every(d => d.name && d.line && d.intro && d.gain));
  const s = home(1e9); assert.equal(R.dreamView(s).set, false); assert.equal(R.setDream(s, 'nope'), false); assert.ok(R.setDream(s, 'family')); assert.equal(R.setDream(s, 'sign'), false, '한 번만');
  const sl = (() => { const t = home(1e9); climb(t, 5); return R.sleepGain(t); })();
  s.ev.length = 0; R.doRest(s); let e = s.ev.filter(x => x.t === 'dream'); assert.equal(e.length, 1); assert.equal(e[0].n, 1); assert.ok(e[0].text); assert.equal(R.dreamView(s).on, false);
  s.ev.length = 0; climb(s, 4); assert.ok(!s.ev.some(x => x.t === 'dream'), '전세는 아직 내 집이 아니다'); climb(s, 5); e = s.ev.filter(x => x.t === 'dream'); assert.equal(e.length, 1); assert.equal(e[0].n, 2); assert.ok(/밤마다/.test(e[0].gain)); assert.ok(R.dreamView(s).on); assert.equal(R.sleepGain(s), sl + T.dream_family);
  s.ev.length = 0; R.doRest(s); assert.ok(!s.ev.some(x => x.t === 'dream'), '되풀이되지 않는다'); assert.ok(R.dreamView(s).end);
  const a0 = (() => { const t = home(1e9); climb(t, 4); R.bizUp(t); return R.acts(t).find(x => x.kind === 'rest').auto; })();
  const g = home(1e9); R.setDream(g, 'sign'); climb(g, 4); R.bizUp(g); assert.ok(R.dreamView(g).on); assert.equal(R.acts(g).find(x => x.kind === 'rest').auto, Math.round(a0 * (1 + T.dream_sign) / 1000) * 1000);
  const l = home(1e9); R.setDream(l, 'landlord'); const r0 = R.propView(l).rows[0].rent; l.ev.length = 0; climb(l, 4); assert.ok(l.ev.some(x => x.t === 'dream' && x.n === 1), '전세 계약이 첫 장면'); assert.ok(R.buyProp(l, 'stall')); assert.ok(R.dreamView(l).on); assert.equal(R.propView(l).rows[0].rent, Math.round(r0 * (1 + T.dream_landlord) / 1000) * 1000);
  const n = home(1e9); climb(n, 4); assert.ok(!n.ev.some(x => x.t === 'dream'), '꿈을 안 골랐으면 장면도 없다');
}));
ok('저장 v4: 새 칸(신용 · 계약 · 보증금 · 상가 · 공부 · 물건 · 꿈)이 저장되고, v3 저장을 불러오면 살던 곳 그대로 새 칸이 채워져 이어 갈 수 있다', () => real(() => {
  const s = home(1e9); R.setDream(s, 'sign'); climb(s, 4); R.buyProp(s, 'stall'); R.buyItem(s, 'vest'); assert.ok(R.borrow(s, 10 * M)); s.know = 7;
  const t = R.load(R.save(s)); assert.equal(t.v, 6); assert.equal(t.lease, 'jeonse'); for (const k of ['credit', 'cl', 'lease', 'deposit', 'know', 'wear', 'dream']) assert.deepEqual(t[k], s[k], k); assert.deepEqual(t.props, s.props); assert.deepEqual(t.items, s.items); assert.deepEqual(t.re, s.re); assert.equal(R.worth(t), R.worth(s));
  const o = JSON.parse(R.save(home(5e7))); o.v = 3; o.tier = 4; o.homeVal = 15000000; o.rentPaid = 3; o.studied = 6; o.loan = { balance: 1e6, orig: 6e6, day: 1 };
  for (const k of ['credit', 'cl', 'addr', 'lease', 're', 'props', 'know', 'items', 'wear', 'look', 'ate', 'sick', 'hosp', 'dream', 'dreamSet', 'beats']) delete o[k]; delete o.market.gm;
  for (const id of ['bank', 'battery', 'game', 'build']) { delete o.market.px[id]; delete o.market.hist[id]; delete o.market.chg[id]; delete o.hold[id]; }
  const b = R.load(JSON.stringify(o)); assert.ok(b); assert.equal(b.v, 6); assert.equal(b.credit, T.credit_start + T.credit_addr + 3 * T.credit_ontime + T.credit_home); assert.equal(b.know, 6); assert.equal(b.dream, 'family');
  assert.equal(b.tier, 4); assert.equal(b.lease, 'jeonse', '현금으로 샀던 "내 집"(4단계)은 전세가 된다'); assert.equal(b.deposit, 15000000 - 1e6, '집값에서 남은 대출을 갚고 남은 만큼이 보증금'); assert.equal(b.loan, null); assert.equal(b.homeVal, 0); assert.deepEqual(b.est, {}); assert.equal(R.worth(b), 5e7 + 15000000 - 1e6, '순자산은 그대로');
  for (const id of ['bank', 'battery', 'game', 'build']) {
    const price = R.ASSETS.find(a => a.id === id).px;
    assert.equal(b.market.px[id], price); assert.deepEqual(b.market.hist[id], [price]);
  }
  assert.deepEqual(b.market.hist.daejang, o.market.hist.daejang); assert.equal(b.re.idx, 1);
  b.quest = 99; for (let d = 0; d < 15; d++) { day(b, x => R.doJob(x, 'store', 0.8) || R.doRest(x)); while (b.offer) R.pickPerk(b, safePerk(b)); if (b.event) R.choose(b, 'b'); }
  assert.ok(Number.isFinite(R.worth(b))); b.cash = 1e7; assert.ok(R.buyUnits(b, 'bank', 1));
}));
ok('보증금이 있는 셋집에서 쫓겨나면: 보증금을 돌려받아 밀린 돈을 갚고 한 단계 아래로, 아래 집 보증금은 있는 돈만큼만 건다. 신용점수가 크게 깎인다', () => real(() => withTune({ credit_title: 0 }, () => {
  withTune({ cl_limit_3: 0 }, () => { // 마이너스 통장이 없는 판 (있으면 가벼워진 고정비쯤은 자동으로 빌려 낸다)
  const s = R.create(1); s.quest = 99; s.cash = 400 * M; R.move(s, 1); R.move(s, 2); R.move(s, 3); s.credit = 600;
  s.cash = 0; toSunday(s); s.cash = 0; R.endDay(s); assert.equal(s.last.billed.paid, false); assert.equal(s.cl, 0); assert.equal(s.credit, 600 - T.credit_late); R.nextDay(s);
  s.cash = 0; toSunday(s); s.cash = 0; const owed = Math.round(R.bill(s).amt * (1 + T.late_fee) / 1000) * 1000; R.endDay(s);
  assert.equal(s.last.billed.evicted, true); assert.equal(s.tier, 2); assert.equal(R.leaseOf(s), 'rent'); assert.equal(s.credit, 600 - 2 * T.credit_late - T.credit_evict);
  assert.ok(owed < T.oneroom_dep - T.gosiwon_dep); assert.equal(s.deposit, T.gosiwon_dep, '돌려받은 보증금으로 빚을 갚고, 남은 돈에서 고시원 예치금을 건다'); assert.equal(s.cash, T.oneroom_dep - owed - T.gosiwon_dep); assert.equal(s.arrears, 0);
  assert.ok(s.last.notes.some(n => /보증금 2,000,000원을 돌려받아/.test(n.text) && !/탕감/.test(n.text)), s.last.notes.map(n => n.text).join(' | '));
  });
  const t = R.create(1); t.quest = 99; t.cash = 400 * M; R.move(t, 1); R.move(t, 2); t.credit = 350; t.cash = 0; toSunday(t); t.cash = 0; R.endDay(t); R.nextDay(t); t.cash = 0; toSunday(t); t.cash = 0; R.endDay(t); // 고시원(예치금 50만)에서
  assert.equal(t.tier, 1); assert.equal(t.deposit, 0); assert.equal(R.leaseOf(t), ''); assert.equal(t.hold.daejang.units, 0); assert.equal(t.cash, 0); assert.ok(t.last.notes.some(n => /탕감/.test(n.text)), '예치금으로 못 갚은 빚은 탕감: ' + t.last.notes.map(n => n.text).join(' | '));
})));
ok('사건: 헬스장은 최대 체력을 올리고, 세입자의 부탁은 세 든 상가가 있을 때만 온다', () => {
  const s = R.create(1); s.tier = 2; s.cash = 100 * M; s.event = 'gym'; const mx = R.hpMax(s); R.choose(s, 'a'); assert.equal(R.hpMax(s), mx + 5);
  const e = R.EVENTS.find(x => x.id === 'tenant'), t = home(1e9); assert.equal(e.when(t), false); R.buyProp(t, 'stall'); assert.ok(e.when(t)); t.props.stall.vacant = 1; assert.equal(e.when(t), false);
  assert.equal(R.EVENTS.length, 35);
});
ok('버튼에 적는 금액(quote) = 실제로 오가는 돈: 사기 · 팔기 모두 1원도 다르지 않다 (반올림 · 수수료 · 주식 외길의 덤)', () => real(() => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const s = R.create(seed); s.tier = 3; s.lease = 'rent'; s.cash = 9000 * M; s.quest = 99;
    const adv = () => { if (s.slot >= 3) { R.endDay(s); R.nextDay(s); } else R.doRest(s); s.ev.length = 0; }; // 한 칸 지나가기: 시세가 한 번 움직인다
    for (let i = 0; i < 9; i++) adv(); // 값이 원 단위 아래까지 흩어지게
    for (const id of ['daejang', 'bank', 'buldak', 'battery', 'hantang', 'game', 'build']) {
      const n = 3 + ((seed * 7 + id.length * 13) % 41), q = R.quote(s, id, n), c0 = s.cash;
      assert.ok(R.buyUnits(s, id, n), id + ' 사기: ' + JSON.stringify({ seed, slot: s.slot, phase: s.phase, offer: s.offer, event: s.event, why: (s.ev.find(e => e.t === 'deny') || {}).why })); assert.equal(c0 - s.cash, q.buy, id + ' 사기: 버튼 ' + q.buy + ' ≠ 실제 ' + (c0 - s.cash));
      adv();
      const k = 1 + (seed % (n - 1)), q2 = R.quote(s, id, k), c1 = s.cash;
      assert.ok(R.sellUnits(s, id, k), id + ' 팔기'); assert.equal(s.cash - c1, q2.sell, id + ' ' + k + '주 팔기: 버튼 ' + q2.sell + ' ≠ 실제 ' + (s.cash - c1));
      const q3 = R.quote(s, id, 99999), c2 = s.cash; assert.ok(R.sellUnits(s, id, 99999)); assert.equal(s.cash - c2, q3.sell, id + ' 전부 팔기'); assert.equal(s.hold[id].units, 0);
    }
  }
  const s = R.create(3); s.tier = 3; s.lease = 'rent'; s.cash = 9000 * M; s.quest = 99; s.perks = { stockonly: 1 };
  R.buyUnits(s, 'daejang', 100); s.market.px.daejang *= 1.2345; // 이익이 난 채로 팔면 주식 외길의 덤이 붙는다 — 버튼에도 그만큼
  const q = R.quote(s, 'daejang', 37), c = s.cash; R.sellUnits(s, 'daejang', 37); assert.equal(s.cash - c, q.sell);
  assert.equal(R.quote(s, 'daejang', 1).buy, Math.round(s.market.px.daejang)); // 주식 외길: 수수료 0
}));
// ── 2026-11-20 독립 검토에서 나온 것: 돈이 새거나 복사되는 길을 막는다 ──
ok('압류 · 쫓겨남: 다른 재산(주식 · 상가)을 두고 빚을 탕감하지 않는다 — 먼저 팔아 갚고, 순자산이 늘지 않는다', () => real(() => {
  const s = home(1e9); s.lease = 'rent'; s.credit = 900; climb(s, 5); assert.ok(s.loan && s.loan.balance > 0); // 아파트를 대출 최대로
  s.cash = 20000 * M; assert.ok(R.buyUnits(s, 'daejang', 2000)); s.cash = 0; s.est[5] = Math.round(s.loan.balance * 0.6); s.homeVal = s.est[5]; // 시세가 크게 내려 팔아도 대출을 다 못 갚는다
  s.missed = 1; s.arrears = 2000 * M; toSunday(s); s.cash = 0; s.cl = 0; s.credit = 350; const w0 = R.worth(s), u0 = s.hold.daejang.units; s.ev.length = 0; R.endDay(s);
  const f = s.ev.find(e => e.t === 'foreclose'); assert.ok(f, '압류되어야 함'); assert.equal(s.hold.daejang.units, 0, '모자란 빚은 주식을 팔아 갚는다 (가진 ' + u0 + '주)'); assert.deepEqual(f.closed, ['주식 · 코인']); assert.equal(f.left, 0, '갚을 재산이 있으면 탕감은 없다 ' + JSON.stringify(f));
  assert.ok(R.worth(s) <= w0, '압류로 순자산이 늘면 안 된다: ' + w0 + ' → ' + R.worth(s));
  const t = home(3000 * M); t.lease = 'rent'; t.deposit = T.oneroom_dep; assert.ok(R.buyProp(t, 'stall')); t.props.stall.vacant = 2; t.cash = 0; t.missed = 1; t.arrears = 300 * M; toSunday(t); t.cash = 0; t.cl = 0; t.credit = 350; const tw = R.worth(t); t.ev.length = 0; R.endDay(t); // 보증금 + 상가를 판 돈이면 밀린 돈을 다 갚는다
  assert.equal(t.tier, 2, '원룸에서 쫓겨나 고시원으로 ' + JSON.stringify({ tier: t.tier, billed: t.last.billed, cash: t.cash, day: t.day, notes: t.last.notes.map(x => x.text) })); assert.equal(t.props.stall, undefined, '모자란 빚은 상가를 팔아 갚는다'); assert.ok(/상가/.test(t.last.notes.map(x => x.text).join()), '무엇을 팔았는지 알린다'); assert.ok(!/탕감/.test(t.last.notes.map(x => x.text).join()), '갚을 재산이 있으면 탕감은 없다');
  assert.ok(R.worth(t) <= tw, '쫓겨나며 순자산이 늘면 안 된다: ' + tw + ' → ' + R.worth(t));
}));
ok('상가는 사고팔기만 해서는 남지 않는다: 발품(집 · 사업 값 −)은 상가에 붙지 않는다', () => real(() => {
  const s = home(1e8); s.perks = { legs: 2 }; const c0 = s.cash, w0 = R.worth(s), v = R.propView(s).rows.find(x => x.id === 'stall');
  assert.equal(v.buy, Math.round(v.price / 10000) * 10000, '사는 값 = 시세 (발품으로 깎이지 않는다)');
  for (let i = 0; i < 10; i++) { assert.ok(R.buyProp(s, 'stall')); assert.ok(R.worth(s) < w0, '사는 것만으로 순자산이 늘지 않는다'); assert.ok(R.sellProp(s, 'stall')); }
  assert.ok(s.cash < c0, '열 번 사고팔면 세금 · 중개비만큼 준다: ' + c0 + ' → ' + s.cash);
  assert.ok(R.homePrice(s, 5) < T.price_apt, '발품은 집값에는 그대로 붙는다');
}));
ok('대출이 집값보다 큰 집에서 올라갈 때: 팔아도 남는 대출만큼 현금이 더 들고, 현금이 음수가 되지 않는다', () => real(() => {
  const mk = () => { const s = home(1e10); s.credit = 900; climb(s, 5, 0); s.loan = { balance: 6000 * M, orig: 6000 * M, day: s.day, rate: 0.01 }; s.est[5] = 5000 * M; s.homeVal = 5000 * M; return s; }; // 내려앉으며 전액 대출로 산 아파트 + 시세 하락
  const s = mk(), a = R.homeInfo(s, 6), clean = Object.assign(R.create(31), JSON.parse(JSON.stringify(s)), { loan: null }), b = R.homeInfo(clean, 6);
  assert.equal(a.sell, -1000 * M, '보태지는 돈이 아니라 더 드는 돈'); assert.equal(a.full - b.full, 6000 * M, '대출이 없는 같은 집보다 대출 전부만큼 더 든다 (집 판 돈 5,000 을 못 보태고 1,000 을 더 냄)');
  s.cash = a.down; assert.ok(R.homeInfo(s, 6).ok); assert.ok(R.buyHome(s, 6, a.loanMax)); assert.ok(s.cash >= 0, '현금 ' + s.cash); assert.equal(s.tier, 6); assert.deepEqual(Object.keys(s.est), ['6']); assert.equal(s.loan.balance, a.loanMax, '옛 대출은 다 갚고 새 대출만 남는다');
  const u = mk(); u.cash = R.homeInfo(u, 6).down - 10000; assert.equal(R.buyHome(u, 6, R.homeInfo(u, 6).loanMax), false, '1만 원이라도 모자라면 못 산다');
}));
ok('마이너스 통장 이자는 밤마다 쌓인다: 월요일에 빌려 일요일 낮에 갚아도 쓴 밤만큼 낸다', () => real(() => {
  const s = home(5000 * M); s.lease = 'rent'; s.deposit = T.oneroom_dep; s.credit = 900; while (s.day % 7 !== 1) day(s); // 월요일 아침
  const lim = R.creditView(s).limit, rate = R.creditView(s).rate; assert.ok(lim > 0); assert.ok(R.borrow(s, lim));
  assert.equal(R.bill(s).credit, Math.round(lim * rate / 1000) * 1000, '월요일에 빌려 그대로 두면 한 주 이자 전부');
  for (let i = 0; i < 6; i++) day(s); assert.equal(s.day % 7, 0); // 일요일 낮: 여섯 밤을 썼다
  assert.ok(R.repayCl(s, lim)); assert.equal(s.cl, 0); const due = R.bill(s).credit; assert.equal(due, Math.round(lim * rate * 6 / 7 / 1000) * 1000, '갚아도 쓴 여섯 밤의 이자는 남는다'); assert.ok(due > 0);
  while (s.slot < 3) R.doRest(s); const c = s.cash, wk = R.bill(s).amt; R.endDay(s); assert.equal(c - s.cash, wk); assert.ok(s.last.billed.credit === due); assert.equal(s.clAcc, 0, '걷고 나면 0 부터');
  R.nextDay(s); assert.equal(R.bill(s).credit, 0);
  const t = home(5000 * M); t.lease = 'rent'; t.deposit = T.oneroom_dep; t.credit = 900; while (t.day % 7 !== 4) day(t); R.borrow(t, 100 * M); assert.equal(R.bill(t).credit, Math.round(100 * M * R.creditView(t).rate * 4 / 7 / 1000) * 1000, '목요일에 빌리면 이번 주는 네 밤치');
}));
ok('병원의 밤은 사는 곳보다 낫지 않다 (일부러 쓰러지는 쪽이 이득이 아니게), 못 낸 응급실비는 주소가 없어도 남는다', () => real(() => withTune({ collapse_min: 1 }, () => {
  const s = R.create(4); s.quest = 99; s.hp = 1; s.cash = 0; s.slot = 2; assert.ok(R.doJob(s, 'loading', 0.96, 3)); const e = s.ev.find(x => x.t === 'collapse'); assert.ok(e);
  assert.ok(e.owe >= 0 && e.paid + e.owe === e.fee); assert.equal(s.arrears, e.owe, '서울역에서도 못 낸 응급실비는 밀린 돈으로 남는다');
  R.endDay(s); assert.equal(s.hp, Math.min(T.hospital_sleep, T.sleep_station), '서울역에 사는 사람의 병원 밤 = 서울역의 밤만큼');
  const h = home(1e9); h.lease = 'rent'; climb(h, 4); h.hp = 1; h.slot = 2; R.doJob(h, 'loading', 0.8, 1); R.endDay(h); assert.equal(h.hp, T.hospital_sleep, '좋은 집에 살아도 병원의 밤은 hospital_sleep 까지');
  const u = R.create(5); u.quest = 99; u.tier = 1; u.cash = 30 * M; assert.ok(R.buyUnits(u, 'daejang', 5)); u.hp = 1; u.slot = 2; u.cash = 0; R.doJob(u, 'flyer', 0.1, 1); const eu = u.ev.find(x => x.t === 'collapse');
  assert.equal(u.arrears, eu.owe, '현금을 주식에 넣어 두고 쓰러져도 응급실비는 남는다'); assert.ok(R.bill(u) && R.bill(u).arrears === eu.owe, '찜질방에서도 일요일 정산에 잡힌다');
  const w = R.create(6); w.quest = 99; w.hp = 1; w.cash = 0; w.slot = 2; R.doJob(w, 'flyer', 0.1, 1); const ew = w.ev.find(x => x.t === 'collapse'), owe = w.arrears; assert.ok(owe > 0 && owe === ew.owe); // 서울역에서 돈 없이 쓰러짐: 외상은 남되 불어나지 않는다
  const cr = w.credit; for (let k = 0; k < 15; k++) { w.cash = 0; while (w.slot < 3) R.doRest(w); R.endDay(w); w.cash = 0; R.nextDay(w); } assert.equal(w.arrears, owe, '주소가 없는 동안 못 갚은 외상에는 연체료가 붙지 않는다 (두 번의 일요일 뒤에도 ' + owe + ')'); assert.ok(w.credit >= cr, '신용점수도 깎이지 않는다'); assert.equal(w.missed || 0, 0); assert.equal(w.tier, 0);
  w.cash = owe + 50 * M; while (w.day % 7) { while (w.slot < 3) R.doRest(w); R.endDay(w); R.nextDay(w); } while (w.slot < 3) R.doRest(w); R.endDay(w); assert.equal(w.arrears, 0, '돈이 생기면 일요일 밤에 갚는다');
})));
ok('배당: 찜질방에서도(정산이 없어도) 일요일 밤마다 나오고, 쫓겨나 다 팔리면 기준 수량도 0, 0원짜리 정산에는 신용점수가 붙지 않는다', () => real(() => {
  const s = R.create(6); s.quest = 99; s.tier = 1; s.cash = 2000 * M; while (s.day % 7 !== 1) day(s); assert.ok(R.buyUnits(s, 'bank', 100)); const cr = s.credit;
  toSunday(s); R.endDay(s); assert.equal(s.stats.div || 0, 0, '산 주의 일요일에는 아직 (지난 정산 뒤로 내내 든 것이 아님)'); assert.equal(s.hold.bank.min, 100, '찜질방에서도 기준 수량은 일요일마다 새로 잡힌다'); R.nextDay(s);
  toSunday(s); const want = Math.round(100 * s.market.px.bank * T.bk_div / 1000) * 1000, c1 = s.credit; s.ev.length = 0; R.endDay(s); assert.equal(s.stats.div, want, '다음 일요일에는 배당이 들어온다'); assert.equal(s.credit, c1, '주소 없는 곳의 정산(낼 것 0원)은 신용이 안 된다 ' + JSON.stringify(s.ev.filter(e => e.t === 'credit'))); assert.ok(cr > 0);
  const t = home(100 * M); t.lease = 'rent'; t.deposit = 0; t.cash = 500 * M; R.buyUnits(t, 'bank', 100); t.hold.bank.min = 100; t.cash = 0; t.missed = 1; t.arrears = 1000 * M; toSunday(t); t.cash = 0; t.cl = 0; t.credit = 350; R.endDay(t);
  assert.equal(t.hold.bank.units, 0); assert.equal(t.hold.bank.min, 0, '쫓겨나며 다 팔렸으면 배당 기준도 0'); R.nextDay(t);
  toSunday(t); t.cash = 500 * M; R.buyUnits(t, 'bank', 100); const d0 = t.stats.div || 0; R.endDay(t); assert.equal(t.stats.div || 0, d0, '일요일 낮에 다시 사도 그 밤 배당은 없다');
}));
// ── 2026-11-21: 알바 열 가지 · 세상 사건 · 종목 열여섯 · 신용 보고서 · 돌발 사건 서른다섯 (진짜 값으로) ──
const r1k = v => Math.round(v / 1000) * 1000;
const at = (tier, seed) => { const s = R.create(seed || 3); s.quest = 99; s.tier = tier; s.stats.maxTier = tier; s.movedDay = 1; s.lease = tier >= R.OWN ? 'own' : tier === 4 ? 'jeonse' : tier >= 2 ? 'rent' : ''; s.addr = tier >= 2 ? 1 : 0; s.cash = 1e12; s.hp = 50; return s; }; // 그 단계에 사는 판 (체력 50 = 컨디션 보통)
const strike = (s, type, days) => { s.market.world = [{ id: 1, type, day: s.day, days: days || 1, warn: false, truth: true, done: 1 }]; return s; }; // 오늘 그 세상 사건이 닥쳐 있는 판
const job = (s, id) => R.acts(s).find(a => a.id === id);
const quiet = { news_p_buldak: 0, news_p_daejang: 0, news_p_coin: 0, news_p_battery: 0, news_p_bank: 0, news_p_build: 0, news_p_air: 0, news_p_energy: 0, news_p_insure: 0, news_p_defense: 0, news_p_doge: 0, shock_p: 0 }; // 소식 · 속보 없이 (세상 사건의 움직임만 보려고)
ok('알바 열 가지: 집을 한 단계 올릴 때마다 새 일이 하나씩 열리고(원룸 카페 → 호텔 자문), 일마다 일당 · 체력 값이 있다', () => now(() => {
  assert.deepEqual(R.JOBS.map(j => j.id), ['flyer', 'loading', 'store', 'delivery', 'cafe', 'tutor', 'driver', 'lecture', 'tv', 'advise']);
  assert.deepEqual(R.JOBS.map(j => j.tier), [0, 0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (let t = 0; t <= 8; t++) { const s = at(t), ids = R.acts(s).filter(a => a.kind === 'job').map(a => a.id); assert.deepEqual(ids, R.JOBS.filter(j => j.tier <= t).map(j => j.id), '단계 ' + t); assert.equal(ids.length, [2, 3, 4, 5, 6, 7, 8, 9, 10][t]); }
  for (const j of R.JOBS) { assert.ok(T['pay_' + j.id] > 0 && T['hp_' + j.id] > 0, j.id); if (j.tier >= 1) assert.ok(R.HOMES[j.tier].unlock.indexOf(j.name) >= 0, R.HOMES[j.tier].name + ' 의 "열리는 것"에 ' + j.name); }
  const pays = R.JOBS.filter(j => j.tier >= 3).map(j => T['pay_' + j.id]); assert.deepEqual(pays, pays.slice().sort((a, b) => a - b), '카페부터는 위 단계의 일이 더 많이 준다'); assert.ok(T.pay_advise > T.pay_delivery && T.pay_cafe < T.pay_delivery, '카페는 배달보다 덜 주고 가볍다'); assert.ok(T.hp_cafe < T.hp_delivery);
  const s = at(8); for (const j of R.JOBS) { const a = job(s, j.id); assert.equal(a.levels.length, 4); assert.equal(a.tier, j.tier); assert.ok(a.note); } // 강도 넷은 모든 일에
}));
ok('알바마다의 성격: 카페는 오전 +15% · 과외는 공부 단계마다 +3% · 대리는 저녁 칸에만 · 강연은 정장 +10% · 자문은 신용등급만큼', () => now(() => {
  const s = at(8); s.credit = 350; // 7등급 · 공부 1단계 · 후드티
  assert.equal(job(s, 'cafe').pay, r1k(T.pay_cafe * (1 + T.job_cafe_am))); assert.ok(/오전/.test(job(s, 'cafe').mod.plus)); s.slot = 1; assert.equal(job(s, 'cafe').pay, T.pay_cafe); assert.equal(job(s, 'cafe').mod.plus, '');
  assert.equal(job(s, 'tutor').pay, T.pay_tutor); s.know = T.know_n6; assert.equal(job(s, 'tutor').pay, r1k(T.pay_tutor * (1 + T.job_tutor_know * 5))); s.know = 0;
  assert.equal(job(s, 'lecture').pay, T.pay_lecture); s.items.suit = 1; s.wear = 'suit'; assert.equal(job(s, 'lecture').pay, r1k(T.pay_lecture * (1 + T.job_lecture_suit))); s.wear = '';
  assert.equal(job(s, 'advise').pay, T.pay_advise); s.credit = 900; assert.equal(job(s, 'advise').pay, r1k(T.pay_advise * (1 + T.job_advise_grade * 6))); s.credit = 650; assert.equal(job(s, 'advise').pay, r1k(T.pay_advise * (1 + T.job_advise_grade * 3)));
  s.slot = 0; let d = job(s, 'driver'); assert.equal(d.ok, false); assert.equal(d.banned, true); assert.ok(/저녁/.test(d.why)); assert.equal(d.any, false); assert.equal(d.push, false); assert.equal(R.doJob(s, 'driver', 0.8), false, '오전에는 못 한다'); assert.equal(R.doJob(s, 'driver', null), false);
  s.slot = 2; d = job(s, 'driver'); assert.ok(d.ok && !d.banned); const c = s.cash; assert.ok(R.doJob(s, 'driver', 0.8)); assert.equal(s.cash, c + r1k(T.pay_driver * T.mult_good)); assert.equal(s.hp, 50 - T.hp_driver);
  assert.equal(job(at(8), 'cafe').pay0, T.pay_cafe, 'pay0(사업 자동 수입의 기준)에는 그날의 덤이 안 붙는다');
}));
ok('방송: 잘함 이상이면 다음 날 하루 사업 매출 +10% (그다음 날에는 없다), 새 일도 같은 알바는 하루 한 번 · 강도 · 숙련', () => now(() => withTune({ event_p: 0, world_p: 0 }, () => {
  const s = at(7); s.biz = 3; const a0 = R.acts(s).find(a => a.kind === 'rest').auto; assert.ok(a0 > 0);
  assert.ok(R.doJob(s, 'tv', 0.8)); assert.equal(s.buff.promo, s.day + 1); assert.equal(R.acts(s).find(a => a.kind === 'rest').auto, a0, '오늘은 그대로');
  assert.equal(job(s, 'tv').closed, true); assert.equal(R.doJob(s, 'tv', 0.8), false, '같은 알바는 하루 한 번');
  s.ev.length = 0; day(s); assert.equal(R.acts(s).find(a => a.kind === 'rest').auto, r1k(a0 * (1 + T.job_tv_promo)), '다음 날 +10%'); assert.equal(s.ev.filter(e => e.t === 'promo').length, 1, '그날 아침에 한 번 알린다');
  s.ev.length = 0; day(s); assert.equal(R.acts(s).find(a => a.kind === 'rest').auto, a0, '그다음 날은 그대로'); assert.equal(s.ev.filter(e => e.t === 'promo').length, 0);
  const t = at(7); t.biz = 3; R.doJob(t, 'tv', 0.5); assert.equal(t.buff.promo, undefined, '보통이면 없다');
  const nb = at(7); nb.biz = 0; assert.ok(R.doJob(nb, 'tv', 0.8)); nb.ev.length = 0; day(nb); assert.equal(nb.ev.filter(e => e.t === 'promo').length, 0, '사업이 없으면 알릴 것도 없다');
  const u = at(3); u.slot = 1; const c = u.cash; assert.ok(R.doJob(u, 'cafe', 0.8, 2)); assert.equal(u.cash, c + r1k(T.pay_cafe * T.mult_good * T.int_pay_2)); assert.equal(u.hp, 50 - Math.round(T.hp_cafe * T.int_hp_2)); assert.equal(u.jobs.cafe, 1); assert.equal(u.ever.cafe, 1);
  u.jobs.cafe = T.skill_n1; assert.equal(R.skill(u, 'cafe'), 1);
})));
ok('세상 사건: world_from 전에는 없고, 닷새에 한 번꼴, 겹치지 않고, 같은 판 코드면 내가 뭘 하든 같은 날 같은 일이 난다', () => now(() => withTune({ event_p: 0 }, () => {
  const log = (seed, busy) => { const s = at(3, seed), out = []; for (let d = 0; d < 70; d++) { day(s, x => (busy ? R.doJob(x, 'cafe', 0.8) || R.doJob(x, 'store', 0.8) || R.doRest(x) : R.doRest(x))); s.offer = null; s.picks = 0; for (const e of s.ev) if (e.t === 'world') out.push(s.day + ':' + e.type + ':' + (e.miss ? 'x' : 'o')); s.ev.length = 0; if (busy && s.day % 3 === 0) R.buy(s, 'daejang', 100 * M); } return out; };
  let total = 0;
  for (const seed of [11, 12, 13, 14, 15, 16]) { const a = log(seed, false), b = log(seed, true); assert.deepEqual(a, b, '씨앗 ' + seed); total += a.length; assert.ok(a.every(x => Number(x.split(':')[0]) >= T.world_from)); }
  assert.ok(total / 6 >= 7 && total / 6 <= 16, '70일에 ' + (total / 6).toFixed(1) + '번');
  const s = at(3, 21); for (let d = 0; d < 120; d++) { day(s); s.offer = null; s.picks = 0; const w = s.market.world.filter(x => x.day <= s.day && x.day + x.days - 1 >= s.day); assert.ok(w.length <= 1, '한 번에 하나'); }
  withTune({ world_p: 0 }, () => { const t = at(3, 11); for (let d = 0; d < 30; d++) day(t); assert.equal(t.market.world.length, 0); assert.equal(R.worldView(t).now, null); });
})));
ok('계절은 14일마다 돌고(가을 → 겨울 → 봄 → 여름), 날씨는 제철에만 온다. 예보는 전날 아침에 뜨고 열에 일곱 번쯤 맞는다', () => now(() => withTune({ event_p: 0 }, () => {
  assert.deepEqual([1, 14, 15, 28, 29, 43, 57].map(d => R.SEASONS[R.seasonOf(d)]), ['가을', '가을', '겨울', '겨울', '봄', '여름', '가을']);
  let warn = 0, hit = 0, told = 0, kinds = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const s = at(3, seed); let nextDay = null;
    for (let d = 0; d < 60; d++) {
      day(s); s.offer = null; s.picks = 0;
      const f = s.ev.find(e => e.t === 'forecast'), w = s.ev.find(e => e.t === 'world');
      if (w) { const def = R.WORLD.find(x => x.id === w.type); kinds.add(w.type); if (def.season) assert.ok(def.season.indexOf(R.seasonOf(s.day)) >= 0, w.type + ' 이 ' + R.SEASONS[R.seasonOf(s.day)] + '에'); if (def.warn) { assert.equal(nextDay, s.day, '예보가 전날에 떴어야'); if (!def.sure) { warn++; if (!w.miss) hit++; } } else assert.ok(!w.miss); }
      if (f) { told++; nextDay = s.day + 1; assert.ok(f.name && f.sum && f.acc > 0); assert.equal(R.worldView(s).next.type, f.type); }
      s.ev.length = 0;
    }
  }
  assert.ok(told > 100 && warn > 100, '예보 ' + told); assert.ok(hit / warn > 0.6 && hit / warn < 0.8, '예보가 맞은 몫 ' + (hit / warn).toFixed(2));
  assert.equal(R.WORLD.length, 20); assert.ok(kinds.size >= 16, '나온 사건 ' + kinds.size + '가지');
  assert.deepEqual(['날씨', '재난', '경제'].map(k => R.WORLD.filter(w => w.kind === k).length), [7, 4, 9]);
  assert.ok(R.WORLD.every(w => !!w.warn === (w.kind === '날씨')), '날씨만 예보가 있다');
})));
ok('세상 사건의 시세: 닥친 아침 값에 바로 들어가고(주식 전체 · 업종마다), 다담아ETF 는 담은 열 종목(작전주 한탕바이오는 뺌)의 평균 · 거꾸로ETF 는 그 반대로 간다', () => now(() => withTune(Object.assign({ event_p: 0, world_p: 0 }, quiet), () => {
  const s = at(8, 5); day(s); s.market.world = [{ id: 1, type: 'crash', day: s.day + 1, days: 1, warn: false, truth: true }];
  while (s.slot < 3) R.doRest(s); R.endDay(s); const px = Object.assign({}, s.market.px); s.ev.length = 0; R.nextDay(s);
  const g = id => s.market.px[id] / px[id] - 1, close = (a, b) => Math.abs(a - b) < 1e-9;
  for (const id of ['daejang', 'bank', 'buldak', 'battery', 'hantang', 'game', 'build', 'insure', 'air', 'energy', 'defense']) assert.ok(close(g(id), -0.08), id + ' ' + g(id));
  assert.ok(close(g('etf'), -0.08)); assert.ok(close(g('inv'), 1 / 0.92 - 1), '거꾸로ETF 는 오른다'); assert.ok(close(g('gold'), 0.06)); assert.ok(close(g('coin'), -0.1)); assert.ok(close(g('doge'), -0.14));
  const e = s.ev.find(x => x.t === 'world'); assert.ok(e && e.type === 'crash' && !e.miss && e.moved.length >= 10 && e.head); assert.equal(R.worldView(s).now.type, 'crash'); assert.equal(s.stats.world, 1);
  const gap = s.ev.find(x => x.t === 'gap'); assert.ok(gap && close(gap.pct.etf, -0.08));
  const t = at(8, 6); for (let i = 0; i < 12; i++) { R.doRest(t); const c = t.market.chg, mean = ['daejang', 'bank', 'buldak', 'battery', 'game', 'build', 'insure', 'air', 'energy', 'defense'].reduce((v, id) => v + c[id], 0) / 10; assert.ok(close(c.etf, mean)); assert.ok(close(c.inv, -mean - T.iv_fee)); if (t.slot >= 3) { R.endDay(t); R.nextDay(t); } }
})));
ok('날씨 예보는 뜬 아침에 값에 먼저 들어가고, 빗나가면 되돌아간다 — 예보를 보고 사서는 남지 않는다', () => now(() => withTune(Object.assign({ event_p: 0, world_p: 0 }, quiet), () => {
  const run = (truth, seed) => { const s = at(8, seed); day(s); s.market.world = [{ id: 1, type: 'cold', day: s.day + 2, days: 2, warn: true, truth }]; while (s.slot < 3) R.doRest(s); R.endDay(s); const p0 = s.market.px.energy; R.nextDay(s); const p1 = s.market.px.energy; return { s, pre: Math.log(p1 / p0) }; };
  const full = Math.log(1.08), want = T.world_priced * T.world_acc * full;
  const a = run(true, 5); assert.ok(Math.abs(a.pre - want) < 1e-9, '예보가 뜬 아침: 기대 움직임의 ' + T.world_priced); assert.ok(a.s.ev.some(e => e.t === 'forecast' && e.type === 'cold')); assert.equal(R.worldView(a.s).next.type, 'cold'); assert.equal(R.worldView(a.s).now, null);
  let s = a.s; while (s.slot < 3) R.doRest(s); R.endDay(s); let p = s.market.px.energy; R.nextDay(s); assert.ok(Math.abs(Math.log(s.market.px.energy / p) - (full - want)) < 1e-9, '닥친 아침: 나머지'); assert.equal(R.worldView(s).now.type, 'cold'); assert.equal(R.worldView(s).now.left, 1);
  const b = run(false, 5); s = b.s; while (s.slot < 3) R.doRest(s); R.endDay(s); p = s.market.px.energy; s.ev.length = 0; R.nextDay(s); assert.ok(Math.abs(Math.log(s.market.px.energy / p) + want) < 1e-9, '빗나가면 되돌아간다'); assert.ok(s.ev.some(e => e.t === 'world' && e.miss)); assert.equal(R.worldView(s).now, null); assert.equal(s.stats.wmiss, 1); assert.ok(!s.stats.world);
  let sum = 0, n = 0; // 예보가 뜬 아침에 사서 다음 날 아침에 판다 (수수료 빼고도)
  for (let seed = 1; seed <= 300; seed++) { const r = run((seed * 7919 % 100) < T.world_acc * 100, seed), t = r.s, p0 = t.market.px.energy; while (t.slot < 3) R.doRest(t); R.endDay(t); R.nextDay(t); sum += Math.log(t.market.px.energy / p0); n++; }
  assert.ok(sum / n < 0.012, '예보를 보고 산 하루 평균 ' + (sum / n * 100).toFixed(2) + '%');
})));
ok('세상 사건과 알바: 태풍엔 야외 일을 못 하고 · 폭우엔 전단지 불가에 배달 할증 · 정전엔 가게 일 불가 · 한파엔 야외 일의 체력 +30% · 명절엔 대목 (사업 자동 수입은 그대로)', () => now(() => {
  const s = at(8); s.slot = 2; s.biz = 3; const auto0 = R.acts(s).find(a => a.kind === 'rest').auto;
  strike(s, 'typhoon'); for (const id of ['flyer', 'delivery', 'driver']) { const a = job(s, id); assert.ok(a.banned && !a.ok && !a.any && !a.push && /태풍/.test(a.why), id); assert.equal(R.doJob(s, id, 0.8), false); } for (const id of ['loading', 'store', 'cafe', 'tutor', 'lecture', 'tv', 'advise']) assert.ok(job(s, id).ok, id);
  assert.equal(R.acts(s).find(a => a.kind === 'rest').auto, auto0, '직원이 하는 일은 날씨와 무관');
  strike(s, 'rain'); assert.ok(job(s, 'flyer').banned); let d = job(s, 'delivery'); assert.ok(d.ok); assert.equal(d.pay, r1k(T.pay_delivery * 125 * 1.3)); assert.equal(d.hp, Math.round(T.hp_delivery * 1.3)); assert.equal(d.mod.world, '폭우'); assert.equal(job(s, 'driver').hp, Math.round(T.hp_driver * 1.2));
  const c = s.cash, h = s.hp; assert.ok(R.doJob(s, 'delivery', 0.5)); assert.equal(s.cash, c + r1k(T.pay_delivery * 125 * 1.3)); assert.equal(s.hp, h - Math.round(T.hp_delivery * 1.3));
  const t = at(8); strike(t, 'blackout'); assert.ok(job(t, 'store').banned && job(t, 'cafe').banned && /정전/.test(job(t, 'cafe').why)); assert.ok(job(t, 'flyer').ok && job(t, 'tutor').ok);
  strike(t, 'snow'); t.slot = 2; assert.ok(job(t, 'delivery').banned && job(t, 'driver').banned); assert.equal(job(t, 'flyer').hp, Math.round(T.hp_flyer * 1.3));
  strike(t, 'cold', 2); assert.equal(job(t, 'flyer').hp, Math.round(T.hp_flyer * 1.3)); assert.equal(job(t, 'loading').hp, T.hp_loading); assert.equal(job(t, 'store').hp, T.hp_store);
  strike(t, 'heat', 2); assert.equal(job(t, 'loading').hp, Math.round(T.hp_loading * 1.3));
  strike(t, 'holiday', 2); t.slot = 1; for (const id of ['store', 'cafe', 'delivery']) assert.equal(job(t, id).pay, r1k(T['pay_' + id] * 1.2), id); assert.equal(job(t, 'flyer').pay, T.pay_flyer);
  strike(t, 'flu', 3); assert.equal(job(t, 'store').pay, r1k(T.pay_store * 0.85)); assert.equal(job(t, 'delivery').pay, r1k(T.pay_delivery * 1.2));
  t.market.world[0].truth = false; assert.equal(R.worldNow(t), null, '빗나간 예보는 아무 일도 없다'); assert.equal(job(t, 'store').pay, T.pay_store);
}));
ok('세상 사건과 밤: 한파 · 태풍의 서울역은 덜 회복하고(찜질방부터는 그대로), 독감은 고시원 아래까지. 이틀짜리는 이틀 밤', () => now(() => withTune({ event_p: 0, world_p: 0 }, () => {
  const base = t => { const s = at(t); return R.sleepGain(s); };
  const a = strike(at(0), 'cold', 2); assert.equal(R.sleepGain(a), base(0) - 8); assert.equal(R.sleepGain(strike(at(1), 'cold', 2)), base(1));
  assert.equal(R.sleepGain(strike(at(0), 'typhoon')), base(0) - 10); assert.equal(R.sleepGain(strike(at(2), 'flu', 3)), base(2) - 5); assert.equal(R.sleepGain(strike(at(3), 'flu', 3)), base(3));
  a.cash = 1e6; a.hp = 20; while (a.slot < 3) R.doRest(a); const h = a.hp; R.endDay(a); assert.equal(a.hp, Math.min(100, h + base(0) - 8)); assert.ok(a.last.notes.some(n => /한파/.test(n.text) && /찜질방/.test(n.text)));
  R.nextDay(a); assert.equal(R.worldView(a).now.type, 'cold'); assert.equal(R.worldView(a).now.sleepPen, 8); while (a.slot < 3) R.doRest(a); R.endDay(a); R.nextDay(a); assert.equal(R.worldView(a).now, null, '이틀 뒤에는 끝');
  const v = R.worldView(at(3)); assert.deepEqual([v.season, v.seasonName, v.seasonLeft, v.nextSeason], [0, '가을', 14, '겨울']);
})));
ok('세상 사건과 재산: 지진이면 부동산 시세 −3%(집값 · 가진 집, 차트 점은 그대로) · 체력 −6 · 가진 집과 건물의 수리비(못 내면 외상)', () => now(() => withTune(Object.assign({ event_p: 0, world_p: 0, re_sigma: 0, re_boom: 0, re_flat: 0, re_slump: 0, prop_vacant_p: 0 }, quiet), () => {
  let paidAny = 0, owedAny = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const poor = seed % 2 === 0, s = at(5, seed); s.homeVal = R.homePrice(s, 5); s.est = { 5: s.homeVal }; for (const id of ['stall', 'shop', 'bldg']) assert.ok(R.buyProp(s, id)); day(s); if (s.day % 7 === 0) day(s);
    s.market.world = [{ id: 1, type: 'quake', day: s.day + 1, days: 1, warn: false, truth: true }]; while (s.slot < 3) R.doRest(s); R.endDay(s);
    if (poor) s.cash = 50000; const c = s.cash, hv = s.homeVal, idx = s.re.idx, hl = s.re.hist.length, hp = s.hp, ar = s.arrears; s.ev.length = 0; R.nextDay(s);
    const e = s.ev.find(x => x.t === 'world'); assert.ok(e && e.type === 'quake'); assert.ok(Math.abs(s.re.idx / idx - Math.exp(-0.03)) < 1e-9); assert.equal(s.re.hist.length, hl); assert.ok(Math.abs(e.re - (Math.exp(-0.03) - 1)) < 1e-9);
    assert.ok(Math.abs(s.homeVal - hv * Math.exp(-0.03)) <= M); assert.equal(s.hp, Math.max(0, hp - 6)); assert.equal(R.homePrice(s, 6), Math.round(T.price_house * s.re.idx / 10000) * 10000);
    assert.equal(e.cost % 1000, 0); assert.equal(c - s.cash, e.cost - e.owe); assert.equal(s.arrears - ar, e.owe); assert.equal(s.stats.repair || 0, e.cost);
    if (e.cost > 0) { paidAny++; assert.ok(e.cost <= r1k((hv + 2e8) * 0.015) + 3000); if (poor) { owedAny += e.owe > 0 ? 1 : 0; assert.ok(s.cash >= 0); } else assert.equal(e.owe, 0); }
  }
  assert.ok(paidAny >= 12 && owedAny >= 3, '수리비 ' + paidAny + '번 · 외상 ' + owedAny + '번');
  const r = at(3, 4); r.lease = 'rent'; day(r); r.market.world = [{ id: 1, type: 'quake', day: r.day + 1, days: 1, warn: false, truth: true }]; day(r); assert.equal(r.ev.find(x => x.t === 'world').cost, 0, '셋집은 집주인이 고친다');
})));
ok('세상 사건이 닥친 아침에는 돌발 사건이 겹치지 않고, 재난 뒤 사흘 안에는 복구 봉사 · 재난 지원금이 뜬다', () => now(() => withTune(Object.assign({ event_p: 1, world_p: 0 }, quiet), () => {
  const s = at(3, 9); s.day = 6; s.market.world = [{ id: 1, type: 'typhoon', day: 7, days: 1, warn: true, truth: true, pre: 1, told: 1 }]; day(s); assert.equal(R.worldView(s).now.type, 'typhoon'); assert.equal(s.event, null, '세상 사건이 닥친 아침');
  const vol = R.EVENTS.find(e => e.id === 'volunteer'), rel = R.EVENTS.find(e => e.id === 'relief'); assert.equal(vol.when(s), false, '그날은 아직'); let seen = 0;
  for (let d = 0; d < 3; d++) { day(s); assert.ok((s.evDay.volunteer || vol.when(s)) && (s.evDay.relief || rel.when(s)), '한 번 뜬 것은 이레 동안 다시 안 뜬다'); assert.ok(s.event, '조용한 아침에는 돌발 사건'); if (s.event === 'volunteer' || s.event === 'relief') seen++; R.choose(s, 'b'); s.offer = null; s.picks = 0; }
  day(s); assert.equal(vol.when(s), false, '나흘째에는 끝'); if (s.event) R.choose(s, 'b');
  let hot = 0; for (let seed = 1; seed <= 40; seed++) { const t = at(3, seed); t.day = 9; t.wlast = { type: 'quake', day: 8 }; day(t); if (t.event === 'volunteer' || t.event === 'relief') hot++; }
  assert.ok(hot >= 20, '재난 다음 날 40판 가운데 ' + hot + '판');
  const u = at(3, 2); u.wlast = { type: 'cold', day: u.day - 1 }; assert.equal(vol.when(u), false, '한파는 재난 지원이 없다');
})));
ok('종목 열여섯: 주식 · ETF 열넷과 코인 둘이 사는 곳을 따라 열리고(찜질방 3 → 고시원 6 → 원룸 9 → 전세 11 → 아파트 13 → 주택 14), ETF 는 소식이 없어 공부로 알아낼 것도 없다', () => now(() => {
  assert.equal(R.ASSETS.length, 16); assert.equal(R.ASSETS.filter(a => a.kind === 'stock').length, 14); assert.equal(R.ASSETS.filter(a => a.kind === 'coin').length, 2);
  const vis = t => { const s = at(t); return R.ASSETS.filter(a => R.visible(s, a.id)).map(a => a.id); };
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 8].map(t => R.holdings(at(t)).rows.length), [0, 3, 6, 9, 11, 13, 14, 14]);
  assert.ok(vis(2).indexOf('etf') >= 0 && vis(2).indexOf('gold') < 0); assert.ok(vis(3).indexOf('gold') >= 0 && vis(3).indexOf('coin') >= 0 && vis(3).indexOf('doge') < 0 && vis(3).indexOf('insure') < 0);
  assert.ok(vis(4).indexOf('insure') >= 0 && vis(4).indexOf('air') >= 0 && vis(4).indexOf('doge') >= 0); assert.ok(vis(5).indexOf('energy') >= 0 && vis(5).indexOf('defense') >= 0 && vis(5).indexOf('inv') < 0); assert.ok(vis(6).indexOf('inv') >= 0);
  const st = new Set(); for (let seed = 1; seed <= 40; seed++) { const s = at(6, seed); s.hp = 100; s.know = T.know_n3; assert.ok(R.acts(s).find(a => a.kind === 'study').pool > 0); R.doStudy(s); for (const h of R.hintsView(s)) st.add(h.asset); for (const n of s.market.news) st.add(n.asset); }
  assert.ok(['etf', 'gold', 'inv'].every(id => !st.has(id)), 'ETF 는 소식이 없다'); assert.ok(['air', 'energy', 'insure', 'defense', 'doge', 'coin', 'buldak', 'daejang'].every(id => st.has(id)), [...st].join());
  assert.equal(R.buyUnits(at(3), 'insure', 1), false, '아직 안 보이는 종목'); const b = at(4); assert.ok(R.buyUnits(b, 'insure', 3) && R.buyUnits(b, 'etf', 3) && R.buyUnits(b, 'gold', 2)); assert.equal(b.hold.insure.units, 3); assert.ok(R.sellUnits(b, 'insure', 3));
  for (const id of ['air', 'energy', 'insure', 'defense', 'doge']) assert.ok(R.SHOCKS.some(k => k.asset === id), id + ' 속보'); assert.ok(R.SHOCKS.every(k => R.ASSETS.some(a => a.id === k.asset)));
  let heads = new Set(); for (let seed = 1; seed <= 30; seed++) { const t = at(6, seed); for (const n of t.market.news) { heads.add(n.asset); assert.ok(n.head && n.head.length > 3); } } assert.ok(['air', 'energy', 'insure', 'defense', 'doge'].every(id => heads.has(id)), '새 종목의 소식');
}));
ok('멍멍코인: 전세부터, 포지션은 한 번에 한 코인, 값 · 청산 · 정리는 그 코인의 시세로 (달나라코인과 따로)', () => now(() => withTune({ event_p: 0, world_p: 0 }, () => {
  const a = at(3); assert.equal(R.levOpen(a, 1, 100 * M, 2, 'doge'), false); assert.ok(a.ev.some(e => e.t === 'deny' && /전세부터/.test(e.why))); assert.equal(R.levOpen(a, 1, 100 * M, 2, 'daejang'), false);
  const s = at(4); s.cash = 1000 * M; assert.ok(R.levOpen(s, 1, 100 * M, 2, 'doge')); assert.equal(s.lev.id, 'doge'); assert.equal(s.lev.entry, s.market.px.doge); assert.equal(R.levOpen(s, 1, 100 * M, 2, 'coin'), false, '한 번에 하나');
  const v0 = R.levValue(s); s.market.px.coin *= 3; assert.equal(R.levValue(s), v0, '달나라코인이 움직여도 그대로'); s.market.px.doge *= 1.1; assert.ok(Math.abs(R.levValue(s) - s.lev.margin * 1.2) < 1);
  const h = R.holdings(s); assert.equal(h.lev.id, 'doge'); assert.equal(h.lev.name, '멍멍코인');
  const c = s.cash; assert.ok(R.levClose(s)); assert.ok(s.cash > c + 100 * M); assert.ok(s.stats.dogeGain > 0); assert.ok(s.ach.indexOf('doge') >= 0);
  assert.ok(R.levOpen(s, 1, 100 * M, 5, 'doge')); assert.equal(s.lev.lev, 3, '멍멍코인은 3배까지'); s.market.px.doge *= 0.55; R.doRest(s); assert.equal(s.lev, null); assert.ok(s.ev.some(e => e.t === 'liq' && e.id === 'doge'));
  assert.ok(R.levOpen(s, -1, 100 * M, 2)); assert.equal(s.lev.id, 'coin', '안 주면 달나라코인'); const o = at(3); o.lev = { dir: 1, lev: 2, put: 100, margin: 100, entry: o.market.px.coin, day: 1 }; assert.equal(R.levId(o.lev), 'coin'); assert.ok(Math.abs(R.levValue(o) - 100) < 1e-9, '예전 저장의 포지션(코인 이름 없음)');
  const d = at(4); d.cash = 1000 * M; R.levOpen(d, 1, 100 * M, 2, 'doge'); d.tier = 3; assert.ok(R.visible(d, 'doge'), '든 코인은 내려가도 보인다'); assert.ok(R.levClose(d));
})));
ok('신용 보고서: 점수는 다섯 항목의 합이고(시작 점수 + 항목), 변동 내역 · 등급표 · 다음 등급의 숫자가 나온다', () => now(() => withTune({ event_p: 0, world_p: 0 }, () => {
  const s = R.create(4); s.quest = 99; s.cash = 3000 * M; R.move(s, 1); R.move(s, 2);
  let v = R.creditView(s); assert.equal(v.score, T.credit_start + T.credit_addr + v.factors.find(f => f.id === 'asset').pts); assert.equal(v.factors.find(f => f.id === 'age').pts, T.credit_addr); assert.equal(v.grade, 6); assert.equal(v.name, '위험'); // 칭호가 오른 몫(소득과 자산)은 가진 돈에 따라 assert.deepEqual(v.factors.map(f => f.id), ['pay', 'debt', 'age', 'asset', 'mix']);
  const sum = () => R.creditView(s).factors.reduce((a, f) => a + f.pts, 0);
  for (let d = 0; d < 30; d++) { day(s, x => R.doJob(x, 'store', 0.8) || R.doRest(x)); s.offer = null; s.picks = 0; }
  R.eat(s, 'gukbap'); R.buyItem(s, 'mat'); R.move(s, 3); R.move(s, 4); v = R.creditView(s);
  assert.equal(sum(), v.score - T.credit_start, '항목의 합 = 점수 − 시작 점수'); assert.equal(v.base, T.credit_start);
  const f = id => v.factors.find(x => x.id === id);
  assert.equal(f('pay').pts, 4 * T.credit_ontime + T.credit_streak); assert.equal(f('age').pts, T.credit_addr + T.credit_age); assert.equal(f('debt').pts, 0); assert.ok(f('asset').pts >= T.credit_title); assert.equal(f('mix').pts, T.credit_contract + 2 * T.credit_spend);
  assert.equal(f('pay').state, 'good'); assert.ok(/제때 4번 · 연속 4번/.test(f('pay').line)); assert.equal(f('debt').state, 'good'); assert.ok(/4주/.test(f('age').line)); assert.ok(/전세/.test(f('mix').line)); for (const x of v.factors) assert.ok(x.name && x.line && x.tip && ['good', 'ok', 'bad'].indexOf(x.state) >= 0);
  assert.ok(v.log.length >= 6 && v.log.length <= 12); assert.equal(v.log[0].day, s.day, '새 것이 위'); assert.ok(v.log.every(l => l.why && l.n && l.day >= 1 && l.cat)); assert.ok(v.log.some(l => /연속/.test(l.why)) && v.log.some(l => /거래 기간/.test(l.why)) && v.log.some(l => /소비 실적/.test(l.why)));
  assert.equal(v.table.length, 7); assert.deepEqual(v.table.map(r => r.name), ['최우량', '우량', '양호', '보통', '주의', '위험', '대출 불가']); assert.equal(v.table.filter(r => r.me).length, 1); assert.equal(v.table.find(r => r.me).grade, v.grade);
  const me = v.table.find(r => r.me); assert.equal(me.limit, v.limit); assert.equal(me.rate, v.rate); assert.equal(me.ltv, v.ltv); assert.equal(me.mort, v.mort); assert.equal(v.table[6].limit, 0); assert.equal(v.table[0].limit, Math.round(T.cl_limit_4 * T.cl_mult_1 / 10000) * 10000);
  assert.equal(v.up.grade, v.grade - 1); assert.ok(v.up.limit > v.limit && v.up.rate < v.rate && v.up.ltv >= v.ltv); assert.equal(v.toNext, v.up.from - v.score);
  const w = R.create(1); assert.equal(R.creditView(w).factors.find(x => x.id === 'age').state, 'bad'); assert.equal(R.creditView(w).up.grade, 6); assert.equal(R.creditView(w).name, '대출 불가');
})));
ok('신용의 새 규칙: 4번 연속 제때마다 +10(밀리면 처음부터) · 주소가 생긴 뒤 4주마다 +5(여섯 번까지) · 일요일 밤 통장을 한도의 80% 넘게 쓰고 있으면 −10 · 가게 소비 실적', () => now(() => withTune({ event_p: 0, world_p: 0, credit_title: 0 }, () => {
  const s = R.create(4); s.quest = 99; s.cash = 5000 * M; R.move(s, 1); R.move(s, 2); const pts = id => R.creditView(s).factors.find(f => f.id === id).pts;
  const week = () => { toSunday(s); R.endDay(s); R.nextDay(s); s.offer = null; s.picks = 0; };
  for (let i = 1; i <= 8; i++) { week(); assert.equal(s.crStreak, i); assert.equal(pts('pay'), i * T.credit_ontime + Math.floor(i / 4) * T.credit_streak, i + '주'); assert.equal(pts('age'), T.credit_addr + Math.floor(i / 4) * T.credit_age); assert.equal(s.crWeeks, i); }
  assert.ok(s.ach.indexOf('streak4') >= 0);
  const c = s.cash; s.cash = 0; s.cl = 0; s.credit = 350; s.cr.pay -= 0; toSunday(s); s.cash = 0; R.endDay(s); assert.equal(s.crStreak, 0, '밀리면 처음부터'); R.nextDay(s); s.cash = c; s.credit = 700;
  for (let i = 1; i <= 3; i++) { week(); assert.equal(s.crStreak, i); } const p3 = pts('pay'); week(); assert.equal(pts('pay'), p3 + T.credit_ontime + T.credit_streak, '다시 4번째에');
  for (let i = 0; i < 16; i++) week(); assert.equal(pts('age'), T.credit_addr + T.credit_age_max * T.credit_age, '여섯 번까지');
  const lim = R.creditView(s).limit; assert.ok(lim > 0); const d0 = pts('debt');
  R.borrow(s, Math.floor(lim * 0.79 / 10000) * 10000); week(); assert.equal(pts('debt'), d0, '80% 아래는 그대로'); assert.equal(R.creditView(s).factors.find(f => f.id === 'debt').state, 'ok');
  R.borrow(s, R.creditView(s).room); assert.equal(R.creditView(s).factors.find(f => f.id === 'debt').state, 'bad'); toSunday(s); R.endDay(s); assert.equal(pts('debt'), d0 - T.credit_use_pen); assert.ok(s.last.notes.some(n => /한도의 80%/.test(n.text))); assert.ok(R.creditView(s).log.some(l => /한도 가까이/.test(l.why) && l.cat === 'debt' && l.n === -T.credit_use_pen)); R.nextDay(s);
  R.repayCl(s, s.cl); s.credit = 500; const m0 = pts('mix'), sc0 = s.credit; s.spent = 0; s.crSpend = 0; // 점수가 1,000 에 닿아 있으면 더 오르지 않으니 낮춰 놓고 본다
  R.eat(s, 'kimbap'); assert.equal(pts('mix'), m0); s.spent = 99000; s.ate = 0; R.eat(s, 'kimbap'); assert.equal(s.crSpend, 1); assert.equal(pts('mix'), m0 + T.credit_spend); assert.equal(s.credit, Math.min(1000, sc0 + T.credit_spend));
  s.tier = 6; s.stats.maxTier = 6; s.cash = 5e8; assert.ok(R.buyItem(s, 'watch')); assert.equal(s.crSpend, 4, '한 번에 여러 단계'); assert.equal(R.creditView(s).factors.find(f => f.id === 'mix').pts, m0 + 4 * T.credit_spend); assert.ok(/1 \/ 5|4 \/ 5/.test(R.creditView(s).factors.find(f => f.id === 'mix').line));
})));
ok('돌발 사건 서른다섯: 새 열셋도 주거에 맞게 — 보증 사고는 빚으로(일요일 정산에), 스미싱 · 한도 증액 · 봉사는 신용점수에, 중고 거래는 롱패딩', () => now(() => withTune({ credit_title: 0 }, () => {
  assert.equal(R.EVENTS.length, 35); const ids = ['phish', 'cosign', 'limit', 'subway', 'coldish', 'used', 'blood', 'fair', 'tax', 'unlisted', 'reunion', 'volunteer', 'relief']; assert.ok(ids.every(id => R.EVENTS.some(e => e.id === id)));
  const run = (id, k, seed, tier) => { const s = at(tier == null ? 3 : tier, seed); s.cash = 5000 * M; s.credit = 600; s.event = id; s.ev.length = 0; const w = R.worth(s); assert.ok(R.choose(s, k), id + k); return { s, w, text: s.ev.find(e => e.t === 'event_done').text }; };
  let good = 0, bad = 0;
  for (let seed = 1; seed <= 40; seed++) { const r = run('cosign', 'a', seed), s = r.s; if (s.arrears > 0) { bad++; assert.equal(s.arrears, 500000); assert.equal(s.credit, 570); assert.equal(R.worth(s), r.w - 500000); assert.ok(s.today.expense.some(x => /보증 사고/.test(x.label) && x.amt === 500000)); assert.equal(R.bill(s).arrears, 500000); } else { good++; assert.equal(s.credit, 610); assert.equal(s.cash, 5000 * M + 60000); } }
  assert.ok(good > 15 && bad > 8, '보증 ' + good + ' · 사고 ' + bad);
  good = 0; bad = 0; for (let seed = 1; seed <= 40; seed++) { const s = run('phish', 'a', seed).s; if (s.credit === 610) good++; else { bad++; assert.equal(s.credit, 580); assert.equal(s.cash, 5000 * M - 200000); } } assert.ok(good > 8 && bad > 12);
  const lim = at(3, 1); lim.credit = 600; const l0 = R.creditView(lim).limit, ev = R.EVENTS.find(e => e.id === 'limit'); assert.ok(ev.when(lim)); lim.event = 'limit'; R.choose(lim, 'a'); assert.equal(R.creditView(lim).limit, Math.round(l0 * 1.1 / 10000) * 10000); assert.equal(ev.when(lim), false, '한 번만');
  const no = at(3, 1); no.credit = 600; no.event = 'limit'; R.choose(no, 'b'); assert.equal(no.credit, 605); no.credit = 450; assert.equal(ev.when(no), false, '5등급부터');
  let got = 0; for (let seed = 1; seed <= 30; seed++) { const s = run('used', 'a', seed, 2).s; if (s.items.padding) { got++; assert.equal(s.wear, 'padding'); } assert.equal(s.cash, 5000 * M - 100000); } assert.ok(got > 8 && got < 26); assert.equal(R.EVENTS.find(e => e.id === 'used').when(Object.assign(at(2), { items: { padding: 1 } })), false);
  let win = 0, tot = 0; for (let seed = 1; seed <= 400; seed++) { const s = run('unlisted', 'a', seed).s; tot += s.cash - 5000 * M; if (s.cash > 5000 * M) win++; } assert.ok(tot < 0, '비상장 권유는 남는 장사가 아니다'); assert.ok(win > 60 && win < 140);
  const v = run('volunteer', 'b', 1).s; assert.equal(v.credit, 605); const f = run('fair', 'a', 1, 1).s; assert.equal(f.buff.nextJob, 1.5); const re = run('reunion', 'a', 1, 5).s; assert.equal(re.buff.promo, re.day);
  assert.equal(run('relief', 'a', 1).s.cash, 5000 * M + 100000); assert.ok(run('tax', 'a', 1, 6).s.cash < 5000 * M);
})));
ok('저장 v5: 예전 저장(v4 — 알바 넷 · 종목 여덟)을 불러오면 새 알바 · 종목 · 신용 항목이 채워지고, 세상 사건이 도는 채로 이어 갈 수 있다', () => now(() => withTune({ event_p: 0 }, () => {
  const s = at(3, 8); s.cash = 3000 * M; s.credit = 620; s.jobs.flyer = 5; R.buy(s, 'daejang', 100 * M); R.levOpen(s, 1, 100 * M, 2); const o = JSON.parse(R.save(s));
  o.v = 4; for (const id of ['cafe', 'tutor', 'driver', 'lecture', 'tv', 'advise']) delete o.jobs[id];
  for (const id of ['etf', 'gold', 'insure', 'air', 'energy', 'defense', 'inv', 'doge']) { delete o.market.px[id]; delete o.market.hist[id]; delete o.market.chg[id]; delete o.hold[id]; }
  for (const k of ['cr', 'crLog', 'crStreak', 'crWeeks', 'crSpend', 'spent', 'clBoost', 'ever']) delete o[k]; delete o.market.world; delete o.lev.id;
  const w = R.worth(s), t = R.load(JSON.stringify(o)); assert.ok(t); assert.equal(t.v, 6); assert.equal(R.worth(t), w, '순자산은 그대로');
  assert.deepEqual(Object.keys(t.jobs).sort(), R.JOBS.map(j => j.id).sort()); assert.equal(t.jobs.cafe, 0); assert.equal(t.jobs.flyer, 5); assert.deepEqual(t.ever, { flyer: 1 });
  for (const a of R.ASSETS) {
    assert.equal(t.market.px[a.id], o.market.px[a.id] ?? a.px, a.id);
    assert.deepEqual(t.market.hist[a.id], o.market.hist[a.id] ?? [a.px], a.id);
    assert.ok(t.hold[a.id]);
  }
  assert.deepEqual(t.market.world, []);
  assert.equal(t.credit, o.credit); assert.deepEqual(t.cr, { pay: o.credit - T.credit_start - T.credit_addr, debt: 0, age: T.credit_addr, asset: 0, mix: 0 }, '주소 몫은 거래 기간에, 나머지는 상환 이력에'); assert.equal(R.creditView(t).factors.reduce((a, f) => a + f.pts, 0), o.credit - T.credit_start); assert.deepEqual(t.crLog, []);
  assert.equal(R.levId(t.lev), 'coin'); assert.ok(R.levValue(t) > 0);
  let worlds = 0; for (let d = 0; d < 40; d++) { day(t, x => R.doJob(x, 'cafe', 0.8) || R.doRest(x)); while (t.offer) R.pickPerk(t, safePerk(t)); worlds += t.ev.filter(e => e.t === 'world').length; t.ev.length = 0; const bad = JSON.stringify(t).match(/NaN|null,"px"/); assert.ok(!bad); assert.ok(Number.isFinite(R.worth(t)) && Number.isFinite(t.hp)); }
  assert.ok(worlds >= 2, '이어 한 40일에 세상 사건 ' + worlds + '번'); assert.ok(t.jobs.cafe > 0); assert.equal(JSON.parse(R.save(t)).v, 6); assert.ok(R.load(R.save(t)));
  for (const a of R.ASSETS) assert.ok(Number.isFinite(t.market.px[a.id]) && t.market.px[a.id] >= 10, a.id);
})));
ok('당일 등락률: 시가가 없으면 첫 기록 대비, 시가나 기존 기록이 있으면 그대로', () => {
  const s = R.create(5);
  assert.equal(R.todayChange(s, 'daejang'), null);
  let afternoon;
  for (let slot = 1; slot <= 3; slot++) {
    assert.ok(R.doRest(s));
    const old = JSON.parse(R.save(s)); old.v = 4;
    delete old.market.px.gold; delete old.market.hist.gold; delete old.market.chg.gold; delete old.hold.gold;
    const migrated = R.load(JSON.stringify(old));
    assert.deepEqual(R.todayChange(migrated, 'gold'), { pct: 0, fromOpen: false });
    assert.deepEqual(migrated.market.hist.gold, [12500]);
    const history = old.market.hist.daejang;
    const expected = old.market.px.daejang / history[history.length - 1 - slot] - 1;
    assert.deepEqual(R.todayChange(migrated, 'daejang'), { pct: expected, fromOpen: true });
    assert.deepEqual(migrated.market.hist.daejang, history);
    if (slot === 1) afternoon = R.load(R.save(migrated));
  }
  assert.deepEqual(R.todayChange(afternoon, 'gold'), { pct: 0, fromOpen: false });
  for (let slot = 2; slot <= 3; slot++) {
    assert.ok(R.doRest(afternoon));
    assert.deepEqual(R.todayChange(afternoon, 'gold'), { pct: afternoon.market.px.gold / 12500 - 1, fromOpen: false });
    assert.equal(afternoon.market.hist.gold.length, slot);
  }
  assert.ok(R.endDay(afternoon)); assert.ok(R.nextDay(afternoon));
  const open = afternoon.market.px.gold;
  assert.equal(R.todayChange(afternoon, 'gold'), null);
  assert.ok(R.doRest(afternoon));
  assert.deepEqual(R.todayChange(afternoon, 'gold'), { pct: afternoon.market.px.gold / open - 1, fromOpen: true });
});
ok('업적 48개: 새 여덟(N잡러 · 세상 사건 · 빗나간 예보 · 수리비 · 거꾸로ETF · 여러 바구니 · 성실 납부 · 멍멍)이 조건에 맞게 한 번씩', () => now(() => withTune({ event_p: 0, world_p: 0 }, () => {
  assert.equal(R.achList().length, 48); assert.equal(new Set(R.achList().map(a => a.id)).size, 48); assert.ok(R.achList().every(a => a.name && a.hint && a.icon));
  const s = at(8); s.hp = 100; for (const j of R.JOBS) { s.slot = j.id === 'driver' ? 2 : 1; s.hp = 100; s.did = null; assert.ok(R.doJob(s, j.id, 0.5), j.id); } assert.ok(s.ach.indexOf('jobs10') >= 0);
  const t = at(6); for (const id of ['daejang', 'bank', 'buldak', 'etf']) R.buyUnits(t, id, 1); assert.ok(t.ach.indexOf('basket') < 0); R.buyUnits(t, 'inv', 100); assert.ok(t.ach.indexOf('basket') >= 0);
  t.market.px.inv *= 1.2; R.sellUnits(t, 'inv', 100); assert.ok(t.stats.invGain > 0 && t.ach.indexOf('hedge') >= 0);
  t.stats.world = 5; t.stats.wmiss = 1; t.stats.repair = 1000; R.doRest(t); for (const id of ['storm', 'forecast', 'repair']) assert.ok(t.ach.indexOf(id) >= 0, id);
  const four = at(4); four.jobs = { flyer: 12, loading: 12, store: 12, delivery: 0, cafe: 12, tutor: 0, driver: 0, lecture: 0, tv: 0, advise: 0 }; R.doRest(four); assert.ok(four.ach.indexOf('allskill') >= 0, '네 가지를 숙련 3단계');
})));
// ── 2026-11-21 독립 검토에서 나온 것 ──
ok('코인이 바닥 가까이 내려가면 100:1 로 합친다: 표기만 100배 · 포지션의 손익과 청산 값의 비율은 그대로 — 바닥(10원)에 닿아 롱이 공짜가 되는 일이 없다', () => now(() => {
  withTune(Object.assign({ event_p: 0, world_p: 0, dg_sigma: 0, dg_momentum: 0, lev_fund: 0 }, quiet), () => {
    const s = at(4, 5); s.market.px.doge = 30; assert.ok(R.levOpen(s, 1, 1000000, 2, 'doge')); const e0 = s.lev.entry;
    s.market.px.doge = 19.5; const v0 = R.levValue(s), n0 = s.market.hist.doge.length, h0 = s.market.hist.doge[n0 - 1]; s.ev.length = 0;
    R.doRest(s); // 한 칸: 움직임 0 이라 값은 그대로인데 20 아래라 합쳐진다
    assert.ok(Math.abs(s.market.px.doge - 1950) < 1e-6, '값 ' + s.market.px.doge); assert.ok(Math.abs(s.lev.entry - e0 * 100) < 1e-6); assert.ok(Math.abs(R.levValue(s) - v0) < 1, '손익 그대로 ' + v0 + ' → ' + R.levValue(s));
    assert.ok(Math.abs(R.levLiq(s.lev) - 1500) < 1e-6, '청산 값도 100배'); assert.ok(Math.abs(s.market.hist.doge[n0 - 1] - h0 * 100) < 1e-6, '차트도 같이 옮긴다');
    assert.equal(s.ev.filter(e => e.t === 'merge' && e.id === 'doge').length, 1); R.doRest(s); assert.equal(s.ev.filter(e => e.t === 'merge').length, 1, '한 번만');
    s.market.px.coin = 12; R.doRest(s); assert.ok(s.market.px.coin >= 1000, '달나라코인도 ' + s.market.px.coin);
    const m3 = at(4, 5); assert.equal(R.levMax('doge'), 3); assert.equal(R.levMax('coin'), 5); assert.ok(R.levOpen(m3, 1, 1000000, 5, 'doge')); assert.equal(m3.lev.lev, 3, '멍멍코인은 3배까지 (5배를 청해도)'); R.levClose(m3); assert.ok(R.levOpen(m3, 1, 1000000, 5, 'coin')); assert.equal(m3.lev.lev, 5);
    const g = at(4, 5); g.market.world = [{ id: 1, type: 'crash', day: g.day + 1, days: 1, warn: false, truth: true }]; g.market.px.doge = 22; while (g.slot < 3) R.doRest(g); R.endDay(g); g.market.px.doge = 22; R.nextDay(g); assert.ok(g.market.px.doge >= 1000, '밤사이 갭으로 내려가도 ' + g.market.px.doge);
  });
  withTune({ event_p: 0 }, () => { // 긴 판에서도 코인 값은 바닥 근처에 머물지 않는다
    for (const seed of [3, 9, 27]) { const s = at(4, seed); for (let d = 0; d < 150; d++) { while (s.slot < 3) { R.doRest(s); assert.ok(s.market.px.doge >= 20 && s.market.px.coin >= 20, seed + ' ' + s.day + '일째 ' + s.market.px.doge); } R.endDay(s); R.nextDay(s); s.offer = null; s.picks = 0; assert.ok(s.market.px.doge >= 20 && s.market.px.coin >= 20); } }
  });
}));
ok('바닥까지 내려간 주식은 살 수 없다(더 내려갈 수 없는 값) · 다담아ETF 는 일요일 밤 부동산 시세로 뚝딱건설이 움직인 몫만큼 따라간다', () => now(() => withTune(Object.assign({ event_p: 0, world_p: 0 }, quiet), () => {
  const s = at(4, 5); s.market.px.hantang = 10; assert.equal(R.buy(s, 'hantang', 1000000), false); assert.equal(R.buyUnits(s, 'hantang', 10), false); s.market.px.hantang = 11; assert.ok(R.buyUnits(s, 'hantang', 10)); s.market.px.hantang = 10; assert.ok(R.sellUnits(s, 'hantang', 10), '파는 것은 된다');
  const t = at(4, 6); while (t.day % 7 !== 0) day(t); while (t.slot < 3) R.doRest(t); const d = t.re.next, p = Object.assign({}, t.market.px); R.endDay(t);
  assert.ok(Math.abs(d) > 1e-6); const lg = id => Math.log(t.market.px[id] / p[id]);
  assert.ok(Math.abs(lg('build') - T.bd_beta * d) < 1e-9); assert.ok(Math.abs(lg('etf') - T.bd_beta * d / 10) < 1e-9, 'ETF ' + lg('etf')); assert.ok(Math.abs(lg('inv') + T.bd_beta * d / 10) < 1e-9);
})));
ok('빗나갈 일이 없는 예보(명절 연휴)는 뜬 아침에 값에 전부 들어간다 — 닥친 아침에는 더 움직이지 않는다', () => now(() => withTune(Object.assign({ event_p: 0, world_p: 0 }, quiet), () => {
  const s = at(8, 5); day(s); s.market.world = [{ id: 1, type: 'holiday', day: s.day + 2, days: 2, warn: true, truth: true }];
  while (s.slot < 3) R.doRest(s); R.endDay(s); let p = s.market.px.air; R.nextDay(s); assert.ok(Math.abs(Math.log(s.market.px.air / p) - Math.log(1.08)) < 1e-9, '예보가 뜬 아침에 전부');
  while (s.slot < 3) R.doRest(s); R.endDay(s); p = s.market.px.air; R.nextDay(s); assert.ok(Math.abs(Math.log(s.market.px.air / p)) < 1e-9, '닥친 아침에는 그대로'); assert.equal(R.worldView(s).now.type, 'holiday');
})));
ok('못 하는 알바는 하다 만 것으로도 못 한다(태풍 날의 전단지 · 오전의 대리) · 밤 회복은 0 아래로 안 내려간다 · 한도가 0 인 7등급은 사용률로 더 깎지 않는다', () => now(() => withTune({ event_p: 0, world_p: 0 }, () => {
  const a = at(5); a.slot = 0; assert.equal(job(a, 'driver').banned, true); const c0 = a.cash; assert.equal(R.quitJob(a, 'driver', 1), false); assert.equal(a.cash, c0); assert.equal(a.slot, 0);
  const b = at(3); b.market.world = [{ id: 1, type: 'typhoon', day: b.day, days: 1, warn: true, truth: true, done: 1 }]; assert.equal(job(b, 'flyer').banned, true); assert.equal(R.quitJob(b, 'flyer', 1), false); assert.ok(R.quitJob(b, 'store', 1), '막히지 않은 일은 된다');
  const n = at(0); n.cash = 0; n.hp = 3; n.buff.sleepPen = 1; n.market.world = [{ id: 1, type: 'typhoon', day: n.day, days: 1, warn: true, truth: true, done: 1 }];
  assert.equal(R.sleepGain(n), 0, '서울역 12 − 태풍 10 − 잠 설침 15 → 0'); while (n.slot < 3) R.doRest(n); n.hp = 3; R.endDay(n); assert.ok(n.hp >= 0, '체력 ' + n.hp);
  const g = at(2); g.credit = 300; g.cr = { pay: -50, debt: 0, age: 0, asset: 0, mix: 0 }; g.cl = 50000; g.cash = 1e9; while (g.day % 7 !== 0) day(g); const before = g.cr.debt; while (g.slot < 3) R.doRest(g); R.endDay(g);
  assert.equal(R.creditView(g).limit, 0); assert.equal(g.cr.debt, before, '한도 0 이면 "한도 가까이 씀"으로 깎지 않는다');
})));
ok('방송이 잘 나가도 자동 수입이 없는 단계면 "내일 사업 매출" 알림을 띄우지 않는다', () => now(() => withTune({ event_p: 0, world_p: 0 }, () => {
  const a = at(7); a.biz = 0; a.log.length = 0; assert.ok(R.doJob(a, 'tv', 0.8)); assert.ok(!a.log.some(l => /사업 매출/.test(l.text || l)), JSON.stringify(a.log.slice(-2)));
  const b = at(7); b.biz = 3; b.log.length = 0; assert.ok(R.doJob(b, 'tv', 0.8)); assert.ok(b.log.some(l => /내일 사업 매출/.test(l.text || l)));
})));
// ── 2026-11-25 (iteration 7): 새 사다리로 옮기는 예전 저장 · 꾸미기 · 지침 없음 · 배달 · 집마다 수리비 ─────────────
ok('저장 v6: 예전 저장(v5 — 원룸 전세 · 현금으로 산 내 집 · 아파트 전세 · 살던 집을 팔고 올라간 별장)을 새 사다리로 옮긴다 — 순자산은 그대로, 하던 퀘스트는 같은 자리로, 끝낸 퀘스트의 보상은 다시 받지 않는다', () => now(() => withTune({ event_p: 0, world_p: 0 }, () => {
  const old = (tier, f) => { const s = R.create(21); s.quest = 99; s.tier = tier; s.stats.maxTier = tier; s.movedDay = 1; s.addr = 1; s.credit = 700; s.cash = 5000 * M; s.lease = tier >= 4 ? 'own' : 'rent'; if (f) f(s); const o = JSON.parse(R.save(s)); o.v = 5; delete o.est; delete o.qdone; for (const k of ['hints', 'newsTo', 'studyDay', 'shockLog']) delete o.market[k]; o.market.intel = null; o.market.brief = null; o.market.news = o.market.news.filter(n => n.day <= o.day + 1).map(n => { const c = Object.assign({}, n); delete c.pub; delete c.priced; return c; }); return o; };
  const wOld = o => Math.round(o.cash + (o.deposit || 0) + (o.homeVal || 0) - (o.loan ? o.loan.balance : 0) - (o.cl || 0) - (o.arrears || 0)); // 주식 · 상가가 없는 판의 순자산
  // ① 원룸 전세 → 전세 (건 보증금 그대로)
  let o = old(3, s => { s.lease = 'jeonse'; s.deposit = 6500000; s.quest = 12; }), t = R.load(JSON.stringify(o)); assert.equal(t.v, 6); assert.equal(t.tier, 4); assert.equal(t.lease, 'jeonse'); assert.equal(t.deposit, 6500000); assert.equal(R.worth(t), wOld(o)); assert.equal(t.stats.maxTier, 4);
  assert.equal(R.questView(t).id, 'lev', '하던 "레버리지" 퀘스트 그대로'); assert.ok(!t.qdone.includes('jeonse'));
  // ② 현금으로 산 내 집 → 전세 (집값이 그대로 보증금)
  o = old(4, s => { s.homeVal = 11000000; s.quest = 14; }); t = R.load(JSON.stringify(o)); assert.equal(t.tier, 4); assert.equal(t.lease, 'jeonse'); assert.equal(t.deposit, 11000000); assert.equal(t.homeVal, 0); assert.equal(R.worth(t), wOld(o)); assert.equal(R.questView(t).id, 'shop', '하던 "가게" 퀘스트 그대로');
  assert.ok(R.bizUp(t), '전세에서 가게를 차릴 수 있다'); assert.equal(R.questView(t).id, 'landlord');
  // ③ "내 집을 사라"를 하던 원룸 → 새 "전세로 올라가라"
  o = old(3, s => { s.deposit = 2000000; s.quest = 13; }); t = R.load(JSON.stringify(o)); assert.equal(t.tier, 3); assert.equal(R.questView(t).id, 'jeonse');
  // ④ 없어진 "신용을 쌓아라"를 하던 고시원 → 다음 것(원룸). 지나간 퀘스트의 보상은 다시 주지 않는다
  o = old(2, s => { s.deposit = 500000; s.quest = 9; }); t = R.load(JSON.stringify(o)); assert.equal(R.questView(t).id, 'oneroom'); const c4 = t.cash; R.doRest(t); assert.equal(t.cash, c4);
  // ⑤ 사 먹기를 하던 찜질방 → 첫 주식이 먼저. 사 먹기를 이미 끝낸 판은 그 보상을 또 받지 않는다
  o = old(1, s => { s.addr = 0; s.lease = ''; s.quest = 3; }); t = R.load(JSON.stringify(o)); assert.equal(R.questView(t).id, 'first_stock'); assert.ok(!t.qdone.includes('meal'));
  o = old(1, s => { s.addr = 0; s.lease = ''; s.quest = 4; s.stats.meals = 1; }); t = R.load(JSON.stringify(o)); assert.equal(R.questView(t).id, 'first_stock'); assert.ok(t.qdone.includes('meal'));
  const c5 = t.cash; assert.ok(R.buy(t, 'daejang', 10 * M)); assert.equal(R.questView(t).id, 'address', '이미 끝낸 사 먹기는 건너뛴다'); assert.equal(t.cash, c5 - 10 * M + T.q_stock_cash);
  // ⑥ 아파트 전세 → 그 보증금만큼의 내 집
  o = old(5, s => { s.lease = 'jeonse'; s.deposit = 33000000; s.homeVal = 0; }); t = R.load(JSON.stringify(o)); assert.equal(t.tier, 5); assert.equal(t.lease, 'own'); assert.equal(t.deposit, 0); assert.deepEqual(t.est, { 5: 33000000 }); assert.equal(t.homeVal, 33000000); assert.equal(R.worth(t), wOld(o));
  assert.equal(R.homeInfo(t, 6).sell, 33000000, '주택으로 올라갈 때 그만큼이 보태진다');
  // ⑦ 대출 낀 주택은 그대로
  o = old(6, s => { s.homeVal = 300000000; s.loan = { balance: 100000000, orig: 200000000, day: 1, rate: 0.02 }; }); t = R.load(JSON.stringify(o)); assert.deepEqual(t.est, { 6: 300000000 }); assert.equal(t.loan.balance, 100000000); assert.equal(R.worth(t), wOld(o)); assert.ok(t.stats.loaned);
  // ⑧ 살던 집을 팔고 올라간 별장: 가진 집은 별장 하나 — 호텔은 이제 더 사는 것이고, 압류되면 예전처럼 남은 돈(과 대출)으로 주택에
  o = old(7, s => { s.homeVal = 1500000000; s.loan = { balance: 1000000000, orig: 1000000000, day: 1, rate: 0.02 }; s.cash = 0; s.credit = 350; }); t = R.load(JSON.stringify(o)); assert.deepEqual(t.est, { 7: 1500000000 }); assert.equal(R.worth(t), wOld(o)); assert.equal(R.homeInfo(t, 8).add, true);
  t.missed = 1; t.arrears = 1; while (t.day % 7) { while (t.slot < 3) R.doRest(t); R.endDay(t); R.nextDay(t); } while (t.slot < 3) R.doRest(t); t.cash = 0; t.ev.length = 0; R.endDay(t);
  const f = t.ev.find(e => e.t === 'foreclose'); assert.ok(f && f.to === 6 && !f.kept, JSON.stringify(f)); assert.equal(t.tier, 6); assert.deepEqual(Object.keys(t.est), ['6'], '아래 집이 없으니 남은 돈으로 주택을 산다');
  // ⑨ 대출이 집값보다 큰 "내 집"(압류로 내려온 뒤 시세가 내린 판): 차액은 밀린 빚으로 남고(순자산 그대로), 4회에 나눠 갚던 돈이 한 번에 몰리므로 연체 횟수는 다시 센다 — 옮기자마자 쫓겨나지 않게 (2026-11-25 독립 검토)
  o = old(4, s => { s.homeVal = 11000000; s.loan = { balance: 15000000, orig: 16000000, day: 1, rate: 0.02 }; s.arrears = 2000000; s.missed = 1; s.cash = 1000000; }); t = R.load(JSON.stringify(o));
  assert.equal(t.tier, 4); assert.equal(t.lease, 'jeonse'); assert.equal(t.deposit, 0); assert.equal(t.loan, null); assert.equal(t.arrears, 6000000); assert.equal(t.missed, 0, '연체 횟수는 다시 센다'); assert.equal(R.worth(t), wOld(o), '순자산 그대로');
  o = old(4, s => { s.homeVal = 11000000; s.loan = { balance: 4000000, orig: 8000000, day: 1, rate: 0.02 }; s.missed = 1; }); t = R.load(JSON.stringify(o)); assert.equal(t.deposit, 7000000); assert.equal(t.arrears, 0); assert.equal(t.missed, 1, '빚이 몰리지 않는 판의 연체 횟수는 그대로'); assert.equal(R.worth(t), wOld(o));
  // 옮긴 판을 이어서 굴려도 깨지지 않는다 (사는 곳마다)
  for (const tier of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const u = R.load(JSON.stringify(old(tier, s => { if (tier >= 4) s.homeVal = [0, 0, 0, 0, 11e6, 55e6, 3e8, 15e8, 80e8][tier]; if (tier < 2) { s.addr = 0; s.lease = ''; } s.quest = 5; })));
    for (let d = 0; d < 12; d++) { day(u, x => R.doRest(x)); while (u.offer) R.pickPerk(u, safePerk(u)); }
    assert.ok(Number.isFinite(R.worth(u)) && Number.isFinite(u.cash) && u.market.newsTo >= u.day + T.news_ahead, 'tier ' + tier); assert.equal(u.homeVal, Object.values(u.est).reduce((a, b) => a + b, 0)); assert.equal(JSON.parse(R.save(u)).v, 6);
  }
})));
ok('꾸미기: 후드 색 여섯 · 머리 색 넷 · 바지 색 넷 (모습 = 후드 + 10 × 머리 + 100 × 바지), 엉뚱한 값은 거절 (2026-11-25 "후드 말고도 다른 곳도 더 바꿀 수 있는지?")', () => {
  const s = R.create(1); assert.deepEqual(R.LOOK_N, [6, 4, 4]);
  for (const n of [0, 5, 30, 35, 300, 335]) { assert.ok(R.setLook(s, n), String(n)); assert.equal(s.look, n); }
  for (const n of [6, 9, 40, 400, 345, 306, -1, NaN, 1.4e9]) assert.equal(R.setLook(s, n), false, String(n));
  assert.equal(s.look, 335); assert.equal(R.shopView(s).look, 335); assert.equal(R.load(R.save(s)).look, 335);
});
ok('"지침"은 없다: 체력이 바닥이어도 일당이 깎이지 않는다("쌩쌩"은 그대로) — 체력이 모자란 채 일하는 무리(쓰러질 수 있음)는 남는다 (2026-11-25 "지침 요소가 꼭 필요한지?")', () => real(() => {
  assert.equal(T.cond_tired_cut, 0);
  const lo = jobS(1, 20), mid = jobS(1, 50), hi = jobS(1, 90); assert.equal(R.condOf(lo), 'tired'); assert.equal(jobA(lo, 'flyer').pay, jobA(mid, 'flyer').pay, '체력 20 과 50 의 일당이 같다');
  assert.equal(R.condOf(hi), 'good'); assert.equal(jobA(hi, 'flyer').pay, Math.round(jobA(mid, 'flyer').pay * (1 + T.cond_good_pay) / 1000) * 1000);
  const p = jobS(1, 5), a = jobA(p, 'loading'); assert.ok(a.push && a.levels[0].risk > 0, '무리는 그대로');
}));
ok('배달은 덜 힘들고 더 준다: 220,000원 · 체력 26 — 체력 1에 버는 돈이 상하차보다 많다 (2026-11-25 "배달 - 체력 소모에 비해 돈을 조금 줌")', () => real(() => {
  assert.equal(T.pay_delivery, 220000); assert.equal(T.hp_delivery, 26); assert.ok(T.pay_delivery / T.hp_delivery > 8000 && T.pay_delivery / T.hp_delivery > T.pay_loading / T.hp_loading);
  const s = jobS(1, 100); assert.equal(jobA(s, 'delivery').levels[1].hp, 26); assert.ok(jobA(s, 'delivery').pay > jobA(s, 'loading').pay);
}));
ok('가진 집이 여럿이면 세상 사건의 수리비는 집마다 굴리고, 부동산 시세가 움직이면 집마다 따라간다', () => now(() => withTune(Object.assign({ event_p: 0, world_p: 0, re_sigma: 0, re_boom: 0, re_flat: 0, re_slump: 0 }, quiet), () => {
  let hits = 0; const names = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const s = at(8, seed); s.est = { 6: R.homePrice(s, 6), 7: R.homePrice(s, 7), 8: R.homePrice(s, 8) }; s.homeVal = s.est[6] + s.est[7] + s.est[8]; day(s); if (s.day % 7 === 0) day(s);
    s.market.world = [{ id: 1, type: 'quake', day: s.day + 1, days: 1, warn: false, truth: true }]; while (s.slot < 3) R.doRest(s); R.endDay(s);
    const e0 = Object.assign({}, s.est); s.ev.length = 0; s.log.length = 0; R.nextDay(s); const e = s.ev.find(x => x.t === 'world');
    for (const t of [6, 7, 8]) assert.ok(Math.abs(s.est[t] - e0[t] * Math.exp(-0.03)) <= M, '집마다 시세를 따라간다'); assert.equal(s.homeVal, s.est[6] + s.est[7] + s.est[8]);
    if (e.cost > 0) { hits++; const txt = (s.log.find(l => /수리비/.test(l.text)) || {}).text || '', seg = (txt.match(/([^.—]*) 수리비/) || [])[1] || ''; for (const nm of ['주택', '별장', '호텔']) if (seg.includes(nm)) names.add(nm); assert.ok(e.cost <= r1k(s.homeVal * 0.016), '수리비는 집값의 1.5% 안'); }
  }
  assert.ok(hits >= 20, '수리비 ' + hits + '번'); assert.equal(names.size, 3, '세 집 모두 한 번씩은: ' + [...names].join());
})));
console.log(n + '개 통과');
