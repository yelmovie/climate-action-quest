# 좌측 상단 지도 버튼 (2026-12-11)

- 공통 지침 `_shared/NAV-BUTTONS-20261211.md` 16번 줄. `src/main.js` `hud()`에 지도 아이콘 버튼(`data-nav="map"`, `aria-label="지도"`, `icon('map')`)을 홈·이전 화면 다음에 넣었다. 시작 화면(왼쪽 버튼 없음)과 지도 화면(홈·이전만)에는 그리지 않고, 시설·활동·최종 보고와 그 로딩·실패 화면에는 홈 → 이전 화면 → 지도 순서로 나온다. 지도로 갈 때는 시설의 「지도에서 이어가기」와 같은 `go('map')`을 쓴다.
- 커밋 `ef1fe4c`(17:59 푸시). `node --test` 103/103 통과, `node scripts/build.mjs` 393 files · cache `b615d63acc19`.
- 배포: `deploy.sh 16nav "16 weatherchange" worker-cfg climate-action-quest`(커밋 `ef1fe4c`), 버전 `0069a620-dc4b-4c3c-9996-1c3cebb3a270`, `cmp.sh` src/main.js MATCH · index MATCH.
- 화면 확인(Ego Lite, 소리 설정 끔): 1280×720 · 1024×768 · 844×390에서 지도·시설·활동·최종 보고 화면의 버튼 순서·겹침 없음, 홈·이전·지도 이동 확인. 스크린샷 `_scratch/nav-buttons-20261211/16/`.
