# 2026-12-05 소리 검사에서 배포본 밖으로 옮긴 소리 파일

원본 보존용이다. `build.mjs`는 `assets/`만 배포하므로 이 폴더는 학생 배포본에 들어가지 않는다.

- `voices/` 12개(`welcome-1`, `facility-0~4`, `hint-1~3`, `hint-4a`, `hint-4b`, `hint-9`): 다른 대사보다 2.2~3.3 LU 작던 원본. 배포본은 같은 이름의 `-lv.mp3`(같은 소리에 고정 증폭 + −1.5 dBTP 리미터, earshot 비교 cosine 0.96).
- `voices/` 나머지 29개: 새 녹음(`el-*`, `-v2`, `-v3`)으로 바뀌어 `src/voice-lines.js`가 더는 부르지 않던 예전 녹음.
- `bgm/final-theme.mp3`: 메인 테마보다 3.1 LU 작던 원본. 배포본은 `final-theme-lv.mp3`(+2.6 dB).
- `npc-welcome.m4a`: 코드에서 부르는 곳이 없던 파일.
