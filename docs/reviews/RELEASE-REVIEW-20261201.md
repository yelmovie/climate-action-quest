# 기후 미래 작전실 · 최종점검 판정 (2026-12-01 밤, 120점 채점 전)

대상: 운영 https://climate-action-quest.yelsam.workers.dev/ · 앱 코드 `9ad2bfb` · 운영 버전 `6a670b52-5e0c-4b8e-a8e0-2f83904c66df`(활동 고도화·폰 가로 반영본). 스킬 `edu-final-check`(읽기 전용) · 공통 지침 `_shared/SCORE-120-20261201.md`.

## 판정: 조건부 배포 가능

FAIL 0. 실물이 있어야 하는 항목이 NOT TESTED로 남았다(학생 난이도, 교사 검수, 40분 수업, 실제 손가락, 저사양 태블릿, 실기 FPS, 카카오톡 앱, iOS 인쇄).

## 영역별 (이번에 직접 잰 것과 오늘 활동 고도화 기록 인용)

| 영역 | 결과 | 근거 |
|---|---|---|
| A 교육적 품질 | PASS (A6·A12 NOT TESTED) | 성취기준 3개 ↔ 활동 10개 표(`docs/TEACHER-GUIDE.md` 2절). 실제 기후 수치 없음, 모든 숫자는 「가상 상대 단계」(운영 화면 글 241장면 수집 `.tmp/score-120-20261201/before-prod-1280/log.json`). 날씨(하루·며칠)와 기후(여러 해) 구별이 활동 1·2의 정답 기준 |
| B 기능 | PASS (B16·B19 NOT TESTED) | 오늘 활동 고도화 7·8절: 운영에서 새 저장 → 인증서 246단계, 콘솔 오류 0, 4xx 0(`docs/ACTIVITY-POLISH-20261201.md`, 그 뒤 앱 코드 변경 없음). 이번 측정: 키보드만으로 활동 6 끝까지, 끝낸 활동 다시 들어가도 완료 목록 중복 0, 빠른 연타 뒤 버퍼 0 |
| C 태블릿 UI | PASS (C19 NOT TESTED) | 1280×800·1024×768·1920×1080·915×412 캡처(`before/screens/`), 키보드 도달 불가 0·초점 링 없음 0(`before/input.json`). 대비 검사에서 지도 「미래 도시 모형을 만들어요」 1.47:1은 닫힌 `details` 안 제목(화면에 그려지지 않음)이라 오탐. 지도 이름표의 낮은 값은 그림 위 가장 불리한 점이고 중앙값은 5.0~6.5:1 |
| D 성능 | PASS (D10·D13 NOT TESTED) | 헤드리스 FPS 지도 60.2·활동 5 60.2·활동 10 60.4, 50ms 넘는 프레임 0, 힙 2.5 → 2.9MB(`before/perf.json`) |
| E 코드 | WARNING E2 | `src/activities.js` 80KB(기준 초과, 11-21부터 남음) |
| F 데이터 안전 | PASS (F12 자료 대기) | 손상·막힌 저장소 복구 단위 테스트, 개인정보 입력 칸 없음 |
| G 배포 | PASS (G18 카카오톡 앱·G19 iOS 인쇄 NOT TESTED) | PC 인쇄 1장(`before/perf/print-in-app.pdf`), 운영 응답 200 |

점수는 `docs/reviews/SCORE-20261201.md`.
