# 2026-12-24 활동 화면을 새로 만들며 배포본 밖으로 옮긴 목소리

원본 보존용이다. `build.mjs`는 `assets/`만 배포하므로 이 폴더는 학생 배포본에 들어가지 않는다.

- `voices/` 11개: 새 놀이에 맞춰 안내 말이 바뀌어 `src/voice-lines.js`가 더는 부르지 않는 예전 녹음. 새 녹음은 같은 목소리·모델이고, 어느 파일이 무엇으로 바뀌었는지는 `assets/audio/voices/manifest.json`의 `previous`에 적었다.
