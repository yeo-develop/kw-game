// PROTOTYPE - NOT FOR PRODUCTION
// 게임이 불러오지 않는 개발용 도구. 점검 도구가 판 상태를 만들어 넣을 때 쓴다 — 창을 열기 전에 넣어 둔다: page.addInitScript(require('./own'))
// window.__live(S, t, o): 판 S 를 "t 단계에 사는 사람"으로 만든다 — 계약 · 보증금 · 가진 집(집마다의 값 est, 합 homeVal). o 는 덧붙일 값.
//   셋방(2 고시원 · 3 원룸 · 4 전세)은 보증금을 걸고 살고, 아파트(5)부터는 가진 집이다:
//   5 = 아파트 · 6 = 주택(아파트는 팔았다) · 7 = 주택 + 별장 · 8 = 주택 + 별장 + 호텔 (별장 · 호텔은 살던 집을 둔 채 더 산다)
module.exports = function () {
  window.__live = function (S, t, o) {
    const R = window.Rules, C = window.CONFIG;
    S.tier = t; S.est = {}; S.deposit = 0;
    if (t >= R.OWN) { S.lease = 'own'; for (let k = Math.min(t, R.OWN + 1); k <= t; k++) S.est[k] = R.homePrice(S, k); }
    else { S.lease = t >= 4 ? 'jeonse' : t >= 2 ? 'rent' : ''; S.deposit = t === 4 ? C.jeonse_dep.value : t === 3 ? C.oneroom_dep.value : t === 2 ? C.gosiwon_dep.value : 0; }
    S.homeVal = Object.keys(S.est).reduce(function (v, k) { return v + S.est[k]; }, 0);
    S.stats.maxTier = Math.max(S.stats.maxTier || 0, t);
    return Object.assign(S, o || {});
  };
};
