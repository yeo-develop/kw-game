// PROTOTYPE - NOT FOR PRODUCTION
// 게임이 불러오지 않는 개발용 도구. 화면 없는 브라우저(Playwright)는 KW_PLAYWRIGHT 환경 변수로 위치를 줄 수 있다.
// 실제 시간 · 실제 클릭으로 첫 이틀을 해 보는 점검 (사람이 하듯: 클릭 사이에 기다림). 창 없이 돈다.
// 처음 연 사람의 길 그대로라서 첫 판 안내(튜토리얼)를 따라간다: 전단지 → 시작 전 화면(시연 · 강도) → 세 칸 → 하루 마치기 → 찜질방 → 마무리.
// node rt.js <게임 폴더> <찍을 폴더>
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.KW_PLAYWRIGHT || '/Users/admin/projects/outsourcing/high-order-front/node_modules/playwright');
const advanceOpening = require('./opening');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')), out = process.argv[3] || path.join(dir, 'evidence', 'rt');
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const errs = [], log = [];
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  page.on('pageerror', e => errs.push('uncaught: ' + e.message));
  const url = 'file://' + path.resolve(dir, 'index.html') + '?seed=5';
  await page.goto(url);
  const st = () => page.evaluate(() => { const s = window.game.state; return { scene: window.game.scene, day: s.day, slot: s.slot, cash: s.cash, hp: s.hp, tier: s.tier, quest: s.quest, modal: s.modal, coach: s.coach }; });
  const wait = ms => page.waitForTimeout(ms);
  const shot = n => page.screenshot({ path: path.join(out, n + '.png') });
  const note = async t => { const s = await st(); log.push(t + ' → ' + JSON.stringify(s)); return s; };
  const clear = async () => { // 떠 있는 창을 종류에 맞게 닫고(특성은 첫째 카드, 돌발 사건은 둘째 선택 뒤 확인), 본 창의 종류를 차례로 돌려줌
    const seen = []; let last = '';
    for (let i = 0; i < 16; i++) {
      const m = (await st()).modal; if (!m || m === 'drill') break; // 코인 연습은 따로 눌러서 지나간다
      const sig = m + ':' + await page.evaluate(() => (document.querySelector('#veil h3, #veil .qdone b') || {}).textContent || ''); // 같은 종류라도 제목이 다르면 다른 창
      if (sig !== last) { seen.push(m); last = sig; }
      if (m === 'perk') {
        await page.waitForFunction(() => window.game.state.guard === 0);
        const [id, n] = await page.evaluate(() => { const s = window.game.state.raw, id = s.offer[0]; return [id, window.Rules.perk(s, id)]; });
        await page.click('#perk-confirm');
        if (await page.evaluate(id => window.Rules.perk(window.game.state.raw, id), id) !== n + 1) throw new Error('첫 특성 확정으로 보유 수가 하나 늘지 않음: ' + id);
      } else if (m === 'event' && await page.locator('[data-do="ev"]').count()) await page.click('[data-do="ev"][data-arg="b"]'); else await page.click('#veil [data-do="ok"]');
      await wait(750);
    }
    return seen;
  };
  const coach = async (id, where) => { const c = (await st()).coach; if (c !== id) errs.push(where + ': 안내가 "' + id + '"여야 하는데 "' + c + '"'); };
  const begin = async () => { // 알바를 누르면 시작 전 화면(시연 · 강도): 그동안 판 상태는 한 글자도 안 바뀌고, "시작"을 눌러야 시작
    if (!(await page.evaluate(() => window.game.state.pre && !window.game.mg))) { errs.push('알바를 눌렀는데 시작 전 화면이 안 뜸'); return; }
    const pic = () => page.evaluate(() => document.getElementById('mgc').toDataURL());
    const s0 = await page.evaluate(() => JSON.stringify(window.game.state.raw)), p0 = await pic(); await wait(900);
    if (await page.evaluate(() => JSON.stringify(window.game.state.raw)) !== s0) errs.push('시작 전 화면에서 판 상태가 바뀜 (칸 · 체력 · 난수)');
    if (!(await page.evaluate(() => !!window.game.demo)) || await pic() === p0) errs.push('시작 전 화면에 시연이 안 돎 (0.9초 동안 그림이 그대로)');
    await page.click('[data-do="mgstart"]'); await wait(150);
    if (await page.evaluate(() => window.game.state.pre || !window.game.mg)) errs.push('"시작"을 눌러도 시작되지 않음');
  };
  const mgButtons = () => page.evaluate(() => Array.from(document.querySelectorAll('[data-mg]')).map(b => b.dataset.mg + ':' + b.textContent.trim()));
  await wait(500); await page.click('#title-options summary'); await page.fill('#name', '동여'); await shot('rt01_title');
  await page.click('text=새로 시작'); await advanceOpening(page, 1); await wait(300); await shot('rt02_intro'); await note('새로 시작');
  await advanceOpening(page); await wait(600); await note('시작 확인');
  await shot('rt03_first_screen'); await coach('job', '첫 화면');
  await page.click('[data-do="job"][data-arg="loading"]', { position: { x: 30, y: 80 } }); await wait(300); // 안내가 짚지 않은 카드는 안 눌린다
  if ((await st()).modal || (await st()).slot !== 0) errs.push('안내가 전단지를 짚는 동안 상하차가 눌림');
  // 전단지: 카드를 두 번 연달아 눌러도 한 번만 시작
  await page.dblclick('[data-do="job"][data-arg="flyer"]', { position: { x: 30, y: 80 } }); await wait(400);
  let s = await note('전단지 두 번 누름');
  if (s.modal !== 'mg') errs.push('미니게임이 열리지 않음');
  await wait(300); await shot('rt03b_pre'); await begin();
  const title = await page.textContent('.mg-head b'); const howto = await page.textContent('.mg-how li'); // 한 줄 하는 법은 창 머리가 아니라 아래 하는 법 칸에
  log.push('미니게임: ' + title + ' / ' + howto + ' / 버튼: ' + (await mgButtons()).join(' | '));
  for (let i = 0; i < 16; i++) { await wait(560); if (i === 5) await shot('rt04_minigame_mid'); if (await page.locator('.mg-res').count()) break; await page.keyboard.press('Space'); }
  await page.waitForSelector('.mg-res', { timeout: 6000 });
  const pay0 = await page.evaluate(() => document.getElementById('mgpay').textContent); // 결과가 막 뜬 때: 일당이 아직 굴러가는 중
  await page.keyboard.press('Space'); await wait(150); // 미니게임의 마지막 누름: 결과 창이 바로 닫히면 안 됨
  if ((await st()).modal !== 'mg') errs.push('결과 창이 뜨자마자 닫힘');
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Space'); await wait(150); } // 1.8초 동안 연타
  if ((await st()).modal !== 'mg' || !(await page.locator('.mg-res').count())) errs.push('연타로 결과 창이 넘어감');
  { const t1 = await page.evaluate(() => document.getElementById('mgpay').textContent), want = await page.evaluate(() => '+' + window.Rules.won(window.game.state.cash)); /* 첫 알바: 일당(+팁) = 지금 현금 */ log.push('일당 굴림: ' + pay0 + ' → ' + t1); if (pay0 === t1 || t1 !== want) errs.push('미니게임 일당이 0 에서 굴러 올라가 일당에서 멈추지 않음: ' + pay0 + ' → ' + t1 + ' (일당 ' + want + ')'); }
  await wait(500); await shot('rt05_minigame_result');
  const res = await page.textContent('.mg-res'); log.push('결과: ' + res.replace(/\s+/g, ' '));
  // 결과가 뜨자마자 Space 를 연타해도 퀘스트 창까지 한꺼번에 닫히지 않아야 함
  await page.keyboard.press('Space'); await wait(60); await page.keyboard.press('Space'); await wait(120); // 멈췄다 누른 첫 번째만 듣는다
  s = await note('결과에서 Space 두 번');
  for (let i = 0; i < 8; i++) { await page.keyboard.press('Space'); await wait(150); } // 이어지는 연타도 다음 창을 넘기지 못한다
  s = await st();
  if (s.modal !== 'quest') errs.push('퀘스트 완료 창이 떠 있어야 하는데: ' + s.modal);
  await shot('rt06_quest_done');
  await clear();
  { // 창을 닫은 뒤 위쪽 띠의 현금이 굴러서(약 0.6초) 판 상태와 같아진다
    const a = await page.evaluate(() => [document.getElementById('cash').textContent, window.Rules.won(window.game.state.cash)]);
    await wait(900);
    const b = await page.evaluate(() => [document.getElementById('cash').textContent, window.Rules.won(window.game.state.cash)]);
    log.push('현금 굴림: ' + a[0] + ' → ' + b[0] + ' (판 ' + b[1] + ')'); if (b[0] !== b[1]) errs.push('굴림이 끝난 뒤 위쪽 띠의 현금이 판과 다름: ' + b.join(' ≠ '));
  }
  await wait(300); await coach('slots', '첫 알바 뒤'); await shot('rt06b_coach_slots');
  if (await page.evaluate(() => window.game.state.cash >= window.Rules.saunaCost(window.game.state.raw) && !!document.querySelector('#hud [data-do="move"]'))) errs.push('첫날 안내 중인데 위쪽 띠에 "찜질방으로 옮기기" 버튼이 켜져 보임 (안내가 그 단계에 오기 전에는 눌러도 안 됨)');
  // 화면 버튼(마우스)만으로 미니게임 하기: 상하차
  await page.click('[data-do="job"][data-arg="loading"]', { position: { x: 30, y: 80 } }); await wait(700); await begin(); await wait(300);
  log.push('상하차 화면 버튼: ' + (await mgButtons()).join(' | '));
  for (let i = 0; i < 14; i++) {
    await wait(500); if (await page.locator('.mg-res').count()) break;
    const bs = page.locator('[data-mg]'); const n = await bs.count(); if (n) await bs.nth(i % n).dispatchEvent('pointerdown');
    if (i === 6) await shot('rt07_loading_mid');
  }
  await page.waitForSelector('.mg-res', { timeout: 6000 }); await wait(1100); await page.click('#veil [data-do="ok"]'); await wait(500);
  if ((await st()).modal === 'perk') await shot('rt07b_level_up');
  await clear();
  s = await note('상하차 뒤');
  await clear();
  // 같은 알바는 하루 한 번: 오늘 한 전단지 · 상하차는 "오늘 마감"으로 닫히고 대충 버튼도 없다 — 남은 칸은 쉰다
  if (await page.locator('#today .card.closed').count() !== 2 || await page.locator('#today [data-do="skip"]').count()) errs.push('오늘 한 알바 둘이 "오늘 마감"으로 닫히지 않거나 대충 버튼이 남음');
  await page.click('#today .card.closed', { position: { x: 30, y: 80 } }); await wait(300);
  if ((await st()).modal || (await st()).slot !== 2 || !/오늘은 이 알바를 마쳤습니다/.test(await page.textContent('#toasts'))) errs.push('오늘 마감인 알바를 눌렀는데 열리거나 이유가 안 뜸');
  // 쉬기를 빠르게 세 번: 한 칸만 써야 하고, 같은 자리에 생긴 "하루 마치기"까지 눌리면 안 됨
  { const b = await page.locator('#today [data-do="rest"]').boundingBox(); for (let i = 0; i < 3; i++) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await wait(90); } }
  await wait(500); s = await note('쉬기 세 번 연타');
  if (s.slot !== 3 || s.modal === 'night') errs.push('연타가 칸을 여러 개 쓰거나 밤으로 넘어감: slot ' + s.slot + ' modal ' + s.modal);
  await clear();
  await wait(300); await coach('endday', '세 칸을 쓴 뒤');
  await shot('rt08_day_done');
  await page.click('[data-do="endday"]'); await wait(700); await shot('rt09_night'); await note('하루 마치기');
  await page.keyboard.press('Space'); await wait(800);
  if ((await st()).modal) await shot('rt10_morning_popup');
  { // 2일째 아침에 뜨는 창을 세어 본다: 퀘스트 완료 한 장(+ 레벨이 올랐으면 특성 고르기)까지만
    const seen = await clear();
    log.push('2일째 아침에 뜬 창: ' + (seen.join(' → ') || '없음'));
    if (seen.filter(m => m === 'quest').length > 1) errs.push('퀘스트 완료 창이 여러 장: ' + seen.join(' → '));
    if (seen.indexOf('event') >= 0) errs.push('2일째 아침에 돌발 사건이 겹쳐 뜸: ' + seen.join(' → '));
    if (seen.length > 2) errs.push('2일째 아침에 창이 ' + seen.length + '장: ' + seen.join(' → '));
  }
  s = await note('2일째 아침');
  if (s.day !== 2) errs.push('2일째가 아님');
  await wait(300); await coach('move', '2일째 아침'); await shot('rt10b_coach_move');
  if (!(await page.evaluate(() => !!document.querySelector('#hud [data-do="move"]')))) errs.push('2일째(안내가 옮기기를 짚는 때)인데 위쪽 띠에 옮기기 버튼이 없음');
  // 찜질방으로 옮기기 (판 자리 로드맵의 다음 칸 버튼)
  if (!(await page.locator('#board .rung.next [data-do="move"]').count())) errs.push('2일째 아침 로드맵에 찜질방 옮기기 버튼이 없음');
  if (await page.locator('#board [data-do="move"]').count()) { await page.click('#board [data-do="move"]'); await wait(600); if ((await st()).modal) await shot('rt11_roof_quest'); await clear(); }
  s = await note('찜질방 이동'); await wait(100); await coach('goal', '찜질방으로 옮긴 뒤');
  await page.click('#hud [data-do="help"]'); await wait(500); await page.keyboard.press('Space'); await wait(60); // 도움말을 닫으면 안내가 다시 뜬다. 뜨자마자 연타해도 읽기 전에 넘어가지 않는다
  await page.keyboard.press('Space'); await wait(120); await page.keyboard.press('Space'); await wait(100);
  await coach('goal', '마무리 안내가 뜨자마자 연타'); await wait(400); await shot('rt12_sauna');
  // 저장: 새로 고침 뒤 이어하기
  await page.evaluate(() => { const S = window.game.state.raw; if (S.ach.indexOf('kind') < 0) S.ach.push('kind'); }); // 알림이 뜨기 전에 판 저장에만 들어간 업적을 흉내
  await page.click('#hud [data-do="quit"]'); await wait(400); // 나가면서 저장
  await page.reload(); await wait(600); await shot('rt13_title_continue');
  if (!(await page.locator('[data-do="continue"]').count())) errs.push('이어하기 버튼이 없음');
  else { await page.click('[data-do="continue"]'); await wait(600); const r = await note('이어하기'); if (r.day !== 2) errs.push('이어하기가 2일째가 아님: ' + r.day); }
  await shot('rt14_continued'); await coach('goal', '이어하기 (하다 만 안내)');
  await wait(700); await page.click('[data-do="coachok"]'); await wait(400);
  { const c = (await st()).coach; // 이어하기로 열면 판이 주식 탭(찜질방부터 열림)이라, 마무리 안내 다음에 주식 설명이 한 번 뜬다
    if (c === 'stock') { await wait(400); await shot('rt14w_stock_coach'); await page.click('[data-do="coachok"]'); await wait(400); log.push('마무리 안내 뒤 주식 설명이 이어서 뜸 (판이 주식 탭)'); }
    await coach('', '마무리 안내(와 주식 설명)를 읽은 뒤'); }
  if (await page.evaluate(() => window.game.meta.tut) !== 2) errs.push('안내를 끝낸 것이 기록되지 않음');
  // "대충"을 빠르게 세 번: 한 칸만 쓴다 (한 번 하면 오늘 마감이라 뒤의 누름은 이유만 띄운다)
  { const b = await page.locator('[data-do="skip"][data-arg="flyer"]').boundingBox(); for (let i = 0; i < 3; i++) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await wait(90); } }
  await wait(500); s = await note('대충 세 번 연타');
  if (s.slot !== 1 || s.modal === 'night') errs.push('"대충" 연타가 칸을 여러 개 씀: slot ' + s.slot + ' modal ' + s.modal);
  await clear();
  // ── 새 화면을 실제 클릭 · 실제 타자로: 주식(찜질방부터 · 원하는 수량) · 내 보유 · 가게(사 먹기) ──
  await page.evaluate(() => { const S = window.game.state.raw; S.cash = Math.max(S.cash, 400000); window.game.render(); });
  await page.click('#board .tabs [data-arg="stock"]'); await wait(600);
  if ((await st()).coach === 'stock') { await shot('rt14w_stock_coach'); await page.click('[data-do="coachok"]'); await wait(400); } else if (!(await page.evaluate(() => window.game.meta.seen.stock))) errs.push('찜질방에서 주식 탭을 처음 열 때 설명이 안 뜸: ' + (await st()).coach);
  if (!(await page.evaluate(() => !!window.game.meta.seen.stock))) errs.push('주식 설명을 읽었는데 본 것으로 남지 않음');
  await shot('rt14w_stock_market');
  await page.click('#board .arow[data-arg="buldak"]'); await wait(400);
  if (!(await page.locator('#qty').count())) errs.push('종목을 눌렀는데 주문 칸(수량)이 안 뜸');
  await page.click('[data-do="qty"][data-arg="+1"]'); await wait(120); await page.click('[data-do="qty"][data-arg="+1"]'); await wait(200);
  if (await page.inputValue('#qty') !== '3') errs.push('+1 을 두 번 눌렀는데 수량이 3 이 아님: ' + await page.inputValue('#qty'));
  const typeQty = async t => { await page.click('#qty'); await page.evaluate(() => document.getElementById('qty').select()); await page.keyboard.type(t, { delay: 60 }); await wait(150); }; // 칸을 눌러 전부 고른 뒤 실제 타자로 적는다
  await typeQty('7'); // 숫자 키가 오늘 칸의 카드(1 ~ 6)를 누르면 안 됨
  if ((await st()).modal || (await st()).slot !== 1) errs.push('수량 칸에 숫자를 적는데 오늘 칸의 카드가 눌림: ' + JSON.stringify(await st()));
  { const q = await page.evaluate(() => { const S = window.game.state.raw, px = S.market.px.buldak, R = window.Rules; return { val: document.getElementById('qty').value, shown: document.getElementById('buyamt').textContent, max: R.maxUnits(S, 'buldak'), cash: S.cash, bought: S.stats.bought, px }; });
    if (q.val !== '7' || q.max < 7) errs.push('수량 칸에 7 을 적지 못함(또는 살 돈이 모자람): ' + JSON.stringify(q));
    await page.click('[data-do="buyq"]'); await wait(500); await clear(); // 칸에 적은 바로 뒤에 "사기": 누름이 씹히지 않아야 한다
    const a = await page.evaluate(() => { const S = window.game.state.raw; return { units: S.hold.buldak.units, cash: S.cash, bought: S.stats.bought, quest: window.Rules.questView(S).id }; });
    if (a.units !== 7) errs.push('수량 칸에 7 을 적고 바로 "사기"를 눌렀는데 7주가 아님: ' + a.units);
    if (a.bought - q.bought !== Number(q.shown.replace(/[^0-9]/g, ''))) errs.push('버튼에 적힌 금액과 실제로 나간 돈이 다름: ' + q.shown + ' ≠ ' + (a.bought - q.bought)); // 나간 돈은 stats.bought 로 견준다 — 같은 누름에 "첫 주식을 사라" 퀘스트 보상이 들어와 현금 차이로는 못 견준다
    if (a.quest === 'first_stock') errs.push('주식을 50,000원 넘게 샀는데 "첫 주식을 사라" 퀘스트가 끝나지 않음 (산 돈 ' + (a.bought - q.bought) + ')');
    log.push('주식: 화끈식품 7주 사기 ' + q.shown + '원 (한 주 ' + Math.round(q.px) + ')'); }
  await typeQty('3');
  await page.click('[data-do="sellq"]'); await wait(500); await clear();
  { const u = await page.evaluate(() => window.game.state.raw.hold.buldak.units); if (u !== 4) errs.push('3 을 적고 "팔기"를 눌렀는데 4주가 남지 않음: ' + u); }
  await typeQty('99999');
  if (!(await page.evaluate(() => document.querySelector('[data-do="buyq"]').disabled))) errs.push('살 수 없는 수량을 적었는데 "사기"가 켜져 있음');
  await page.keyboard.press('Enter'); await wait(200); // Enter = 적은 수를 확정: 살 수 있는(또는 가진) 만큼으로 맞춰진다
  { const q = await page.evaluate(() => { const S = window.game.state.raw, R = window.Rules; return { val: document.getElementById('qty').value, top: Math.max(1, R.maxUnits(S, 'buldak'), Math.floor(S.hold.buldak.units)), modal: window.game.state.modal }; }); if (Number(q.val) !== q.top || q.modal) errs.push('너무 큰 수량이 살 수 있는 만큼으로 맞춰지지 않음: ' + JSON.stringify(q)); }
  await shot('rt14w_stock_detail');
  await page.click('#board [data-do="sview"][data-arg="market"]'); await wait(300); await page.click('#board .svtabs [data-arg="mine"]'); await wait(300);
  if (await page.locator('#board .mlist.own .arow').count() !== 1) errs.push('내 보유에 가진 종목 하나가 안 보임');
  await shot('rt14w_stock_mine');
  await page.click('#board .tabs [data-arg="shop"]'); await wait(400);
  { const b0 = await page.evaluate(() => { const S = window.game.state.raw; S.hp = Math.min(S.hp, 30); window.game.render(); return { hp: S.hp, cash: S.cash }; }); await wait(200);
    await page.click('#board [data-do="eat"][data-arg="kimbap"]'); await wait(500); await clear();
    const b1 = await page.evaluate(() => { const S = window.game.state.raw; return { hp: S.hp, ate: S.ate === S.day, meals: S.stats.meals || 0, eats: document.querySelectorAll('#board [data-do="eat"]').length, done: document.querySelectorAll('#board .sitem.food.off').length }; });
    if (!(b1.hp > b0.hp && b1.ate && b1.meals === 1) || b1.eats || b1.done !== 3) errs.push('가게에서 김밥을 사 먹었는데 체력이 안 오르거나 오늘 또 먹을 수 있음: ' + JSON.stringify({ b0, b1 }));
    log.push('가게: 김밥 체력 ' + b0.hp + ' → ' + b1.hp); }
  await shot('rt14w_shop');
  await page.click('#board .tabs [data-arg="road"]'); await wait(300);
  // 업적 · 기록은 판 저장과 따로 남는다: 새로 고친 뒤에도 있고, 도감에서 보인다
  const metaAch = await page.evaluate(() => Object.keys(window.game.meta.ach).length);
  if (metaAch < 1) errs.push('새로 고친 뒤 업적이 남아 있지 않음'); log.push('남아 있는 업적 ' + metaAch + '개');
  if (!(await page.evaluate(() => window.game.meta.ach.kind))) errs.push('판 저장에만 있던 업적이 이어하기 때 기록에 맞춰지지 않음');
  await page.click('#hud [data-do="achs"]'); await wait(500); await shot('rt14a_achievements');
  if (!(await page.locator('.ach.got').count())) errs.push('도감에 얻은 업적이 안 보임');
  await page.click('#veil [data-do="ok"]'); await wait(400);
  await page.click('#hud [data-do="help"]'); await wait(500); await shot('rt14a_help'); await page.click('#veil [data-do="ok"]'); await wait(400);
  // 코인: "정리하기"를 두 번 눌러도 새 포지션이 열리면 안 됨 (원룸 상태로 건너뛰어 확인)
  await page.evaluate(() => { const S = window.game.state.raw; S.tier = 3; S.cash = 8000000; window.game.meta.seen.stock = 1; window.game.render(); window.game.run('tab', 'coin'); });
  await wait(400); // 코인 탭을 처음 열면 연습 창: 실제 클릭으로 세 박자 (다른 버튼은 안 넘어감 · 움직이는 동안 연타해도 안 넘어감)
  if ((await st()).modal !== 'drill') errs.push('코인 탭을 처음 열 때 연습 창이 안 뜸: ' + (await st()).modal);
  else {
    await wait(500); await shot('rt14b0_drill');
    for (const [i, side] of [[0, 'long'], [1, 'short'], [2, 'long']]) {
      await page.click('[data-do="drillgo"][data-arg="' + (side === 'long' ? 'short' : 'long') + '"]'); await wait(250);
      if ((await page.evaluate(() => window.game.state.drill.ph)) !== 'ask') errs.push('연습 ' + (i + 1) + '박자: 다른 버튼이 눌림');
      await page.click('[data-do="drillgo"][data-arg="' + side + '"]'); await wait(300);
      await page.click('[data-do="drillskip"]').catch(() => {}); await page.keyboard.press('Space'); await wait(200); // 움직이는 동안 건너뛰기 · Space
      if ((await page.evaluate(() => (window.game.state.drill || {}).ph)) !== 'move') errs.push('연습 ' + (i + 1) + '박자: 차트가 움직이는 동안 넘어감');
      await wait(1500);
      const r = await page.evaluate(() => document.querySelector('.drill-res').textContent);
      log.push('연습 ' + (i + 1) + '박자: ' + r);
      if (!(i < 2 ? /\+18,000원/ : /청산/).test(r)) errs.push('연습 ' + (i + 1) + '박자 결과가 다름: ' + r);
      if (i === 2) await shot('rt14b0_drill_liq');
      await page.click('#veil [data-do="ok"]'); await wait(400);
    }
    await page.click('#veil [data-do="ok"]'); await wait(500);
    if ((await st()).modal || !(await page.evaluate(() => window.game.meta.seen.coin))) errs.push('연습 마무리 뒤 창이 남거나 본 것으로 안 남음');
  }
  await page.click('[data-do="long"]'); await wait(600);
  await clear(); // 건너뛴 탓에 밀린 퀘스트 창들
  if (!(await page.evaluate(() => !!window.game.state.raw.lev))) errs.push('롱이 열리지 않음');
  await shot('rt14b_coin_position');
  { const b = await page.locator('[data-do="close"]').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await wait(80); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }
  await wait(500);
  if (await page.evaluate(() => !!window.game.state.raw.lev)) errs.push('정리하기 두 번에 새 포지션이 열림');
  await clear();
  await shot('rt14c_coin_closed'); await note('코인 정리 두 번 누름');
  // 판 코드: 제목 화면에서 코드를 넣으면 그 판이 시작되고(저장이 있으면 확인 창에서 골라야 함), 결과 화면에서 카드를 복사할 수 있다
  await page.click('#hud [data-do="quit"]'); await wait(500);
  await page.click('#title-options summary');
  const ASK = 700; // 막 뜬 확인 창은 0.4초(24걸음) 동안 누름을 막는다 — 딱 0.4초만 기다리면 그 경계에 걸려 누름이 씹힐 때가 있다
  await page.fill('#code', 'ss-00a5'); await page.click('[data-do="new"]'); await wait(ASK);
  if (await page.evaluate(() => window.game.scene) !== 'title' || (await st()).modal !== 'confirm') errs.push('새로 시작 확인이 나오지 않음');
  await page.click('#veil [data-do="no"]'); await wait(350);
  if (await page.inputValue('#code') !== 'ss-00a5') errs.push('확인을 취소하면 입력한 판 코드가 지워짐');
  await page.click('[data-do="daily"]'); await wait(ASK);
  if (await page.textContent('#veil [data-do="ok"]') !== '오늘의 판 시작') errs.push('오늘의 판 확인 버튼이 다름');
  await page.click('#veil [data-do="no"]'); await wait(350);
  await page.click('[data-do="new"]'); await wait(ASK); await shot('rt14d_title_ask');
  await page.click('#veil [data-do="ok"]'); await wait(700);
  const seed = await page.evaluate(() => window.game.state.raw && window.game.state.raw.seed);
  if (await page.evaluate(() => window.game.state.tut)) errs.push('안내를 끝냈는데 다음 판에 또 뜸');
  if (seed !== parseInt('00A5', 36)) errs.push('판 코드로 시작한 씨앗이 다름: ' + seed); log.push('판 코드 SS-00A5 → 씨앗 ' + seed);
  await advanceOpening(page);
  await page.evaluate(() => { const S = window.game.state.raw; S.tier = 4; S.stats.maxTier = 4; S.lease = 'jeonse'; S.deposit = window.CONFIG.jeonse_dep.value; S.est = {}; S.homeVal = 0; S.cash = 50000000; window.game.render(); window.game.run('house'); }); await wait(600); // 전세에서 아파트(첫 내 집 = 1막 끝)
  await page.keyboard.press('Space'); await wait(600); // 확인 창에서 Space 는 늘 "돌아가기"
  if ((await st()).modal || (await st()).tier !== 4) errs.push('아파트를 사는 창에서 Space 가 돌아가기가 아님');
  await page.evaluate(() => window.game.run('house')); await wait(600);
  await page.keyboard.press('Enter'); await wait(150); // Enter 가 "한다" → 1막 끝 창. 뜨자마자의 연타로는 안 넘어간다
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Space'); await wait(100); }
  if ((await st()).modal !== 'act1') errs.push('1막 끝 창이 뜨자마자 연타에 넘어감');
  await wait(900); await shot('rt14e_act1');
  if ((await st()).modal !== 'act1' || (await st()).tier !== 5) errs.push('첫 내 집(아파트)을 샀는데 1막 끝 창이 안 뜸: ' + JSON.stringify(await st()));
  const card = await page.evaluate(() => (document.querySelector('#veil .e-card pre') || {}).textContent || '');
  if (!/판 코드 SS-00A5/.test(card) || !/1막 끝/.test(card)) errs.push('1막 끝 결과 카드에 판 코드가 없음: ' + card);
  await page.click('#veil [data-do="copy"]'); await wait(400);
  if ((await st()).modal !== 'act1') errs.push('복사를 누르니 1막 끝 창이 닫힘');
  const homes = await page.evaluate(() => window.game.meta.homes); if (homes < 1) errs.push('내 집(1막 끝) 기록이 남지 않음');
  await wait(300); await page.click('#veil [data-do="ok"]'); await wait(700); await clear(); // "계속한다" → 판이 이어진다
  if (await page.evaluate(() => window.game.scene) !== 'play' || (await st()).tier !== 5) errs.push('"계속한다" 뒤 판이 이어지지 않음');
  await page.click('#hud [data-do="quit"]'); await wait(500); await shot('rt14f_title_records');
  if (!/내 집 최단/.test(await page.textContent('#s-title .rec'))) errs.push('제목 화면 기록에 "내 집 최단"이 없음');
  await page.click('[data-do="new"]'); await wait(ASK); await page.click('#veil [data-do="ok"]'); await advanceOpening(page); // 저장이 있어 확인 창에서 한 번 더 ("새 판을 시작할까요?")
  // 작은 창 · 큰 창: 통째로 늘고 주는지
  await page.setViewportSize({ width: 800, height: 450 }); await wait(400); await shot('rt15_small_800x450');
  await page.setViewportSize({ width: 1920, height: 1080 }); await wait(400); await shot('rt16_large_1080p');
  console.log(JSON.stringify({ errors: errs, log }, null, 1));
  if (errs.length) process.exitCode = 1;
  await browser.close();
})().catch(e => { console.error('FAIL', e.message.split('\n').slice(0, 6).join('\n')); process.exit(1); });
